import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { FlatList, Switch, Text, TextInput, View } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { supabase } from '@/lib/supabase';
import { useMembership } from '@/hooks/useMembership';
import { Banner, Button, EmptyState, Panel, Row, Screen, Subtitle, Title, colors } from '@/lib/ui';

interface Paper {
  id: string;
  examination_id: string;
  max_marks: number;
  label: string;
  locked: boolean;
}

interface StudentMark {
  id: string;
  full_name: string;
  roll_no: string | null;
  marks: string;
  absent: boolean;
}

export default function MarksScreen() {
  const membership = useMembership('teacher');
  const [papers, setPapers] = useState<Paper[]>([]);
  const [paperId, setPaperId] = useState('');
  const [maxMarks, setMaxMarks] = useState(0);
  const [students, setStudents] = useState<StudentMark[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadPapers = useCallback(async () => {
    if (!membership) return;
    const [{ data: exams }, { data: papersRaw }, { data: subjects }, { data: batches }, { data: assignments }] =
      await Promise.all([
        supabase
          .from('examinations')
          .select('id, name, status, batch_id')
          .eq('institute_id', membership.institute_id),
        supabase
          .from('examination_subjects')
          .select('id, examination_id, subject_id, max_marks')
          .eq('institute_id', membership.institute_id),
        supabase.from('subjects').select('id, name').eq('institute_id', membership.institute_id),
        supabase.from('batches').select('id, name').eq('institute_id', membership.institute_id),
        supabase
          .from('teacher_assignments')
          .select('batch_id, subject_id')
          .eq('institute_id', membership.institute_id),
      ]);

    const examById = new Map((exams ?? []).map((e) => [e.id as string, e]));
    const subjectName = new Map((subjects ?? []).map((s) => [s.id as string, s.name as string]));
    const batchName = new Map((batches ?? []).map((b) => [b.id as string, b.name as string]));
    const assigned = new Set(
      (assignments ?? []).map((a) => `${a.batch_id as string}:${a.subject_id as string}`),
    );

    const mine = (papersRaw ?? []).filter((p) => {
      const exam = examById.get(p.examination_id as string);
      return exam && assigned.has(`${exam.batch_id as string}:${p.subject_id as string}`);
    });

    const list: Paper[] = mine.map((p) => {
      const exam = examById.get(p.examination_id as string) as { name: string; status: string; batch_id: string };
      return {
        id: p.id as string,
        examination_id: p.examination_id as string,
        max_marks: Number(p.max_marks),
        locked: exam.status === 'published',
        label: `${exam.name} · ${batchName.get(exam.batch_id) ?? '?'} · ${subjectName.get(p.subject_id as string) ?? '?'}`,
      };
    });
    setPapers(list);
    if (list.length > 0 && !paperId) {
      const editable = list.find((p) => !p.locked);
      setPaperId((editable ?? list[0]).id);
    }
  }, [membership?.institute_id]);

  const loadRoster = useCallback(async () => {
    if (!membership || !paperId) return;
    setSuccess(null);
    setError(null);
    const paper = papers.find((p) => p.id === paperId);
    if (!paper) return;
    setMaxMarks(paper.max_marks);

    const { data: paperRow } = await supabase
      .from('examination_subjects')
      .select('examination_id')
      .eq('id', paperId)
      .maybeSingle();
    const { data: exam } = await supabase
      .from('examinations')
      .select('batch_id')
      .eq('id', paperRow?.examination_id)
      .maybeSingle();

    const { data: enrolments } = await supabase
      .from('student_enrolments')
      .select('student_id')
      .eq('institute_id', membership.institute_id)
      .eq('batch_id', exam?.batch_id ?? '')
      .eq('is_active', true);
    const studentIds = (enrolments ?? []).map((e) => e.student_id as string);

    const [{ data: roster }, { data: results }] = await Promise.all([
      studentIds.length > 0
        ? supabase
            .from('students')
            .select('id, full_name, roll_no')
            .in('id', studentIds)
            .eq('status', 'active')
            .order('roll_no', { ascending: true, nullsFirst: false })
        : Promise.resolve({ data: [] }),
      supabase
        .from('examination_results')
        .select('student_id, marks_obtained, is_absent')
        .eq('examination_subject_id', paperId),
    ]);

    const resultOf = new Map((results ?? []).map((r) => [r.student_id as string, r]));
    setStudents(
      (roster ?? []).map((s) => {
        const r = resultOf.get(s.id as string);
        return {
          id: s.id as string,
          full_name: s.full_name as string,
          roll_no: s.roll_no as string | null,
          marks: r?.marks_obtained != null ? String(r.marks_obtained) : '',
          absent: Boolean(r?.is_absent),
        };
      }),
    );
  }, [membership?.institute_id, paperId, papers]);

  useFocusEffect(
    useCallback(() => {
      loadPapers();
    }, [loadPapers]),
  );
  useFocusEffect(
    useCallback(() => {
      loadRoster();
    }, [loadRoster]),
  );

  function update(id: string, patch: Partial<StudentMark>) {
    setStudents((prev) => prev && prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  async function onSave(finalise: boolean) {
    if (!students) return;
    const entries = students.map((s) =>
      s.absent
        ? { student_id: s.id, absent: true }
        : { student_id: s.id, marks: s.marks.trim() === '' ? null : Number(s.marks), absent: false },
    );
    const badNumber = entries.find(
      (e) => !e.absent && e.marks !== null && e.marks !== undefined && !Number.isFinite(e.marks),
    );
    if (badNumber) {
      setError('Marks must be numbers.');
      return;
    }
    if (finalise) {
      const missing = entries.filter((e) => !e.absent && (e.marks === null || e.marks === undefined));
      if (missing.length > 0) {
        setError(`${missing.length} student(s) have no mark yet. Enter a mark or mark them absent first.`);
        return;
      }
    }
    setSaving(true);
    setError(null);
    setSuccess(null);
    const { data, error: rpcError } = await supabase.rpc('save_marks', {
      p_paper: paperId,
      p_entries: entries,
      p_finalise: finalise,
    });
    setSaving(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    const saved = (data as { saved: number })?.saved ?? entries.length;
    setSuccess(
      finalise
        ? `${saved} marks finalised. The owner can now publish this examination.`
        : `${saved} marks saved as a draft. Nothing is visible to parents yet.`,
    );
  }

  const currentPaper = papers.find((p) => p.id === paperId);

  if (papers.length === 0) {
    return (
      <Screen>
        <Title>Marks</Title>
        <Panel>
          <EmptyState
            title="No papers to mark"
            body="Papers appear here once your institute owner creates an examination for a batch and subject you are assigned to."
          />
        </Panel>
      </Screen>
    );
  }

  return (
    <Screen>
      <Title>Marks</Title>
      <Subtitle>Out of {maxMarks || '—'} marks per student</Subtitle>

      <Panel>
        <View style={{ padding: 4 }}>
          <Picker selectedValue={paperId} onValueChange={setPaperId}>
            {papers.map((p) => (
              <Picker.Item key={p.id} label={p.locked ? `${p.label} (published)` : p.label} value={p.id} />
            ))}
          </Picker>
        </View>
      </Panel>

      {currentPaper?.locked && (
        <Banner kind="success">This examination is published — results are read-only.</Banner>
      )}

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
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14.5, fontWeight: '600', color: colors.ink }}>
                        {item.full_name}
                      </Text>
                      {item.roll_no && (
                        <Text style={{ fontSize: 12, color: colors.faint }}>Roll {item.roll_no}</Text>
                      )}
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <TextInput
                        value={item.marks}
                        onChangeText={(v) => update(item.id, { marks: v })}
                        editable={!item.absent && !currentPaper?.locked}
                        keyboardType="numeric"
                        placeholder="—"
                        style={{
                          width: 56,
                          borderWidth: 1,
                          borderColor: colors.line,
                          borderRadius: 6,
                          paddingVertical: 6,
                          paddingHorizontal: 8,
                          textAlign: 'center',
                          opacity: item.absent ? 0.4 : 1,
                        }}
                      />
                      <View style={{ alignItems: 'center' }}>
                        <Text style={{ fontSize: 10.5, color: colors.muted }}>Absent</Text>
                        <Switch
                          value={item.absent}
                          disabled={currentPaper?.locked}
                          onValueChange={(v) => update(item.id, { absent: v, marks: v ? '' : item.marks })}
                        />
                      </View>
                    </View>
                  </View>
                </Row>
              )}
            />
          </Panel>

          {error && <Banner kind="error">{error}</Banner>}
          {success && <Banner kind="success">{success}</Banner>}

          {!currentPaper?.locked && (
            <View style={{ marginTop: 16, gap: 10 }}>
              <Button title="Save as draft" variant="secondary" onPress={() => onSave(false)} loading={saving} />
              <Button title="Finalise marks" onPress={() => onSave(true)} loading={saving} />
            </View>
          )}
        </>
      )}
    </Screen>
  );
}
