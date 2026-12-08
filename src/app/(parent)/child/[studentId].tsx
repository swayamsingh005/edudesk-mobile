import { useCallback, useState } from 'react';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { FlatList, ScrollView, Text, View } from 'react-native';
import { supabase } from '@/lib/supabase';
import { Banner, EmptyState, Panel, Row, Screen, Subtitle, Title, colors } from '@/lib/ui';

interface ExamHistoryRow {
  examination_id: string;
  examination_name: string;
  exam_date: string | null;
  total: string;
  max_total: string;
  percentage: string | null;
  rank: number | null;
  batch_size: number;
}

interface AttendanceSummary {
  present: number;
  total: number;
  percentage: string | null;
}

interface Invoice {
  id: string;
  invoice_no: string;
  amount_paise: number;
  due_date: string;
  status: string;
}

export default function ChildDetailScreen() {
  const { studentId } = useLocalSearchParams<{ studentId: string }>();
  const [name, setName] = useState('');
  const [attendance, setAttendance] = useState<AttendanceSummary | null>(null);
  const [exams, setExams] = useState<ExamHistoryRow[] | null>(null);
  const [invoices, setInvoices] = useState<Invoice[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!studentId) return;
    try {
      const [{ data: student }, { data: summary }, { data: history }, { data: invoiceRows }] =
        await Promise.all([
          supabase.from('students').select('full_name').eq('id', studentId).maybeSingle(),
          supabase.rpc('student_attendance_summary', { p_student: studentId, p_from: null, p_to: null }),
          supabase.rpc('student_exam_history', { p_student: studentId }),
          supabase
            .from('fee_invoices')
            .select('id, invoice_no, amount_paise, due_date, status')
            .eq('student_id', studentId)
            .order('due_date', { ascending: false })
            .limit(5),
        ]);
      setName((student?.full_name as string) ?? 'Your child');
      setAttendance(summary as AttendanceSummary);
      setExams((history ?? []) as ExamHistoryRow[]);
      setInvoices((invoiceRows ?? []) as Invoice[]);
    } catch {
      setError('Could not load this child’s details.');
    }
  }, [studentId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <ScrollView>
      <Screen>
        <Title>{name}</Title>
        <Subtitle>Attendance, results and fees</Subtitle>

        {error && <Banner kind="error">{error}</Banner>}

        <Panel>
          <Row>
            <Text style={{ fontSize: 12.5, color: colors.muted }}>Attendance</Text>
            <Text style={{ fontSize: 20, fontWeight: '700', color: colors.navy, marginTop: 2 }}>
              {attendance?.percentage != null ? `${Number(attendance.percentage).toFixed(0)}%` : '—'}
            </Text>
            {attendance && (
              <Text style={{ fontSize: 12, color: colors.faint, marginTop: 2 }}>
                {attendance.present} of {attendance.total} classes
              </Text>
            )}
          </Row>
        </Panel>

        <Text style={{ fontSize: 15, fontWeight: '700', color: colors.ink, marginTop: 20 }}>
          Exam results
        </Text>
        <Panel>
          {exams === null ? (
            <View style={{ padding: 20 }}>
              <Text style={{ color: colors.muted }}>Loading…</Text>
            </View>
          ) : exams.length === 0 ? (
            <EmptyState title="No published results yet" body="Results appear here once the institute publishes them." />
          ) : (
            <FlatList
              data={exams}
              keyExtractor={(e) => e.examination_id}
              scrollEnabled={false}
              renderItem={({ item }) => (
                <Row>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <View>
                      <Text style={{ fontSize: 14.5, fontWeight: '600', color: colors.ink }}>
                        {item.examination_name}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.faint, marginTop: 2 }}>
                        {item.total} / {item.max_total}
                        {item.rank ? ` · Rank ${item.rank} of ${item.batch_size}` : ''}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: colors.navy }}>
                      {item.percentage != null ? `${Number(item.percentage).toFixed(0)}%` : '—'}
                    </Text>
                  </View>
                </Row>
              )}
            />
          )}
        </Panel>

        <Text style={{ fontSize: 15, fontWeight: '700', color: colors.ink, marginTop: 20 }}>
          Fee invoices
        </Text>
        <Panel>
          {invoices === null ? (
            <View style={{ padding: 20 }}>
              <Text style={{ color: colors.muted }}>Loading…</Text>
            </View>
          ) : invoices.length === 0 ? (
            <EmptyState title="No invoices yet" body="Fee invoices will appear here when raised." />
          ) : (
            <FlatList
              data={invoices}
              keyExtractor={(i) => i.id}
              scrollEnabled={false}
              renderItem={({ item }) => (
                <Row>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <View>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: colors.ink }}>
                        {item.invoice_no}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.faint, marginTop: 2 }}>
                        Due {item.due_date}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ fontSize: 14.5, fontWeight: '700', color: colors.ink }}>
                        ₹{(Number(item.amount_paise) / 100).toFixed(0)}
                      </Text>
                      <Text
                        style={{
                          fontSize: 11,
                          marginTop: 2,
                          color: item.status === 'paid' ? colors.success : colors.danger,
                          textTransform: 'capitalize',
                        }}
                      >
                        {item.status}
                      </Text>
                    </View>
                  </View>
                </Row>
              )}
            />
          )}
        </Panel>
      </Screen>
    </ScrollView>
  );
}
