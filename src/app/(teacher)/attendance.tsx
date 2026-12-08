import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { supabase } from '@/lib/supabase';
import { useMembership } from '@/hooks/useMembership';
import { Banner, Button, EmptyState, Panel, Row, Screen, Subtitle, Title, colors } from '@/lib/ui';

interface Assignment {
  batch_id: string;
  subject_id: string;
  batch_name: string;
  subject_name: string;
}

interface Student {
  id: string;
  full_name: string;
  roll_no: string | null;
  mark: 'present' | 'absent' | 'leave';
}

function toDateKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

export default function AttendanceScreen() {
  const membership = useMembership('teacher');
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [pairKey, setPairKey] = useState<string>('');
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [period, setPeriod] = useState(1);
  const [students, setStudents] = useState<Student[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadAssignments = useCallback(async () => {
    if (!membership) return;
    const [{ data: rows }, { data: batches }, { data: subjects }] = await Promise.all([
      supabase
        .from('teacher_assignments')
        .select('batch_id, subject_id')
        .eq('institute_id', membership.institute_id),
      supabase.from('batches').select('id, name').eq('institute_id', membership.institute_id),
      supabase.from('subjects').select('id, name').eq('institute_id', membership.institute_id),
    ]);
    const batchName = new Map((batches ?? []).map((b) => [b.id as string, b.name as string]));
    const subjectName = new Map((subjects ?? []).map((s) => [s.id as string, s.name as string]));
    const list = (rows ?? []).map((a) => ({
      batch_id: a.batch_id as string,
      subject_id: a.subject_id as string,
      batch_name: batchName.get(a.batch_id as string) ?? '?',
      subject_name: subjectName.get(a.subject_id as string) ?? '?',
    }));
    setAssignments(list);
    if (list.length > 0 && !pairKey) setPairKey(`${list[0].batch_id}|${list[0].subject_id}`);
  }, [membership?.institute_id]);

  const loadRegister = useCallback(async () => {
    if (!membership || !pairKey) return;
    const [batchId, subjectId] = pairKey.split('|');
    setSuccess(null);
    setError(null);

    const { data: session } = await supabase
      .from('attendance_sessions')
      .select('id')
      .eq('institute_id', membership.institute_id)
      .eq('batch_id', batchId)
      .eq('subject_id', subjectId)
      .eq('session_date', toDateKey(date))
      .eq('period_no', period)
      .maybeSingle();

    const { data: enrolments } = await supabase
      .from('student_enrolments')
      .select('student_id')
      .eq('institute_id', membership.institute_id)
      .eq('batch_id', batchId)
      .eq('is_active', true);
    const studentIds = (enrolments ?? []).map((e) => e.student_id as string);

    const [{ data: roster }, { data: existing }] = await Promise.all([
      studentIds.length > 0
        ? supabase
            .from('students')
            .select('id, full_name, roll_no')
            .in('id', studentIds)
            .eq('status', 'active')
            .order('roll_no', { ascending: true, nullsFirst: false })
        : Promise.resolve({ data: [] }),
      session
        ? supabase.from('attendance_records').select('student_id, mark').eq('session_id', session.id)
        : Promise.resolve({ data: [] }),
    ]);

    const existingMark = new Map((existing ?? []).map((r) => [r.student_id as string, r.mark as string]));
    setStudents(
      (roster ?? []).map((s) => ({
        id: s.id as string,
        full_name: s.full_name as string,
        roll_no: s.roll_no as string | null,
        mark: (existingMark.get(s.id as string) as Student['mark']) ?? 'present',
      })),
    );
  }, [membership?.institute_id, pairKey, date, period]);

  useFocusEffect(
    useCallback(() => {
      loadAssignments();
    }, [loadAssignments]),
  );

  useFocusEffect(
    useCallback(() => {
      loadRegister();
    }, [loadRegister]),
  );

  function setMark(studentId: string, mark: Student['mark']) {
    setStudents((prev) => prev && prev.map((s) => (s.id === studentId ? { ...s, mark } : s)));
  }

  async function onSave() {
    if (!membership || !students || students.length === 0) return;
    const [batchId, subjectId] = pairKey.split('|');
    setSaving(true);
    setError(null);
    setSuccess(null);
    const { data, error: rpcError } = await supabase.rpc('submit_attendance', {
      p_institute: membership.institute_id,
      p_batch: batchId,
      p_subject: subjectId,
      p_date: toDateKey(date),
      p_period: period,
      p_marks: students.map((s) => ({ student_id: s.id, mark: s.mark, remark: null })),
      p_note: null,
    });
    setSaving(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    const present = students.filter((s) => s.mark === 'present').length;
    setSuccess(`Attendance saved for ${(data as { records: number })?.records ?? students.length} students — ${present} present.`);
  }

  if (assignments.length === 0) {
    return (
      <Screen>
        <Title>Attendance</Title>
        <Panel>
          <EmptyState
            title="No batches assigned to you"
            body="Ask your institute owner to assign you a batch and subject."
          />
        </Panel>
      </Screen>
    );
  }

  return (
    <Screen>
      <Title>Attendance</Title>
      <Subtitle>Mark who was present for this class</Subtitle>

      <Panel>
        <View style={{ padding: 12 }}>
          <Text style={{ fontSize: 12.5, color: colors.muted, marginBottom: 4 }}>Batch & subject</Text>
          <View style={{ borderWidth: 1, borderColor: colors.line, borderRadius: 8 }}>
            <Picker selectedValue={pairKey} onValueChange={setPairKey}>
              {assignments.map((a) => (
                <Picker.Item
                  key={`${a.batch_id}|${a.subject_id}`}
                  label={`${a.batch_name} · ${a.subject_name}`}
                  value={`${a.batch_id}|${a.subject_id}`}
                />
              ))}
            </Picker>
          </View>

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12.5, color: colors.muted, marginBottom: 4 }}>Date</Text>
              <Pressable
                onPress={() => setShowDatePicker(true)}
                style={{ borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 11 }}
              >
                <Text>{toDateKey(date)}</Text>
              </Pressable>
              {showDatePicker && (
                <DateTimePicker
                  value={date}
                  mode="date"
                  maximumDate={new Date()}
                  onChange={(_e, selected) => {
                    setShowDatePicker(false);
                    if (selected) setDate(selected);
                  }}
                />
              )}
            </View>
            <View style={{ width: 120 }}>
              <Text style={{ fontSize: 12.5, color: colors.muted, marginBottom: 4 }}>Period</Text>
              <View style={{ borderWidth: 1, borderColor: colors.line, borderRadius: 8 }}>
                <Picker selectedValue={period} onValueChange={(v) => setPeriod(Number(v))}>
                  {[1, 2, 3, 4, 5, 6].map((p) => (
                    <Picker.Item key={p} label={`Period ${p}`} value={p} />
                  ))}
                </Picker>
              </View>
            </View>
          </View>
        </View>
      </Panel>

      {students === null ? (
        <Text style={{ marginTop: 16, color: colors.muted }}>Loading…</Text>
      ) : students.length === 0 ? (
        <Panel>
          <EmptyState title="No enrolled students" body="This batch has no active students yet." />
        </Panel>
      ) : (
        <>
          <Panel>
            <FlatList
              data={students}
              keyExtractor={(s) => s.id}
              scrollEnabled={false}
              renderItem={({ item }) => (
                <Row>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <View>
                      <Text style={{ fontSize: 14.5, fontWeight: '600', color: colors.ink }}>
                        {item.full_name}
                      </Text>
                      {item.roll_no && (
                        <Text style={{ fontSize: 12, color: colors.faint }}>Roll {item.roll_no}</Text>
                      )}
                    </View>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {(['present', 'absent', 'leave'] as const).map((m) => (
                        <Pressable
                          key={m}
                          onPress={() => setMark(item.id, m)}
                          style={{
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 6,
                            backgroundColor:
                              item.mark === m
                                ? m === 'present'
                                  ? colors.success
                                  : m === 'absent'
                                    ? colors.danger
                                    : colors.navy
                                : colors.lineSoft,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 11.5,
                              fontWeight: '600',
                              color: item.mark === m ? '#fff' : colors.muted,
                              textTransform: 'capitalize',
                            }}
                          >
                            {m}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                </Row>
              )}
            />
          </Panel>

          {error && <Banner kind="error">{error}</Banner>}
          {success && <Banner kind="success">{success}</Banner>}

          <View style={{ marginTop: 16 }}>
            <Button title="Save attendance" onPress={onSave} loading={saving} />
          </View>
        </>
      )}
    </Screen>
  );
}
