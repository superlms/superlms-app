import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useFocusLoad } from '../../hooks/useRefresh';
import { useLastLoaded } from '../../hooks/useLastLoaded';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { SITE, SitePage } from '../more/siteLook';
import { SubjectsError, subjectStyles as look } from '../subjects/SubjectsScreen';
import { plural } from '../subjects/subjectsUi';
import { DateTile, ExamPill, MarksFigures, type MarksFigure } from '../teacherUpload/marksLook';
import { getExamDetail, examErrorMessage } from '../../api/examApi';
import type { Exam, SyllabusItem } from './examData';
import { ExamPart, NumberTile, examStyles } from './examLook';
import { Words, dayOf, examWhen, examsToDraw, humanize, longDate, shortRange } from './examUi';

/**
 * Exam Detail, for students and teachers, in the website's look: what the exam
 * is, when, and its marks in one card, then a card each for its dates, what it
 * is about, what it covers and — for a student — the instructions.
 *
 * Route params:
 *   exam    – the exam from the list, drawn at once
 *   examId  – when opened without one (the home screen)
 *   teacher – true for a teacher, who goes without the student's instructions
 *
 * A load — the first, a pull to refresh, Try again — draws the page as a
 * skeleton from its own data: the exam on screen or from the list, with the
 * syllabus and description this exam had last time (else another exam's
 * syllabus, else an ordinary one).
 */

const TITLE = 'Exam Detail';

// An ordinary syllabus, for a detail never loaded on this phone.
const SAMPLE_SYLLABUS: SyllabusItem[] = [
  { subject: 'English', topics: ['Reading comprehension', 'Grammar', 'Letter writing'] },
  { subject: 'Mathematics', topics: ['Number system', 'Algebra', 'Geometry', 'Mensuration'] },
  { subject: 'Science', topics: ['Food', 'Materials', 'Living things'] },
];

const isExam = (v: Exam | null | undefined): v is Exam => !!v && typeof v.name === 'string';

// A fact: its name on the left, what it is on the right.
const Fact = ({
  label,
  value,
  first,
  skeleton,
}: {
  label: string;
  value: string;
  first: boolean;
  skeleton: boolean;
}) => (
  <View style={[s.fact, !first && examStyles.rowLine]}>
    <Words skeleton={skeleton} style={s.factLabel}>
      {label}
    </Words>
    <View style={s.factValueBox}>
      <Words skeleton={skeleton} style={s.factValue}>
        {value}
      </Words>
    </View>
  </View>
);

const same = (a?: string, b?: string) =>
  (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase();

const ExamDetailScreen = ({ navigation, route }: any) => {
  const summary: Exam | undefined = route.params?.exam;
  const examId: string | number | undefined = route.params?.examId ?? summary?.id;
  // The instructions are the student's (admit card, hall); a teacher goes without them.
  const teacher = !!route.params?.teacher;

  const [detail, setDetail] = useState<Exam | null>(null);
  // The skeleton shows on the first load, on a pull to refresh and on "Try
  // again"; coming back to the screen updates it in place.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastHere, rememberHere] = useLastLoaded<Exam>(examId != null ? `exam-detail:${examId}` : null);
  const [lastAny, rememberAny] = useLastLoaded<Exam>('exam-detail');

  const load = useCallback(
    async (showSkeleton = false) => {
      if (examId == null) {
        setError('Exam not found.');
        setLoading(false);
        return;
      }
      if (showSkeleton) setLoading(true);
      setError(null);
      try {
        const next = await getExamDetail(examId);
        setDetail(next);
        rememberHere(next);
        rememberAny(next);
      } catch (e: any) {
        console.log('[getExamDetail] Error:', e?.response?.status, e?.message);
        setError(examErrorMessage(e));
      } finally {
        setLoading(false);
      }
    },
    [examId, rememberHere, rememberAny],
  );

  const reload = useCallback(() => load(true), [load]);

  useFocusLoad(() => load());

  // While loading: the exam as far as it is known, shaped by what it held
  // last time. Once there is an exam on screen it stays there; a failed
  // refresh does not swap it for an error.
  const drawn = (): Exam => {
    if (detail) return detail;
    const here = isExam(lastHere) ? lastHere : null;
    const base = summary ?? here ?? examsToDraw(false, [], null)[0];
    return {
      ...base,
      description: here ? here.description : base.description,
      syllabus: here
        ? here.syllabus
        : isExam(lastAny) && lastAny.syllabus.length > 0
        ? lastAny.syllabus
        : SAMPLE_SYLLABUS,
    };
  };

  const shown: Exam | null = loading ? drawn() : detail ?? summary ?? null;

  const renderPage = (exam: Exam, skeleton: boolean) => {
    const live = exam.status === 'Ongoing';
    const done = exam.status === 'Completed';
    const when = examWhen(exam);
    const type = humanize(exam.type);
    const term = humanize(exam.term);

    const marks: MarksFigure[] = [
      ...(exam.totalMarks > 0
        ? [{ label: 'Total marks', value: String(exam.totalMarks), tone: 'teal' as const }]
        : []),
      ...(exam.passingMarks > 0 ? [{ label: 'Passing marks', value: String(exam.passingMarks) }] : []),
    ];

    // Only the lines that are actually filled in, and no term that merely
    // repeats the type or name above.
    const facts = [
      ['Academic Year', exam.academicYear],
      ['Term', same(term, type) || same(term, exam.name) ? '' : term],
      ['Starts', longDate(exam.startIso)],
      ['Ends', longDate(exam.endIso)],
    ].filter(([, v]) => !!v) as [string, string][];

    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={look.scroll}
        // The skeleton stands in for the spinner.
        refreshControl={<AppRefreshControl refreshing={false} onRefresh={reload} />}
      >
        {/* What it is, when, where it stands, and its marks */}
        <View style={[look.card, s.head]}>
          <View style={s.headRow}>
            <DateTile day={dayOf(exam.startIso)} quiet={done} skeleton={skeleton} />
            <View style={s.headText}>
              {!!type && !same(type, exam.name) && (
                <Words skeleton={skeleton} style={look.kicker}>
                  {type.toUpperCase()}
                </Words>
              )}
              <Words skeleton={skeleton} style={examStyles.title}>
                {exam.name}
              </Words>
              <Words skeleton={skeleton} style={examStyles.strong}>
                {shortRange(exam)}
              </Words>
            </View>
          </View>
          <View style={s.standing}>
            <ExamPill live={live} quiet={done} skeleton={skeleton}>
              {exam.status}
            </ExamPill>
            {!!when && (
              <Words skeleton={skeleton} style={look.meta}>
                {when}
              </Words>
            )}
          </View>
          {marks.length > 0 && <MarksFigures items={marks} skeleton={skeleton} />}
        </View>

        {facts.length > 0 && (
          <ExamPart skeleton={skeleton}>
            {facts.map(([label, value], i) => (
              <Fact key={label} label={label} value={value} first={i === 0} skeleton={skeleton} />
            ))}
          </ExamPart>
        )}

        {!!exam.description && (
          <ExamPart title="About" skeleton={skeleton}>
            <View style={s.about}>
              <Words skeleton={skeleton} style={examStyles.text}>
                {exam.description}
              </Words>
            </View>
          </ExamPart>
        )}

        {exam.syllabus.length > 0 && (
          <ExamPart title="Syllabus" note={plural(exam.syllabus.length, 'subject')} skeleton={skeleton}>
            {exam.syllabus.map((item, i) => (
              <View key={`${item.subject}-${i}`} style={[s.subject, i > 0 && examStyles.rowLine]}>
                <View style={s.subjectTop}>
                  <View style={look.fill}>
                    <Words skeleton={skeleton} style={s.subjectName}>
                      {item.subject}
                    </Words>
                  </View>
                  <Words skeleton={skeleton} style={look.meta}>
                    {plural(item.topics.length, 'topic')}
                  </Words>
                </View>
                {item.topics.length > 0 && (
                  <Words skeleton={skeleton} style={s.topics}>
                    {item.topics.join('  ·  ')}
                  </Words>
                )}
              </View>
            ))}
          </ExamPart>
        )}

        {!teacher && exam.instructions.length > 0 && (
          <ExamPart title="Instructions" skeleton={skeleton}>
            {exam.instructions.map((text, i) => (
              <View key={i} style={[s.instruction, i > 0 && examStyles.rowLine]}>
                <NumberTile n={i + 1} skeleton={skeleton} />
                <View style={look.fill}>
                  <Words skeleton={skeleton} style={examStyles.text}>
                    {text}
                  </Words>
                </View>
              </View>
            ))}
          </ExamPart>
        )}
      </ScrollView>
    );
  };

  return (
    <SitePage>
      <AttendanceHeader title={TITLE} onBack={() => navigation.goBack()} />
      {shown ? (
        renderPage(shown, loading)
      ) : (
        <SubjectsError message={error ?? 'Exam not found.'} onRetry={reload} />
      )}
    </SitePage>
  );
};

export default ExamDetailScreen;

const s = StyleSheet.create({
  // The exam
  head: { padding: 16, gap: 14 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  headText: { flex: 1, gap: 2 },
  standing: { flexDirection: 'row', alignItems: 'center', gap: 10 },

  // Facts
  fact: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 12 },
  factLabel: { fontSize: 13.5, lineHeight: 20, color: SITE.muted },
  factValueBox: { flexShrink: 1 },
  factValue: { fontSize: 14, lineHeight: 20, fontWeight: '600', textAlign: 'right', color: SITE.ink },

  about: { paddingBottom: 12 },

  // Syllabus
  subject: { gap: 3, paddingVertical: 11 },
  subjectTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  subjectName: { fontSize: 14.5, lineHeight: 20, fontWeight: '600', color: SITE.ink },
  topics: { fontSize: 13, lineHeight: 20, color: SITE.muted },

  // Instructions
  instruction: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
});
