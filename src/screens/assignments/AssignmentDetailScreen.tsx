import React, { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import AppRefreshControl from '../../components/AppRefreshControl';
import { AppAlert } from '../../components/AppDialog';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { useLastLoaded } from '../../hooks/useLastLoaded';
import { pickDocument, pickImage } from '../../utils/filePickers';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { ROW_LINE } from '../fees/feesLook';
import { FormField, HomeworkSection } from '../homework/homeworkLook';
import { SITE, SitePage } from '../more/siteLook';
import { SubjectsError, subjectStyles as look } from '../subjects/SubjectsScreen';
import { SubjectIcon } from '../subjects/subjectIcon';
import { MarksBar, MarksFigures, type MarksFigure } from '../teacherUpload/marksLook';
import { OptionSheet } from '../admin/adminFormUi';
import {
  getAssignment,
  getTeacherAssignment,
  submitAssignment,
  assignmentErrorMessage,
  type Assignment,
  type AssignmentQuestion,
  type PickedAttachment,
  type RosterRow,
} from '../../api/assignmentApi';
import {
  AttachBox,
  CLOSED,
  Facts,
  FileBox,
  HIDDEN,
  Initials,
  MainButton,
  OptionRow,
  Part,
  Passage,
  QuestionCard,
  STATUS,
  SoftButton,
  StandingPill,
  TO_SUBMIT,
  UPCOMING,
  Words,
  assignmentStyles as words,
  classLabel,
  kindLabel,
  num,
  openFile,
  whenLabel,
  type OptionState,
} from './assignmentUi';

/**
 * One assignment, opened from the list, in the website's look: a white card for
 * what it is, and one for each part under it.
 *
 * Its subject, title and class; when it opens and is due, its marks and kind;
 * the instructions and the teacher's file. A student then answers it — the
 * MCQs one tap an option, or a written answer and/or a file as it asks — or,
 * once sent, sees their answer, its status, marks and remark, and for MCQs the
 * right answers. A teacher sees the questions with the right answers and the
 * class, student by student, with who turned it in; a student's row opens what
 * they sent, and the pencil edits the assignment.
 *
 * While it loads, the page is drawn as a skeleton from the assignment as the
 * list had it and from what this page held last time.
 */

const MAX_FILE = 10 * 1024 * 1024;

// Stand-ins for parts the list does not carry, before this page has ever loaded.
const sampleQuestions = (n: number): AssignmentQuestion[] =>
  Array.from({ length: Math.min(Math.max(n, 1), 5) }, (_, i) => ({
    id: -(i + 1),
    question_text: 'What is the value of the expression given below?',
    marks: 1,
    options: ['First choice', 'Second choice here', 'Third', 'Fourth choice'].map((t, j) => ({
      id: -(j + 1),
      text: t,
      is_correct: null,
    })),
  }));

const sampleRoster = (n: number): RosterRow[] =>
  Array.from({ length: Math.min(Math.max(n, 3), 8) }, (_, i) => ({
    student_detail_id: -(i + 1),
    name: ['Aarav Sharma', 'Diya Patel', 'Kabir Singh', 'Ananya Gupta', 'Vivaan Rao'][i % 5],
    roll_no: String(i + 1),
    image: null,
    status: i % 2 ? 'pending' : 'submitted',
    submission_id: null,
    submitted_at: null,
    marks: null,
    mcq_score: null,
  }));

const SAMPLE: Assignment = {
  id: 0,
  title: 'Chapter 3 worksheet',
  description: 'Solve the questions from the exercise at the end of the chapter and show your working.',
  type: 'written',
  submission_mode: 'both',
  file: null,
  standard_id: null,
  standard: 'Class 5',
  section_id: null,
  section: 'A',
  subject_id: null,
  subject: 'Mathematics',
  subject_image: null,
  created_by: 'Class teacher',
  start_date: null,
  end_date: null,
  window_status: 'open',
  total_marks: 10,
  question_count: 0,
  submission: null,
};

// How an option reads on a sent MCQ: chosen and right, chosen and wrong, the right one, or plain.
const reviewState = (q: AssignmentQuestion, optionId: number, correct: boolean | null): OptionState => {
  const chosen = q.chosen_option_id === optionId;
  if (chosen) return correct ? 'right' : 'wrong';
  return correct ? 'answer' : 'idle';
};

const AssignmentDetailScreen = ({ navigation, route }: any) => {
  const summary: Assignment | undefined = route.params?.assignment;
  const id: number | undefined = route.params?.assignmentId ?? summary?.id;
  const teacher = !!route.params?.teacher;

  const [detail, setDetail] = useState<Assignment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastHere, rememberHere] = useLastLoaded<Assignment>(id != null ? `assignment:${teacher ? 't' : 's'}:${id}` : null);

  // A student's answer while they write it.
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [answer, setAnswer] = useState('');
  const [file, setFile] = useState<PickedAttachment | null>(null);
  const [attachOpen, setAttachOpen] = useState(false);
  // Sending a written answer again, before it is checked.
  const [editing, setEditing] = useState(false);
  const [sending, setSending] = useState(false);

  const load = useCallback(
    async (showSkeleton = false) => {
      if (id == null) {
        setError('Assignment not found.');
        setLoading(false);
        return;
      }
      if (showSkeleton) setLoading(true);
      setError(null);
      try {
        const next = await (teacher ? getTeacherAssignment(id) : getAssignment(id));
        setDetail(next);
        rememberHere(next);
      } catch (e: any) {
        console.log('[AssignmentDetail] Error:', e?.response?.status, e?.message);
        setError(assignmentErrorMessage(e));
      } finally {
        setLoading(false);
      }
    },
    [id, teacher, rememberHere],
  );

  const { refreshing, onRefresh } = useRefresh(() => load(true));
  useFocusLoad(() => load());

  // While loading: the assignment as the list had it, shaped by what this page held last time.
  const drawn = (): Assignment => {
    const here = lastHere && lastHere.id === id ? lastHere : null;
    const base: Assignment = { ...SAMPLE, ...(here ?? {}), ...(summary ?? {}) };
    return {
      ...base,
      description: here ? here.description : base.description,
      questions:
        base.type === 'mcq' ? here?.questions ?? sampleQuestions(base.question_count) : [],
      roster: here?.roster ?? sampleRoster(base.class_size ?? 0),
      stats: here?.stats ?? base.stats,
    };
  };

  const skeleton = loading || refreshing;
  const shown: Assignment | null = skeleton ? drawn() : detail;

  // ── Sending ────────────────────────────────────────────────────────────────
  const attach = async (how: string) => {
    // Let the sheet close before the picker opens over it.
    await new Promise<void>(r => setTimeout(r, 300));
    const f = how === 'photo' ? await pickImage() : await pickDocument();
    if (!f) return;
    if (f.size && f.size > MAX_FILE) {
      AppAlert.alert('File too large', 'Your file must be 10 MB or smaller.');
      return;
    }
    setFile({ uri: f.uri, name: f.name || 'attachment', type: f.type ?? undefined, size: f.size ?? undefined });
  };

  const send = async (a: Assignment, body: Parameters<typeof submitAssignment>[1]) => {
    setSending(true);
    try {
      await submitAssignment(a.id, body);
      setEditing(false);
      setFile(null);
      await load();
      AppAlert.alert('Submitted', 'Your answer has been sent to your teacher.');
    } catch (e: any) {
      AppAlert.alert('Could not submit', assignmentErrorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const submitMcq = (a: Assignment) => {
    const qs = a.questions ?? [];
    const answers = qs
      .filter(q => picked[q.id] != null)
      .map(q => ({ question_id: q.id, option_id: picked[q.id] }));
    if (answers.length === 0) {
      AppAlert.alert('No answers yet', 'Tap an option under each question to answer it.');
      return;
    }
    const left = qs.length - answers.length;
    AppAlert.alert(
      'Submit your answers?',
      (left > 0 ? `${left} question${left === 1 ? ' is' : 's are'} not answered. ` : '') +
        'You can’t change your answers after this.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Submit', onPress: () => send(a, { answers }) },
      ],
    );
  };

  const submitWritten = (a: Assignment) => {
    const mode = a.submission_mode || 'both';
    const text = answer.trim();
    const hasFile = !!file || (editing && !!a.submission?.file);
    if (mode === 'text' && !text) return AppAlert.alert('Write your answer', 'This assignment is answered in text.');
    if (mode === 'file' && !hasFile) return AppAlert.alert('Attach your file', 'This assignment is answered with a file.');
    if (mode === 'both' && !text && !hasFile) {
      return AppAlert.alert('Nothing to send', 'Write your answer or attach a file.');
    }
    send(a, { answer_text: text || undefined, file });
  };

  const startEditing = (a: Assignment) => {
    setAnswer(a.submission?.answer_text ?? '');
    setFile(null);
    setEditing(true);
  };

  // ── Parts ──────────────────────────────────────────────────────────────────
  // What it is, its dates and marks, and where it stands.
  const renderHead = (a: Assignment) => {
    const standing = teacher
      ? a.is_active === false
        ? HIDDEN
        : a.window_status === 'upcoming'
        ? UPCOMING
        : a.window_status === 'closed'
        ? CLOSED
        : null
      : a.submission
      ? null // said on their submission, below
      : a.window_status === 'upcoming'
      ? UPCOMING
      : a.window_status === 'closed'
      ? CLOSED
      : TO_SUBMIT;
    const sub = [a.subject, classLabel(a)].filter(Boolean).join(' · ');
    return (
      <Part skeleton={skeleton}>
        <View style={s.head}>
          {skeleton ? <Skeleton width={46} height={46} radius={9} /> : <SubjectIcon image={a.subject_image} size={46} />}
          <View style={s.headBody}>
            <Words skeleton={skeleton} style={words.title}>
              {a.title}
            </Words>
            {!!sub && (
              <Words skeleton={skeleton} style={words.meta}>
                {sub}
              </Words>
            )}
          </View>
        </View>
        {standing && <StandingPill standing={standing} skeleton={skeleton} />}
        <Facts
          skeleton={skeleton}
          rows={[
            ['Opens', whenLabel(a.start_date)],
            ['Due', whenLabel(a.end_date)],
            ['Marks', a.total_marks > 0 ? num(a.total_marks) : '—'],
            ['Type', kindLabel(a)],
            ['Set by', teacher ? a.created_by : null],
            ['Students', teacher && a.is_active === false ? 'Hidden from students' : null],
          ]}
        />
      </Part>
    );
  };

  const renderInstructions = (a: Assignment) =>
    (!!a.description || !!a.file) && (
      <Part title={a.description ? 'Instructions' : 'Attachment'} skeleton={skeleton}>
        {!!a.description && <Passage text={a.description} skeleton={skeleton} />}
        {!!a.file && <FileBox name={a.file} sub="Tap to open" onPress={() => openFile(a.file)} skeleton={skeleton} />}
      </Part>
    );

  // A question, its options as `stateOf` reads them, and a tap when answering.
  const renderQuestion = (
    q: AssignmentQuestion,
    i: number,
    stateOf: (optionId: number, correct: boolean | null) => OptionState,
    onPick?: (optionId: number) => void,
    note?: string | null,
  ) => (
    <QuestionCard
      key={q.id}
      no={i + 1}
      worth={`${q.marks} mark${q.marks === 1 ? '' : 's'}`}
      text={q.question_text}
      note={note}
      skeleton={skeleton}
    >
      {q.options.map((o, j) => (
        <OptionRow
          key={o.id}
          index={j}
          text={o.text}
          state={stateOf(o.id, o.is_correct)}
          onPress={onPick ? () => onPick(o.id) : undefined}
          skeleton={skeleton}
        />
      ))}
    </QuestionCard>
  );

  // A student's sent answer.
  const renderSubmission = (a: Assignment) => {
    const sub = a.submission!;
    const canEdit = a.type === 'written' && sub.status === 'submitted' && a.window_status === 'open';
    return (
      <>
        <Part
          title="Your submission"
          end={<StandingPill standing={STATUS[sub.status]} skeleton={skeleton} />}
          skeleton={skeleton}
        >
          <Facts
            skeleton={skeleton}
            rows={[
              ['Sent', whenLabel(sub.submitted_at)],
              ['Score', a.type === 'mcq' && sub.mcq_score != null ? `${sub.mcq_score}/${a.total_marks}` : null],
              [
                'Marks',
                sub.marks != null ? `${num(sub.marks)}${a.total_marks > 0 ? `/${num(a.total_marks)}` : ''}` : null,
              ],
            ]}
          />
          {!!sub.remarks && <Passage label="Teacher's remark" text={sub.remarks} skeleton={skeleton} />}
          {a.type === 'written' && (
            <>
              {!!sub.answer_text && <Passage label="Your answer" text={sub.answer_text} skeleton={skeleton} />}
              {!!sub.file && (
                <FileBox
                  name={sub.file_name || sub.file}
                  sub="Tap to open"
                  onPress={() => openFile(sub.file)}
                  skeleton={skeleton}
                />
              )}
              {canEdit && !skeleton && (
                <SoftButton icon="create-outline" label="Edit your answer" onPress={() => startEditing(a)} />
              )}
            </>
          )}
        </Part>
        {a.type === 'mcq' && (a.questions ?? []).length > 0 && (
          <>
            <HomeworkSection title="Your answers" skeleton={skeleton} />
            {(a.questions ?? []).map((q, i) =>
              renderQuestion(
                q,
                i,
                (oid, correct) => reviewState(q, oid, correct),
                undefined,
                q.chosen_option_id == null ? 'Not answered' : null,
              ),
            )}
          </>
        )}
      </>
    );
  };

  // A student answering.
  const renderAttempt = (a: Assignment) => {
    if (a.type === 'mcq') {
      const qs = a.questions ?? [];
      return (
        <>
          <HomeworkSection title="Questions" skeleton={skeleton} />
          {qs.map((q, i) =>
            renderQuestion(
              q,
              i,
              oid => (picked[q.id] === oid ? 'picked' : 'idle'),
              oid => setPicked(p => ({ ...p, [q.id]: oid })),
            ),
          )}
          {skeleton ? (
            <Skeleton width="100%" height={52} radius={26} />
          ) : (
            <MainButton label="Submit answers" busy={sending} onPress={() => submitMcq(a)} />
          )}
        </>
      );
    }

    const mode = a.submission_mode || 'both';
    const keptFile = editing ? a.submission?.file : null;
    return (
      <>
        <Part title={editing ? 'Edit your answer' : 'Your answer'} skeleton={skeleton}>
          {skeleton ? (
            <>
              {mode !== 'file' && <Skeleton width="100%" height={140} radius={24} />}
              {mode !== 'text' && <Skeleton width="100%" height={66} radius={20} />}
            </>
          ) : (
            <>
              {mode !== 'file' && (
                <FormField
                  label={mode === 'both' ? 'Answer (optional with a file)' : 'Answer'}
                  tall
                  value={answer}
                  onChangeText={setAnswer}
                  placeholder="Write your answer here"
                />
              )}
              {mode !== 'text' &&
                (file ? (
                  <FileBox name={file.name} type={file.type} sub="Ready to send" onRemove={() => setFile(null)} />
                ) : (
                  <>
                    {!!keptFile && (
                      <FileBox
                        name={a.submission?.file_name || keptFile}
                        sub="Sent before · Tap to open"
                        onPress={() => openFile(keptFile)}
                      />
                    )}
                    <AttachBox
                      title={keptFile ? 'Replace the file' : 'Attach a file'}
                      sub="Photo, PDF or document, up to 10 MB"
                      onPress={() => setAttachOpen(true)}
                    />
                  </>
                ))}
              <Text style={words.note}>
                {mode === 'text'
                  ? 'Answer this one in text.'
                  : mode === 'file'
                  ? 'Answer this one with a file.'
                  : 'Write your answer, attach a file, or both.'}
              </Text>
            </>
          )}
        </Part>
        {skeleton ? (
          <Skeleton width="100%" height={52} radius={26} />
        ) : (
          <>
            <MainButton label={editing ? 'Send again' : 'Submit'} busy={sending} onPress={() => submitWritten(a)} />
            {editing && !sending && <SoftButton icon="close" label="Cancel" onPress={() => setEditing(false)} />}
          </>
        )}
      </>
    );
  };

  const renderNotice = (text: string) => (
    <Part skeleton={skeleton}>
      <Words skeleton={skeleton} style={words.note}>
        {text}
      </Words>
    </Part>
  );

  const renderStudentPart = (a: Assignment) => {
    if (a.submission && !editing) return renderSubmission(a);
    if (a.window_status === 'upcoming') {
      return renderNotice(`This assignment opens ${whenLabel(a.start_date)}. You can answer it then.`);
    }
    if (a.window_status === 'closed') return renderNotice('This assignment is closed.');
    return renderAttempt(a);
  };

  // One of the class: who, when they sent it, and how it stands.
  const renderPerson = (a: Assignment, r: RosterRow, i: number) => {
    const status = STATUS[r.status];
    const score =
      r.marks != null
        ? `${num(r.marks)}/${num(a.total_marks)}`
        : a.type === 'mcq' && r.mcq_score != null
        ? `${r.mcq_score}/${a.total_marks}`
        : null;
    const opens = !!r.submission_id && !skeleton;
    return (
      <TouchableOpacity
        key={r.student_detail_id}
        style={[s.person, i > 0 && s.personLine]}
        activeOpacity={0.6}
        disabled={!opens}
        accessibilityRole={opens ? 'button' : undefined}
        onPress={() =>
          navigation.navigate('AssignmentSubmission', {
            assignmentId: a.id,
            submissionId: r.submission_id,
            assignment: a,
            row: r,
          })
        }
      >
        <Initials name={r.name} size={38} skeleton={skeleton} />
        <View style={s.personBody}>
          <Words skeleton={skeleton} style={s.personName} numberOfLines={1}>
            {r.name}
          </Words>
          <Words skeleton={skeleton} style={words.meta} numberOfLines={2}>
            {[r.roll_no ? `Roll ${r.roll_no}` : null, r.submitted_at ? whenLabel(r.submitted_at) : status.label]
              .filter(Boolean)
              .join(' · ')}
          </Words>
        </View>
        {score ? (
          <Words skeleton={skeleton} style={s.score}>
            {score}
          </Words>
        ) : r.status === 'pending' ? (
          <Words skeleton={skeleton} style={words.meta}>
            —
          </Words>
        ) : (
          <View>
            <StandingPill standing={status} skeleton={skeleton} />
          </View>
        )}
        {opens && <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={15} color={SITE.hint} />}
      </TouchableOpacity>
    );
  };

  // A teacher's view: the questions with their answers, then the class.
  const renderTeacherPart = (a: Assignment) => {
    const roster = a.roster ?? [];
    const stats = a.stats ?? {
      total: roster.length,
      submitted: roster.filter(r => r.status !== 'pending').length,
      pending: 0,
      reviewed: 0,
    };
    const figures: MarksFigure[] = [
      { label: 'Submitted', value: String(stats.submitted), tone: 'teal' },
      { label: 'Left', value: String(Math.max(0, stats.total - stats.submitted)) },
      { label: 'Checked', value: String(stats.reviewed) },
    ];
    return (
      <>
        {a.type === 'mcq' && (a.questions ?? []).length > 0 && (
          <>
            <HomeworkSection title="Questions" skeleton={skeleton} />
            {(a.questions ?? []).map((q, i) => renderQuestion(q, i, (_oid, correct) => (correct ? 'answer' : 'idle')))}
          </>
        )}

        <Part
          title="Submissions"
          end={
            <Words skeleton={skeleton} style={words.meta}>
              {`${stats.submitted} of ${stats.total}`}
            </Words>
          }
          skeleton={skeleton}
        >
          {skeleton ? (
            <Skeleton width="100%" height={8} radius={4} />
          ) : (
            <MarksBar part={stats.submitted} of={stats.total} thick />
          )}
          <MarksFigures items={figures} skeleton={skeleton} />
          {roster.length === 0 && !skeleton ? (
            <Text style={words.note}>No students in this class yet.</Text>
          ) : (
            <View style={s.people}>{roster.map((r, i) => renderPerson(a, r, i))}</View>
          )}
        </Part>
      </>
    );
  };

  const renderBody = () => {
    if (error && !detail && !skeleton) return <SubjectsError message={error} onRetry={() => load(true)} />;
    if (!shown) return null;
    return (
      <ScrollView
        style={look.fill}
        contentContainerStyle={look.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        // The skeleton stands in for the spinner.
        refreshControl={<AppRefreshControl refreshing={false} onRefresh={onRefresh} />}
      >
        <View pointerEvents={skeleton ? 'none' : 'auto'} style={s.page}>
          {renderHead(shown)}
          {renderInstructions(shown)}
          {teacher ? renderTeacherPart(shown) : renderStudentPart(shown)}
        </View>
      </ScrollView>
    );
  };

  return (
    <SitePage>
      <KeyboardAvoidingView style={look.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <AttendanceHeader
          title="Assignment"
          onBack={() => navigation.goBack()}
          right={
            teacher && detail
              ? {
                  icon: 'create-outline',
                  size: 18,
                  label: 'Edit assignment',
                  onPress: () => navigation.navigate('AssignmentForm', { assignment: detail }),
                }
              : undefined
          }
        />
        {renderBody()}
      </KeyboardAvoidingView>
      <OptionSheet
        visible={attachOpen}
        title="Attach"
        options={[
          { key: 'photo', label: 'Photo', sub: 'From your gallery' },
          { key: 'document', label: 'Document', sub: 'PDF, Word, Excel, PowerPoint or text' },
        ]}
        selected={[]}
        onPick={attach}
        onClose={() => setAttachOpen(false)}
      />
    </SitePage>
  );
};

export default AssignmentDetailScreen;

const s = StyleSheet.create({
  page: { gap: 14 },

  head: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  headBody: { flex: 1, gap: 2 },

  // The class, student by student; the card's own padding stands under the last.
  people: { marginVertical: -4 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  personLine: { borderTopWidth: 1, borderTopColor: ROW_LINE },
  personBody: { flex: 1, gap: 2 },
  personName: { fontSize: 14.5, lineHeight: 20, fontWeight: '600', color: SITE.ink },
  score: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: SITE.teal700 },
});
