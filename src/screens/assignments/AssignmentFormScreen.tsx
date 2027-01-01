import React, { useCallback, useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import moment from 'moment';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { AppAlert } from '../../components/AppDialog';
import { pickDocument, pickImage } from '../../utils/filePickers';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { FormField, HomeworkNote, HomeworkSection, formStyles } from '../homework/homeworkLook';
import { SITE, SitePage } from '../more/siteLook';
import { DateSheet, OptionSheet, TimeSheet, clock12 } from '../admin/adminFormUi';
import { getTeacherClassesSubjects, marksErrorMessage, type ClassSubject } from '../../api/marksApi';
import {
  saveAssignment,
  assignmentErrorMessage,
  type Assignment,
  type AssignmentType,
  type PickedAttachment,
  type QuestionDraft,
  type SubmissionMode,
} from '../../api/assignmentApi';
import {
  AttachBox,
  Choices,
  FileBox,
  LETTERS,
  LineField,
  MainButton,
  Part,
  PickField,
  SoftButton,
  assignmentStyles as words,
  openFile,
} from './assignmentUi';

/**
 * Setting an assignment — or, opened with `{ assignment }`, editing one — as
 * the admin panel's Assignments form does, in the website's look: the class and subject (those the
 * teacher teaches), a title and instructions, written or MCQ, how a written one
 * is answered (text, a file or both), when it opens and is due, its marks, and
 * whether students can see it, and a file. An MCQ gets its questions here, a
 * card each, with its options and the right one ticked.
 */

const MAX_FILE = 5 * 1024 * 1024;

const blankQuestion = (): QuestionDraft => ({
  id: null,
  question_text: '',
  marks: 1,
  options: [0, 1, 2, 3].map(i => ({ id: null, text: '', is_correct: i === 0 })),
});

// "Mathematics (10th A)": the subject as the school wrote it, its class in small.
const comboClass = (c: ClassSubject) => [c.standard_name, c.section_name].filter(Boolean).join(' ');

const comboKey = (c: { standard_id: number | null; section_id: number | null; subject_id: number | null }) =>
  `${c.standard_id}-${c.section_id}-${c.subject_id}`;

const split = (dt?: string | null, fallback?: moment.Moment) => {
  const m = dt ? moment(dt, ['YYYY-MM-DD HH:mm:ss', 'YYYY-MM-DD HH:mm']) : fallback ?? moment();
  return { date: m.format('YYYY-MM-DD'), time: m.format('HH:mm') };
};

// ── Loading ──────────────────────────────────────────────────────────────────
// A field's box under the room its name takes.
const FieldSkeleton = ({ height = 54 }: { height?: number }) => (
  <View style={formStyles.wrap}>
    <Skeleton width="100%" height={height} radius={height > 54 ? 24 : 27} />
  </View>
);

const PillsSkeleton = ({ widths }: { widths: number[] }) => (
  <View style={s.skPills}>
    {widths.map((w, i) => (
      <Skeleton key={i} width={w} height={40} radius={20} />
    ))}
  </View>
);

// The form's cards as they will be, while the classes load.
const FormSkeleton = ({ editing }: { editing?: Assignment }) => (
  <View style={s.form} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Part skeleton>
      <FieldSkeleton />
      <FieldSkeleton />
      <FieldSkeleton height={140} />
    </Part>
    <Part title="Type" skeleton>
      <PillsSkeleton widths={[86, 72]} />
    </Part>
    {editing?.type !== 'mcq' && (
      <Part title="Students answer with" skeleton>
        <PillsSkeleton widths={[66, 76, 118]} />
      </Part>
    )}
    <Part title="Dates" skeleton>
      {[0, 1].map(i => (
        <View key={i} style={s.pair}>
          <View style={s.pairWide}>
            <FieldSkeleton />
          </View>
          <View style={s.pairNarrow}>
            <FieldSkeleton />
          </View>
        </View>
      ))}
    </Part>
  </View>
);

const AssignmentFormScreen = ({ navigation, route }: any) => {
  const editing: Assignment | undefined = route?.params?.assignment;

  const [combos, setCombos] = useState<ClassSubject[]>([]);
  const [loadingCombos, setLoadingCombos] = useState(true);
  const [combosError, setCombosError] = useState<string | null>(null);

  const [combo, setCombo] = useState<ClassSubject | null>(null);
  const [comboOpen, setComboOpen] = useState(false);
  const [title, setTitle] = useState(editing?.title ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [type, setType] = useState<AssignmentType>(editing?.type ?? 'written');
  const [mode, setMode] = useState<SubmissionMode>(editing?.submission_mode ?? 'both');
  const start0 = split(editing?.start_date);
  const end0 = split(editing?.end_date, moment().add(7, 'days').hour(17).minute(0));
  const [startDate, setStartDate] = useState(start0.date);
  const [startTime, setStartTime] = useState(start0.time);
  const [endDate, setEndDate] = useState(end0.date);
  const [endTime, setEndTime] = useState(end0.time);
  const [sheet, setSheet] = useState<null | 'startDate' | 'startTime' | 'endDate' | 'endTime' | 'attach'>(null);
  const [marks, setMarks] = useState(editing?.marks_set ? String(editing.marks_set) : '');
  const [active, setActive] = useState(editing?.is_active ?? true);
  const [questions, setQuestions] = useState<QuestionDraft[]>(
    editing?.type === 'mcq' && editing.questions?.length
      ? editing.questions.map(q => ({
          id: q.id,
          question_text: q.question_text,
          marks: q.marks,
          options: q.options.map(o => ({ id: o.id, text: o.text, is_correct: !!o.is_correct })),
        }))
      : [blankQuestion()],
  );
  const [file, setFile] = useState<PickedAttachment | null>(null);
  // The file the assignment already has, until it is removed or replaced.
  const [keptFile, setKeptFile] = useState<string | null>(editing?.file ?? null);
  const [saving, setSaving] = useState(false);

  const loadCombos = useCallback(async () => {
    setLoadingCombos(true);
    setCombosError(null);
    try {
      const list = await getTeacherClassesSubjects();
      setCombos(list);
      if (editing) {
        const own = list.find(c => comboKey(c) === comboKey(editing));
        setCombo(
          own ?? {
            standard_id: editing.standard_id ?? 0,
            standard_name: editing.standard ?? '',
            section_id: editing.section_id ?? 0,
            section_name: editing.section ?? '',
            subject_id: editing.subject_id ?? 0,
            subject_name: editing.subject ?? '',
            label: '',
          },
        );
      } else if (list.length === 1) {
        setCombo(list[0]);
      }
    } catch (e: any) {
      setCombosError(marksErrorMessage(e));
    } finally {
      setLoadingCombos(false);
    }
  }, [editing]);

  useEffect(() => {
    loadCombos();
  }, [loadCombos]);

  // ── Questions ──────────────────────────────────────────────────────────────
  const setQuestion = (i: number, patch: Partial<QuestionDraft>) =>
    setQuestions(qs => qs.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  const setOptionText = (i: number, k: number, text: string) =>
    setQuestions(qs =>
      qs.map((q, j) => (j === i ? { ...q, options: q.options.map((o, m) => (m === k ? { ...o, text } : o)) } : q)),
    );
  const setCorrect = (i: number, k: number) =>
    setQuestions(qs =>
      qs.map((q, j) => (j === i ? { ...q, options: q.options.map((o, m) => ({ ...o, is_correct: m === k })) } : q)),
    );

  // ── Files ──────────────────────────────────────────────────────────────────
  const attach = async (how: string) => {
    await new Promise<void>(r => setTimeout(r, 300));
    const f = how === 'photo' ? await pickImage() : await pickDocument();
    if (!f) return;
    if (f.size && f.size > MAX_FILE) {
      AppAlert.alert('File too large', 'Attachment must be 5 MB or smaller.');
      return;
    }
    setFile({ uri: f.uri, name: f.name || 'attachment', type: f.type ?? undefined, size: f.size ?? undefined });
  };

  // ── Saving ─────────────────────────────────────────────────────────────────
  const problem = (): string | null => {
    if (!combo) return 'Choose the class and subject.';
    if (!title.trim()) return 'Give the assignment a title.';
    const start = moment(`${startDate} ${startTime}`, 'YYYY-MM-DD HH:mm');
    const end = moment(`${endDate} ${endTime}`, 'YYYY-MM-DD HH:mm');
    if (end.isBefore(start)) return 'The due date must be on or after the opening date.';
    if (marks && !/^\d+$/.test(marks.trim())) return 'Total marks must be a whole number.';
    if (type === 'mcq') {
      if (questions.length === 0) return 'Add at least one question.';
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        const filled = q.options.filter(o => o.text.trim());
        if (!q.question_text.trim()) return `Q${i + 1}: write the question.`;
        if (filled.length < 2) return `Q${i + 1}: add at least two options.`;
        if (!filled.some(o => o.is_correct)) return `Q${i + 1}: tick the right option.`;
      }
    }
    return null;
  };

  const save = async () => {
    const why = problem();
    if (why) return AppAlert.alert('Check the form', why);
    setSaving(true);
    try {
      await saveAssignment(
        {
          standard_id: combo!.standard_id,
          section_id: combo!.section_id,
          subject_id: combo!.subject_id,
          title: title.trim(),
          description: description.trim(),
          type,
          submission_mode: mode,
          start_date: `${startDate} ${startTime}`,
          end_date: `${endDate} ${endTime}`,
          total_marks: marks.trim(),
          is_active: active,
          questions: questions.map(q => ({
            ...q,
            question_text: q.question_text.trim(),
            marks: Math.max(1, Number(q.marks) || 1),
            options: q.options.map(o => ({ ...o, text: o.text.trim() })),
          })),
        },
        { id: editing?.id, file, removeFile: !!editing?.file && !keptFile },
      );
      AppAlert.alert(editing ? 'Assignment updated' : 'Assignment posted', editing ? 'Your changes were saved.' : active ? 'Your class can see it now.' : 'It is hidden from students for now.', [
        { text: 'Done', onPress: () => navigation.goBack() },
      ]);
    } catch (e: any) {
      AppAlert.alert(editing ? 'Could not save' : 'Could not post', assignmentErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const formReady = !loadingCombos && !combosError && (combos.length > 0 || !!editing);

  const renderQuestion = (q: QuestionDraft, i: number) => (
    <Part
      key={q.id ?? `new-${i}`}
      title={`Question ${i + 1}`}
      end={
        questions.length > 1 && (
          <TouchableOpacity
            style={s.remove}
            hitSlop={8}
            activeOpacity={0.6}
            onPress={() => setQuestions(qs => qs.filter((_, j) => j !== i))}
            accessibilityRole="button"
            accessibilityLabel={`Remove question ${i + 1}`}
          >
            <VectorIcon iconSet="Ionicons" iconName="trash-outline" size={16} color={SITE.red} />
          </TouchableOpacity>
        )
      }
    >
      <FormField
        label="Question"
        value={q.question_text}
        style={s.wrapping}
        onChangeText={v => setQuestion(i, { question_text: v })}
        placeholder="Type the question"
      />
      <View style={s.options}>
        {q.options.map((o, k) => (
          <View key={k} style={[s.option, o.is_correct && s.optionRight]}>
            <TouchableOpacity
              hitSlop={10}
              onPress={() => setCorrect(i, k)}
              activeOpacity={0.6}
              accessibilityRole="radio"
              accessibilityState={{ checked: o.is_correct }}
              accessibilityLabel={`Option ${LETTERS[k] ?? k + 1} is right`}
            >
              <VectorIcon
                iconSet="Ionicons"
                iconName={o.is_correct ? 'checkmark-circle' : 'ellipse-outline'}
                size={23}
                color={o.is_correct ? SITE.teal : SITE.hint}
              />
            </TouchableOpacity>
            <TextInput
              style={s.optionInput}
              value={o.text}
              onChangeText={v => setOptionText(i, k, v)}
              placeholder={`Option ${LETTERS[k] ?? k + 1}`}
              placeholderTextColor={SITE.hint}
              selectionColor={SITE.teal}
              cursorColor={SITE.teal}
            />
          </View>
        ))}
      </View>
      <View style={s.qFoot}>
        <Text style={[words.note, words.grow]}>Tick the right option.</Text>
        <Text style={words.note}>Marks</Text>
        <TextInput
          style={s.marksInput}
          value={String(q.marks)}
          onChangeText={v => setQuestion(i, { marks: Number(v.replace(/\D/g, '')) || 0 })}
          keyboardType="number-pad"
          maxLength={3}
          selectionColor={SITE.teal}
          cursorColor={SITE.teal}
          accessibilityLabel={`Marks of question ${i + 1}`}
        />
      </View>
    </Part>
  );

  const renderBody = () => {
    if (loadingCombos) return <FormSkeleton editing={editing} />;
    if (combosError) {
      return (
        <View style={s.lone}>
          <HomeworkNote
            icon="cloud-offline-outline"
            title="Could not load"
            text={combosError}
            action="Try again"
            onAction={loadCombos}
          />
        </View>
      );
    }
    if (!formReady) {
      return (
        <View style={s.lone}>
          <HomeworkNote
            icon="book-outline"
            title="No subject assigned"
            text="No classes or subjects are assigned to you in the timetable yet."
          />
        </View>
      );
    }

    return (
      <ScrollView
        style={s.fill}
        contentContainerStyle={s.form}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Part>
          <PickField
            label="Class and subject"
            value={combo?.subject_name}
            note={combo ? comboClass(combo) : null}
            placeholder="Choose a class and subject"
            onPress={() => setComboOpen(true)}
          />
          <FormField
            label="Title"
            value={title}
            style={s.wrapping}
            // Still one line of text, however it is pasted.
            onChangeText={v => setTitle(v.replace(/\n/g, ' '))}
            placeholder="e.g. Chapter 3 worksheet"
            maxLength={255}
            submitBehavior="blurAndSubmit"
            returnKeyType="done"
          />
          <FormField
            label="Instructions"
            tall
            value={description}
            onChangeText={setDescription}
            placeholder="What should the class do?"
          />
        </Part>

        <Part title="Type">
          <Choices
            options={[
              { key: 'written', label: 'Written' },
              { key: 'mcq', label: 'MCQ' },
            ]}
            value={type}
            onChange={setType}
          />
        </Part>

        {type === 'written' && (
          <Part title="Students answer with">
            <Choices
              options={[
                { key: 'text', label: 'Text' },
                { key: 'file', label: 'A file' },
                { key: 'both', label: 'Either or both' },
              ]}
              value={mode}
              onChange={setMode}
            />
          </Part>
        )}

        <Part title="Dates">
          <View style={s.pair}>
            <View style={s.pairWide}>
              <PickField
                tight
                label="Opens on"
                value={moment(startDate).format('D MMM YYYY')}
                icon="calendar-outline"
                onPress={() => setSheet('startDate')}
              />
            </View>
            <View style={s.pairNarrow}>
              <PickField
                tight
                label="At"
                value={clock12(startTime)}
                icon="time-outline"
                onPress={() => setSheet('startTime')}
              />
            </View>
          </View>
          <View style={s.pair}>
            <View style={s.pairWide}>
              <PickField
                tight
                label="Due on"
                value={moment(endDate).format('D MMM YYYY')}
                icon="calendar-outline"
                onPress={() => setSheet('endDate')}
              />
            </View>
            <View style={s.pairNarrow}>
              <PickField
                tight
                label="At"
                value={clock12(endTime)}
                icon="time-outline"
                onPress={() => setSheet('endTime')}
              />
            </View>
          </View>
        </Part>

        <Part title="Marks">
          <LineField
            label="Total marks"
            value={marks}
            onChangeText={v => setMarks(v.replace(/\D/g, ''))}
            placeholder={type === 'mcq' ? 'The questions’ marks added up' : 'e.g. 10'}
            keyboardType="number-pad"
            maxLength={5}
          />
          {type === 'mcq' && <Text style={words.note}>Leave it blank to total the marks of the questions.</Text>}
          <View style={s.switchRow}>
            <Text style={s.switchText}>Show to students</Text>
            <Switch
              value={active}
              onValueChange={setActive}
              trackColor={{ true: SITE.teal, false: SITE.line }}
              thumbColor={SITE.white}
              accessibilityLabel="Show to students"
            />
          </View>
        </Part>

        {/* The file: the new one, or what the assignment already has */}
        <Part title="Attachment">
          {file ? (
            <FileBox
              name={file.name}
              type={file.type}
              sub={keptFile ? 'Replaces the file on the assignment' : 'New file'}
              onRemove={() => setFile(null)}
            />
          ) : (
            !!keptFile && (
              <FileBox
                name={keptFile}
                sub="Tap to open"
                onPress={() => openFile(keptFile)}
                onRemove={() => setKeptFile(null)}
              />
            )
          )}
          <AttachBox
            title={file || keptFile ? 'Replace the file' : 'Add an attachment'}
            sub="A photo or a document, up to 5 MB"
            onPress={() => setSheet('attach')}
          />
        </Part>

        {type === 'mcq' && (
          <>
            <HomeworkSection title="Questions" />
            {questions.map(renderQuestion)}
            <SoftButton icon="add" label="Add question" onPress={() => setQuestions(qs => [...qs, blankQuestion()])} />
          </>
        )}

        <MainButton label={editing ? 'Save changes' : 'Post assignment'} busy={saving} onPress={save} />
      </ScrollView>
    );
  };

  return (
    <SitePage>
      <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <AttendanceHeader title={editing ? 'Edit Assignment' : 'New Assignment'} onBack={() => navigation.goBack()} />
        {renderBody()}
      </KeyboardAvoidingView>

      <OptionSheet
        visible={comboOpen}
        title="Class and subject"
        options={combos.map(c => ({ key: comboKey(c), label: c.subject_name, note: comboClass(c) }))}
        selected={combo ? [comboKey(combo)] : []}
        onPick={k => setCombo(combos.find(c => comboKey(c) === k) ?? null)}
        onClose={() => setComboOpen(false)}
        emptyText="No classes or subjects are assigned to you yet."
      />
      <OptionSheet
        visible={sheet === 'attach'}
        title="Attach"
        options={[
          { key: 'photo', label: 'Photo', sub: 'From your gallery' },
          { key: 'document', label: 'Document', sub: 'PDF, Word, Excel, PowerPoint or text, up to 5 MB' },
        ]}
        selected={[]}
        onPick={attach}
        onClose={() => setSheet(null)}
      />
      <DateSheet
        visible={sheet === 'startDate'}
        title="Opens on"
        value={startDate}
        onPick={setStartDate}
        onClose={() => setSheet(null)}
      />
      <DateSheet visible={sheet === 'endDate'} title="Due on" value={endDate} onPick={setEndDate} onClose={() => setSheet(null)} />
      <TimeSheet visible={sheet === 'startTime'} title="Opens at" value={startTime} onPick={setStartTime} onClose={() => setSheet(null)} />
      <TimeSheet visible={sheet === 'endTime'} title="Due at" value={endTime} onPick={setEndTime} onClose={() => setSheet(null)} />
    </SitePage>
  );
};

export default AssignmentFormScreen;

const s = StyleSheet.create({
  fill: { flex: 1 },
  form: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 32, gap: 14 },
  lone: { paddingHorizontal: 16, paddingTop: 14 },
  // A long title or question wraps onto more lines.
  wrapping: { borderRadius: 24, lineHeight: 22 },

  pair: { flexDirection: 'row', gap: 10 },
  pairWide: { flex: 4 },
  pairNarrow: { flex: 3 },

  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 4 },
  switchText: { fontSize: 15, fontWeight: '500', color: SITE.ink },

  // A question
  remove: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fdeef1',
  },
  options: { gap: 8 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: SITE.line,
    borderRadius: 24,
    backgroundColor: SITE.white,
  },
  optionRight: { borderColor: SITE.teal, backgroundColor: SITE.teal50 },
  optionInput: { flex: 1, fontSize: 15, color: SITE.ink, paddingVertical: 12 },
  qFoot: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  marksInput: {
    width: 58,
    height: 42,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: SITE.line,
    backgroundColor: SITE.white,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
    color: SITE.ink,
    paddingVertical: 0,
  },

  skPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
