import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import moment from 'moment';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useFocusLoad } from '../../hooks/useRefresh';
import { useLastLoaded } from '../../hooks/useLastLoaded';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { DocNoData } from '../more/docUi';
import { SitePage } from '../more/siteLook';
import { SubjectsError, subjectStyles as look } from '../subjects/SubjectsScreen';
import { plural } from '../subjects/subjectsUi';
import { DateTile, ExamPill } from '../teacherUpload/marksLook';
import {
  getExamDateSheet,
  examErrorMessage,
  type DateSheetClass,
  type DateSheetPaper,
  type ExamDateSheet,
} from '../../api/examApi';
import type { Exam } from './examData';
import { CountCard, ExamPart, examStyles } from './examLook';
import { Words } from './examUi';
import { dayOf, papersRange, soon, timeLine } from './paperUi';

/**
 * One exam's date sheet, in the website's look: how many papers in one card,
 * then the papers day by day in another — the date, the subject, the time and
 * how long it runs. A student sees their class's sheet; a teacher
 * sees a card per class they teach, with their own subjects' papers.
 *
 * Route params:
 *   exam    – the exam, from the list
 *   teacher – true for a teacher
 *
 * A load — the first, a pull to refresh, Try again — draws the page as a
 * skeleton from the sheet it shows, the one this exam had last time, or an
 * ordinary one.
 */

const classLabel = (c: DateSheetClass) => [c.standard_name, c.section_name].filter(Boolean).join(' - ');

// ── A sheet to draw before this exam's has loaded here ───────────────────────
const sampleSheet = (exam: Exam, teacher: boolean): ExamDateSheet => {
  const start = dayOf(exam.startIso) ?? moment().startOf('day');
  const subjects = teacher ? ['Mathematics', 'Mathematics'] : ['English', 'Hindi', 'Mathematics', 'Science', 'Social Science'];
  const papers = (names: string[], offset: number): DateSheetPaper[] =>
    names.map((name, i) => ({
      id: -(offset + i + 1),
      subject_id: -(offset + i + 1),
      subject_name: name,
      subject_image: null,
      exam_date: start.clone().add(i * 2, 'days').format('YYYY-MM-DD'),
      start_time: '10:00',
      end_time: '13:00',
      shift: 1,
    }));
  return {
    exam,
    classes: teacher
      ? [
          { standard_id: -1, standard_name: 'Class 6', section_id: -1, section_name: 'A', papers: papers(subjects.slice(0, 1), 0) },
          { standard_id: -2, standard_name: 'Class 7', section_id: -2, section_name: 'A', papers: papers(subjects.slice(1), 10) },
        ]
      : [{ standard_id: -1, standard_name: 'Class 6', section_id: -1, section_name: 'A', papers: papers(subjects, 0) }],
  };
};

const isSheet = (v: ExamDateSheet | null | undefined): v is ExamDateSheet => !!v && Array.isArray(v.classes);

// ── One paper ────────────────────────────────────────────────────────────────
//  [ OCT ]  Mathematics                       In 5 days
//  [  2  ]  10:00 AM – 1:00 PM  ·  3 hrs
//           Friday · Shift 2
// The tile is solid on the paper's own day, and grey once it is over.
const PaperRow = ({
  paper,
  showShift,
  first,
  skeleton,
}: {
  paper: DateSheetPaper;
  showShift: boolean;
  first: boolean;
  skeleton: boolean;
}) => {
  const day = dayOf(paper.exam_date);
  const today = !!day && day.isSame(moment(), 'day');
  const past = !!day && day.isBefore(moment().startOf('day'));
  const when = day ? soon(day) : null;

  return (
    <View style={[examStyles.row, !first && examStyles.rowLine]}>
      <DateTile day={day} live={today} quiet={past} icon="calendar-outline" skeleton={skeleton} />
      <View style={s.body}>
        <View style={s.top}>
          <View style={look.fill}>
            <Words skeleton={skeleton} style={look.name} numberOfLines={2}>
              {paper.subject_name || 'Subject'}
            </Words>
          </View>
          {!!when && (
            <ExamPill live={today} skeleton={skeleton}>
              {when}
            </ExamPill>
          )}
        </View>
        <Words skeleton={skeleton} style={examStyles.strong} numberOfLines={1}>
          {timeLine(paper)}
        </Words>
        <Words skeleton={skeleton} style={look.meta} numberOfLines={1}>
          {[day ? day.format('dddd') : 'Date to be announced', showShift ? `Shift ${paper.shift || 1}` : null]
            .filter(Boolean)
            .join(' · ')}
        </Words>
      </View>
    </View>
  );
};

const ExamDateSheetScreen = ({ navigation, route }: any) => {
  const exam: Exam = route.params.exam;
  const teacher = !!route.params?.teacher;
  const [sheet, setSheet] = useState<ExamDateSheet | null>(null);
  // The skeleton shows on the first load, on a pull to refresh and on "Try
  // again"; coming back to the screen updates it in place.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [last, rememberLast] = useLastLoaded<ExamDateSheet>(
    `datesheet:${teacher ? 'teacher' : 'student'}:${exam.id}`,
  );

  const load = useCallback(
    async (showSkeleton = false) => {
      if (showSkeleton) setLoading(true);
      setError(null);
      try {
        const next = await getExamDateSheet(exam.id);
        setSheet(next);
        rememberLast(next);
      } catch (e: any) {
        console.log('[getExamDateSheet] Error:', e?.response?.status, e?.message);
        setError(examErrorMessage(e));
      } finally {
        setLoading(false);
      }
    },
    [exam.id, rememberLast],
  );

  const reload = useCallback(() => load(true), [load]);

  useFocusLoad(() => load());

  // The sheet the page is drawn from: while loading, what it last showed.
  const view: ExamDateSheet | null = loading
    ? sheet ?? (isSheet(last) ? last : sampleSheet(exam, teacher))
    : sheet;

  const renderPage = (v: ExamDateSheet, skeleton: boolean) => {
    const classes = v.classes.filter(c => c.papers.length > 0);
    const papers = classes.flatMap(c => c.papers);
    const range = papersRange(papers);
    const own = v.classes[0];

    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[look.scroll, papers.length === 0 && look.scrollEmpty]}
        // The skeleton stands in for the spinner.
        refreshControl={<AppRefreshControl refreshing={false} onRefresh={reload} />}
      >
        {papers.length === 0 ? (
          <DocNoData
            icon="calendar-outline"
            title="No date sheet yet"
            subtitle={
              teacher
                ? 'The date sheet for your classes and subjects will appear here once the school sets it.'
                : 'Your class’s date sheet will appear here once the school sets it.'
            }
            skeleton={skeleton}
          />
        ) : (
          <>
            <CountCard
              kicker={teacher ? 'Your subjects’ papers' : (own && classLabel(own)) || 'Your class'}
              count={papers.length}
              title={[papers.length === 1 ? 'paper' : 'papers', teacher ? `in ${classes.length} ${classes.length === 1 ? 'class' : 'classes'}` : null]
                .filter(Boolean)
                .join(' ')}
              meta={range}
              skeleton={skeleton}
            />

            {classes.map(c => {
              const showShift = c.papers.some(p => (p.shift || 1) > 1);
              return (
                <ExamPart
                  key={`${c.standard_id}-${c.section_id ?? 0}`}
                  title={teacher ? classLabel(c) : undefined}
                  note={teacher ? plural(c.papers.length, 'paper') : undefined}
                  skeleton={skeleton}
                >
                  {c.papers.map((p, i) => (
                    <PaperRow key={p.id} paper={p} showShift={showShift} first={i === 0} skeleton={skeleton} />
                  ))}
                </ExamPart>
              );
            })}
          </>
        )}
      </ScrollView>
    );
  };

  const renderBody = () => {
    if (loading && view) return renderPage(view, true);

    if (!sheet) {
      return <SubjectsError message={error ?? 'Something went wrong. Please try again.'} onRetry={reload} />;
    }

    return renderPage(sheet, false);
  };

  return (
    <SitePage>
      <AttendanceHeader title={exam.name} onBack={() => navigation.goBack()} />
      {renderBody()}
    </SitePage>
  );
};

export default ExamDateSheetScreen;

const s = StyleSheet.create({
  body: { flex: 1, gap: 3 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
});
