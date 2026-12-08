import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { FlatList, Text, View } from 'react-native';
import { supabase } from '@/lib/supabase';
import { useMembership } from '@/hooks/useMembership';
import { Button, EmptyState, Panel, Row, Screen, Subtitle, Title, colors } from '@/lib/ui';

interface Assignment {
  batch_id: string;
  subject_id: string;
  batch_name: string;
  subject_name: string;
}

export default function TeacherHomeScreen() {
  const membership = useMembership('teacher');
  const [assignments, setAssignments] = useState<Assignment[] | null>(null);

  const load = useCallback(async () => {
    if (!membership) return;
    const [{ data: assignmentRows }, { data: batches }, { data: subjects }] = await Promise.all([
      supabase
        .from('teacher_assignments')
        .select('batch_id, subject_id')
        .eq('institute_id', membership.institute_id),
      supabase.from('batches').select('id, name').eq('institute_id', membership.institute_id),
      supabase.from('subjects').select('id, name').eq('institute_id', membership.institute_id),
    ]);
    const batchName = new Map((batches ?? []).map((b) => [b.id as string, b.name as string]));
    const subjectName = new Map((subjects ?? []).map((s) => [s.id as string, s.name as string]));
    setAssignments(
      (assignmentRows ?? []).map((a) => ({
        batch_id: a.batch_id as string,
        subject_id: a.subject_id as string,
        batch_name: batchName.get(a.batch_id as string) ?? 'Unknown batch',
        subject_name: subjectName.get(a.subject_id as string) ?? 'Unknown subject',
      })),
    );
  }, [membership?.institute_id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <Screen>
      <Title>My classes</Title>
      <Subtitle>{membership?.institute_name ?? ''}</Subtitle>

      <Panel>
        {assignments === null ? (
          <View style={{ padding: 20 }}>
            <Text style={{ color: colors.muted }}>Loading…</Text>
          </View>
        ) : assignments.length === 0 ? (
          <EmptyState
            title="No batches assigned to you"
            body="Ask your institute owner to assign you a batch and subject."
          />
        ) : (
          <FlatList
            data={assignments}
            keyExtractor={(a) => `${a.batch_id}:${a.subject_id}`}
            scrollEnabled={false}
            renderItem={({ item }) => (
              <Row>
                <Text style={{ fontSize: 15, fontWeight: '600', color: colors.ink }}>
                  {item.batch_name}
                </Text>
                <Text style={{ fontSize: 13, color: colors.muted, marginTop: 2 }}>
                  {item.subject_name}
                </Text>
              </Row>
            )}
          />
        )}
      </Panel>

      <View style={{ marginTop: 16 }}>
        <Button title="Refresh" variant="secondary" onPress={load} />
      </View>
    </Screen>
  );
}
