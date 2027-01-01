import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { useLastLoaded } from '../../hooks/useLastLoaded';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { HomeworkSection } from '../homework/homeworkLook';
import { SitePage } from '../more/siteLook';
import { SubjectsError, subjectStyles as look } from '../subjects/SubjectsScreen';
import {
  getAssignmentSubmission,
  assignmentErrorMessage,
  type Assignment,
  type RosterRow,
  type SubmissionDetail,
} from '../../api/assignmentApi';
import {
  Facts,
  FileBox,
  Initials,
  OptionRow,
  Part,
  Passage,
  QuestionCard,
  STATUS,
  StandingPill,
  Words,
  assignmentStyles as words,
  num,
  openFile,
  whenLabel,
  type OptionState,
} from './assignmentUi';

/**
 * What one student turned in, for their teacher, in the website's look: who, when, where it stands
 * (status, marks, remark), then their written answer and file — or each MCQ
 * with the option they chose and the right one, and their score.
 *
 * While it loads, it is drawn from the student's row on the class list, the
 * assignment, and what this page held last time.
 */

const SAMPLE_TEXT =
  'The answer as the student wrote it, line after line, running on for a few sentences like a short paragraph.';

const AssignmentSubmissionScreen = ({ navigation, route }: any) => {
  const assignmentId: number = route.params?.assignmentId;
  const submissionId: number = route.params?.submissionId;
  const assignment: Assignment | undefined = route.params?.assignment;
  const row: RosterRow | undefined = route.params?.row;

  const [detail, setDetail] = useState<SubmissionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastHere, rememberHere] = useLastLoaded<SubmissionDetail>(`assignment-submission:${submissionId}`);

  const load = useCallback(
    async (showSkeleton = false) => {
      if (showSkeleton) setLoading(true);
      setError(null);
      try {
        const next = await getAssignmentSubmission(assignmentId, submissionId);
        setDetail(next);
        rememberHere(next);
      } catch (e: any) {
        console.log('[AssignmentSubmission] Error:', e?.response?.status, e?.message);
        setError(assignmentErrorMessage(e));
      } finally {
        setLoading(false);
      }
    },
    [assignmentId, submissionId, rememberHere],
  );

  const { refreshing, onRefresh } = useRefresh(() => load(true));
  useFocusLoad(() => load());

  // While loading: the row and the assignment as the class list had them.
  const drawn = (): SubmissionDetail => {
    if (lastHere && lastHere.id === submissionId) return lastHere;
    const a: Assignment | undefined = assignment;
    return {
      id: submissionId,
      assignment: a as Assignment,
      student: { id: row?.student_detail_id ?? null, name: row?.name ?? 'Student name', roll_no: row?.roll_no ?? '1', image: null },
      status: row?.status && row.status !== 'pending' ? row.status : 'submitted',
      answer_text: a?.type === 'mcq' ? null : SAMPLE_TEXT,
      file: null,
      file_name: null,
      marks: row?.marks ?? null,
      mcq_score: row?.mcq_score ?? null,
      remarks: null,
      submitted_at: row?.submitted_at ?? null,
      answers:
        a?.type === 'mcq'
          ? (a.questions ?? []).map(q => ({ ...q, question_id: q.id, chosen_option_id: q.options[0]?.id ?? null }))
          : [],
    };
  };

  const skeleton = loading || refreshing;
  const shown = skeleton ? drawn() : detail;
  const a = shown?.assignment ?? assignment;
  const total = a?.total_marks ?? 0;

  const renderPage = (d: SubmissionDetail) => {
    const isMcq = (d.assignment?.type ?? assignment?.type) === 'mcq';
    const sub = [d.student.roll_no ? `Roll ${d.student.roll_no}` : null, a?.title].filter(Boolean).join(' · ');
    return (
      <View style={s.page} pointerEvents={skeleton ? 'none' : 'auto'}>
        {/* Who, and where it stands */}
        <Part skeleton={skeleton}>
          <View style={s.head}>
            <Initials name={d.student.name} size={46} skeleton={skeleton} />
            <View style={s.headBody}>
              <Words skeleton={skeleton} style={words.title}>
                {d.student.name ?? 'Student'}
              </Words>
              {!!sub && (
                <Words skeleton={skeleton} style={words.meta}>
                  {sub}
                </Words>
              )}
            </View>
          </View>
          <StandingPill standing={STATUS[d.status]} skeleton={skeleton} />
          <Facts
            skeleton={skeleton}
            rows={[
              ['Sent', whenLabel(d.submitted_at)],
              ['Score', isMcq && d.mcq_score != null ? `${d.mcq_score}/${total}` : null],
              ['Marks', d.marks != null ? `${num(d.marks)}${total > 0 ? `/${num(total)}` : ''}` : null],
            ]}
          />
          {!!d.remarks && <Passage label="Remark" text={d.remarks} skeleton={skeleton} />}
        </Part>

        {/* What they sent */}
        {isMcq ? (
          <>
            <HomeworkSection title="Answers" skeleton={skeleton} />
            {d.answers.map((q, i) => (
              <QuestionCard
                key={q.question_id}
                no={i + 1}
                worth={q.chosen_option_id == null ? 'Not answered' : q.is_correct ? `+${q.marks}` : '0'}
                text={q.question_text}
                skeleton={skeleton}
              >
                {q.options.map((o, j) => {
                  const chosen = q.chosen_option_id === o.id;
                  const state: OptionState = chosen ? (o.is_correct ? 'right' : 'wrong') : o.is_correct ? 'answer' : 'idle';
                  return <OptionRow key={o.id} index={j} text={o.text} state={state} skeleton={skeleton} />;
                })}
              </QuestionCard>
            ))}
          </>
        ) : (
          <Part title="Answer" skeleton={skeleton}>
            {d.answer_text ? (
              <Passage text={d.answer_text} skeleton={skeleton} />
            ) : (
              !d.file && <Text style={words.note}>Nothing was written.</Text>
            )}
            {!!d.file && (
              <FileBox
                name={d.file_name || d.file}
                sub="Tap to open"
                onPress={() => openFile(d.file)}
                skeleton={skeleton}
              />
            )}
          </Part>
        )}
      </View>
    );
  };

  const renderBody = () => {
    if (error && !detail && !skeleton) return <SubjectsError message={error} onRetry={() => load(true)} />;
    if (!shown) return null;
    return (
      <ScrollView
        contentContainerStyle={look.scroll}
        showsVerticalScrollIndicator={false}
        // The skeleton stands in for the spinner.
        refreshControl={<AppRefreshControl refreshing={false} onRefresh={onRefresh} />}
      >
        {renderPage(shown)}
      </ScrollView>
    );
  };

  return (
    <SitePage>
      <AttendanceHeader title="Submission" onBack={() => navigation.goBack()} />
      {renderBody()}
    </SitePage>
  );
};

export default AssignmentSubmissionScreen;

const s = StyleSheet.create({
  page: { gap: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  headBody: { flex: 1, gap: 2 },
});
