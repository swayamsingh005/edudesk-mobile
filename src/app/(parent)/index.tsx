import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { FlatList, Pressable, Text, View } from 'react-native';
import { supabase } from '@/lib/supabase';
import { useMembership } from '@/hooks/useMembership';
import { EmptyState, Panel, Screen, Subtitle, Title, colors } from '@/lib/ui';

interface ChildRow {
  id: string;
  full_name: string;
  roll_no: string | null;
  class_level: string | null;
  attendancePct: number | null;
  feeDuePaise: number;
}

export default function ParentHomeScreen() {
  const membership = useMembership('parent');
  const [children, setChildren] = useState<ChildRow[] | null>(null);

  const load = useCallback(async () => {
    if (!membership) return;
    const { data: students } = await supabase
      .from('students')
      .select('id, full_name, roll_no, class_level')
      .eq('institute_id', membership.institute_id)
      .order('full_name');

    const rows = students ?? [];
    const summaries = await Promise.all(
      rows.map(async (child) => {
        const [{ data: attendance }, { data: invoices }, { data: payments }] = await Promise.all([
          supabase.rpc('student_attendance_summary', { p_student: child.id, p_from: null, p_to: null }),
          supabase.from('fee_invoices').select('amount_paise, status').eq('student_id', child.id),
          supabase.from('fee_payments').select('amount_paise').eq('student_id', child.id),
        ]);
        const billed = (invoices ?? [])
          .filter((i) => !['cancelled', 'waived'].includes(i.status as string))
          .reduce((s, i) => s + Number(i.amount_paise), 0);
        const paid = (payments ?? []).reduce((s, p) => s + Number(p.amount_paise), 0);
        const a = attendance as { percentage: string | null } | null;
        return {
          id: child.id as string,
          full_name: child.full_name as string,
          roll_no: child.roll_no as string | null,
          class_level: child.class_level as string | null,
          attendancePct: a?.percentage != null ? Number(a.percentage) : null,
          feeDuePaise: Math.max(0, billed - paid),
        };
      }),
    );
    setChildren(summaries);
  }, [membership?.institute_id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <Screen>
      <Title>My children</Title>
      <Subtitle>{membership?.institute_name ?? ''}</Subtitle>

      <Panel>
        {children === null ? (
          <View style={{ padding: 20 }}>
            <Text style={{ color: colors.muted }}>Loading…</Text>
          </View>
        ) : children.length === 0 ? (
          <EmptyState
            title="No child linked to your account yet"
            body="Your institute links your account to your child. If you have just accepted an invitation and still see this, ask the institute to check the link."
          />
        ) : (
          <FlatList
            data={children}
            keyExtractor={(c) => c.id}
            scrollEnabled={false}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => router.push(`/child/${item.id}` as never)}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.lineSoft,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <View>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: colors.ink }}>
                    {item.full_name}
                  </Text>
                  <Text style={{ fontSize: 12.5, color: colors.muted, marginTop: 2 }}>
                    {item.class_level ?? '—'}
                    {item.roll_no ? ` · Roll ${item.roll_no}` : ''}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: colors.navy }}>
                    {item.attendancePct != null ? `${item.attendancePct.toFixed(0)}% attendance` : '—'}
                  </Text>
                  {item.feeDuePaise > 0 && (
                    <Text style={{ fontSize: 11.5, color: colors.danger, marginTop: 2 }}>
                      ₹{(item.feeDuePaise / 100).toFixed(0)} due
                    </Text>
                  )}
                </View>
              </Pressable>
            )}
          />
        )}
      </Panel>
    </Screen>
  );
}
