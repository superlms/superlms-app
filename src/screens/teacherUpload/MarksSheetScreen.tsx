import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Skeleton } from '../../components/Skeleton';
import AppRefreshControl from '../../components/AppRefreshControl';
import { AppAlert } from '../../components/AppDialog';
import { useFocusLoad } from '../../hooks/useRefresh';
import { useLastLoaded } from '../../hooks/useLastLoaded';
import { FONT_HEADING } from '../../utils/appFont';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { ROSE, ROSE_FILL, ROW_LINE } from '../fees/feesLook';
import { DocNoData } from '../more/docUi';
import { SITE, SitePage } from '../more/siteLook';
import { SubjectIcon } from '../subjects/subjectIcon';
import { SubjectsError, subjectStyles as look } from '../subjects/SubjectsScreen';
import {
  getMarksSheet,
  saveMarksSheet,
  marksErrorMessage,
  type MarksClass,
  type MarksSheet,
  type SheetStudent,
} from '../../api/marksApi';
import type { Exam } from '../exam/examData';
import { Words } from '../exam/examUi';
import { marksClassLabel } from './MarksClassesScreen';
import { MarksBar, MarksFigures, type MarksFigure } from './marksLook';
import SavingButton, { afterTick, saveStateOf, useSavedFlash } from '../../components/SavingButton';

/**
 * Marks, step three: one class's students for one exam and subject, in the
 * website's look — the class and its figures in one card, the students in
 * another.
 *
 * Until marks are saved the screen is the entry sheet — roll number, name and
 * admission number, a box for the marks and the exam's total. Once saved it
 * opens as the list of what was added, with Edit in the header; Edit opens this
 * same sheet again (pushed with `edit`), filled in.
 *
 * As on the web panel, saving marks every student left blank absent.
 *
 * A load — the first, a pull to refresh on the saved list, Try again — draws
 * the page as a skeleton from the sheet it shows: the one on screen, the one
 * this class had last time, or, before that, one as long as the class with
 * as many marks and absences as the class list said.
 */

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

// 45 → "45", 45.5 → "45.5", 45.25 → "45.25"
const fmt = (n: number) => String(Number(n.toFixed(2)));

// Digits and one decimal point (two places), never above the total.
const cleanMark = (raw: string, max: number): string => {
  let t = raw.replace(/,/g, '.').replace(/[^0-9.]/g, '');
  const dot = t.indexOf('.');
  if (dot !== -1) t = t.slice(0, dot + 1) + t.slice(dot + 1).replace(/\./g, '').slice(0, 2);
  if (t.startsWith('.')) t = `0${t}`;
  const n = parseFloat(t);
  return !isNaN(n) && n > max ? String(max) : t;
};

const parseMark = (v?: string): number | null => {
  const n = parseFloat(v ?? '');
  return isNaN(n) ? null : n;
};

// The boxes as a saved sheet fills them: marks, and blank for the absent.
const typedOf = (sheet: MarksSheet) => {
  const typed: Record<number, string> = {};
  sheet.students.forEach(st => {
    if (st.saved && !st.is_absent && st.marks_obtained != null) {
      typed[st.student_detail_id] = fmt(st.marks_obtained);
    }
  });
  return typed;
};

// ── A sheet to draw before the class has ever loaded here ────────────────────
const SAMPLE_NAMES = [
  'Aarav Sharma',
  'Ananya Verma',
  'Arjun Singh',
  'Diya Patel',
  'Ishaan Gupta',
  'Kavya Reddy',
  'Krishna Yadav',
  'Meera Joshi',
  'Mohit Kumar',
  'Neha Mishra',
  'Pranav Nair',
  'Riya Chauhan',
  'Rohan Mehta',
  'Saanvi Iyer',
  'Shreya Pandey',
  'Vihaan Rao',
];

const sampleSheet = (exam: Exam, cls: MarksClass): MarksSheet => {
  const total = exam.totalMarks > 0 ? exam.totalMarks : 100;
  const uploaded = cls.saved > 0;
  return {
    exam: { id: Number(exam.id), name: exam.name, total_marks: total, passing_marks: null },
    uploaded,
    students: Array.from({ length: cls.students }, (_, i): SheetStudent => {
      const saved = uploaded && i < cls.saved;
      const absent = saved && i >= cls.saved - cls.absent;
      return {
        student_detail_id: -(i + 1),
        name: SAMPLE_NAMES[i % SAMPLE_NAMES.length],
        roll_no: String(i + 1),
        admission_no: `ADM${1001 + i}`,
        mark_id: null,
        saved,
        is_absent: absent,
        marks_obtained: saved && !absent ? Math.round(total * (0.45 + ((i * 37) % 50) / 100)) : null,
        max_marks: saved ? total : null,
        percentage: null,
        grade: saved ? (absent ? 'AB' : 'A') : null,
      };
    }),
  };
};

// ── A saved student ──────────────────────────────────────────────────────────
//   (1)  Aarav Sharma                               45 / 50
//        26TST510001                               Grade O
const SavedRow = ({
  st,
  serial,
  total,
  isLast,
  skeleton,
}: {
  st: SheetStudent;
  /** Its place in the list, from 1. */
  serial: number;
  total: number;
  isLast: boolean;
  skeleton: boolean;
}) => (
  <View style={[s.row, !isLast && s.rowDivider]}>
    {skeleton ? (
      <Skeleton width={32} height={32} radius={16} />
    ) : (
      <View style={s.serial}>
        <Text style={s.serialText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {serial}
        </Text>
      </View>
    )}
    <View style={s.body}>
      <Words skeleton={skeleton} style={s.name} numberOfLines={2}>
        {st.name}
      </Words>
      <Words skeleton={skeleton} style={s.meta} numberOfLines={1}>
        {st.admission_no || '—'}
      </Words>
    </View>
    <View style={s.result}>
      {!st.saved ? (
        <Words skeleton={skeleton} style={s.notAdded}>
          Not added
        </Words>
      ) : st.is_absent ? (
        <View style={!skeleton && s.absentPill}>
          <Words skeleton={skeleton} style={s.absent}>
            Absent
          </Words>
        </View>
      ) : (
        <>
          <Words skeleton={skeleton} style={s.score}>
            {fmt(st.marks_obtained ?? 0)}
            <Text style={s.outOf}> / {fmt(st.max_marks ?? total)}</Text>
          </Words>
          {!!st.grade && (
            <View style={!skeleton && s.gradePill}>
              <Words skeleton={skeleton} style={s.grade}>
                Grade {st.grade}
              </Words>
            </View>
          )}
        </>
      )}
    </View>
  </View>
);

const MarksSheetScreen = ({ navigation, route }: any) => {
  const { exam, cls, edit } = route.params as { exam: Exam; cls: MarksClass; edit?: boolean };
  const key = useMemo(
    () => ({
      exam_id: Number(exam.id),
      standard_id: cls.standard_id,
      section_id: cls.section_id,
      subject_id: cls.subject_id,
    }),
    [exam.id, cls.standard_id, cls.section_id, cls.subject_id],
  );

  const [sheet, setSheet] = useState<MarksSheet | null>(null);
  // The skeleton shows on the first load, on a pull to refresh and on "Try
  // again"; coming back from Edit updates the list in place.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [marks, setMarks] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);
  // Green with a tick for a moment once saved.
  const [saved, flashSaved] = useSavedFlash();
  const [last, rememberLast] = useLastLoaded<MarksSheet>(
    `marks-sheet:${key.exam_id}:${key.standard_id}:${key.section_id}:${key.subject_id}`,
  );
  // Typed marks survive a return to the screen; only a clean sheet reloads.
  const dirty = useRef(false);
  const inputs = useRef<Record<number, TextInput | null>>({});

  const fill = (next: MarksSheet) => {
    dirty.current = false;
    setMarks(typedOf(next));
    setSheet(next);
  };

  const load = useCallback(
    async (showSkeleton = false) => {
      if (showSkeleton) setLoading(true);
      setError(null);
      try {
        const next = await getMarksSheet(key);
        fill(next);
        rememberLast(next);
      } catch (e: any) {
        console.log('[getMarksSheet] Error:', e?.response?.status, e?.message);
        setError(marksErrorMessage(e));
      } finally {
        setLoading(false);
      }
    },
    [key, rememberLast],
  );

  const reload = useCallback(() => load(true), [load]);

  // The saved list reloads when Edit comes back to it.
  useFocusLoad(() => {
    if (!dirty.current) load();
  });

  // The sheet the page is drawn from: while loading, what it last showed.
  const view: MarksSheet | null = loading
    ? sheet ?? (last && Array.isArray(last.students) ? last : null) ?? sampleSheet(exam, cls)
    : sheet;

  const editing = !!edit || (!!view && !view.uploaded);
  const students = useMemo(() => view?.students ?? [], [view]);
  const total = view?.exam.total_marks ?? (exam.totalMarks || 100);
  const typed = view && view !== sheet ? typedOf(view) : marks;

  const entered = students.filter(st => parseMark(typed[st.student_detail_id]) !== null).length;
  const blank = students.length - entered;

  const summary = useMemo(() => {
    const scored = students.filter(st => st.saved && !st.is_absent && st.marks_obtained != null);
    const sum = scored.reduce((acc, st) => acc + (st.marks_obtained ?? 0), 0);
    return {
      added: students.filter(st => st.saved).length,
      absent: students.filter(st => st.saved && st.is_absent).length,
      average: scored.length ? fmt(sum / scored.length) : null,
    };
  }, [students]);

  const setMark = (id: number, raw: string) => {
    dirty.current = true;
    const v = cleanMark(raw, total);
    setMarks(prev => {
      const next = { ...prev };
      if (v === '') delete next[id];
      else next[id] = v;
      return next;
    });
  };

  const focusNext = (index: number) => {
    const next = students[index + 1];
    if (next) inputs.current[next.student_detail_id]?.focus();
    else Keyboard.dismiss();
  };

  const submit = async () => {
    if (!sheet) return;
    Keyboard.dismiss();
    setSaving(true);
    try {
      const { sheet: next, message } = await saveMarksSheet(
        key,
        sheet.students.map(st => ({
          student_detail_id: st.student_detail_id,
          marks_obtained: parseMark(marks[st.student_detail_id]),
        })),
      );
      dirty.current = false;
      rememberLast(next);
      // Green with a tick for a moment, then on.
      flashSaved();
      if (!edit) fill(next);
      afterTick(() => {
        // Back to the saved list, which reloads on focus.
        if (edit) navigation.goBack();
        AppAlert.alert('Marks saved', message);
      });
    } catch (e: any) {
      console.log('[saveMarksSheet] Error:', e?.response?.status, e?.message);
      AppAlert.alert('Couldn’t save marks', marksErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const save = () => {
    if (entered === 0) {
      AppAlert.alert('Nothing to save', 'Enter marks for at least one student — the rest will be marked absent.');
      return;
    }
    if (blank > 0) {
      AppAlert.alert(
        'Mark absent?',
        `${plural(blank, 'student has', 'students have')} no marks and will be marked absent.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Save', onPress: submit },
        ],
      );
      return;
    }
    submit();
  };

  // Class, subject and exam, then the figures.
  const renderIntro = (v: MarksSheet, skeleton: boolean) => {
    const figures: MarksFigure[] = [{ label: 'Total marks', value: fmt(total) }];
    if (editing) {
      figures.push({ label: 'Entered', value: `${entered}`, tone: 'teal' }, { label: 'Left', value: `${blank}` });
    } else {
      figures.push({ label: 'Added', value: `${summary.added}`, tone: 'teal' });
      if (summary.absent > 0) figures.push({ label: 'Absent', value: `${summary.absent}`, tone: 'rose' });
      if (summary.average !== null) figures.push({ label: 'Average', value: summary.average });
    }
    return (
      <View style={[look.card, s.intro]}>
        <View style={s.introTop}>
          {skeleton ? <Skeleton width={46} height={46} radius={10} /> : <SubjectIcon image={cls.subject_image} size={46} />}
          <View style={s.body}>
            <Words skeleton={skeleton} style={s.introTitle} numberOfLines={1}>
              {cls.subject_name}
            </Words>
            <Words skeleton={skeleton} style={s.meta} numberOfLines={1}>
              {marksClassLabel(cls)} · {v.exam.name}
            </Words>
          </View>
        </View>
        <MarksFigures items={figures} skeleton={skeleton} />
        {editing && (
          <View style={s.progress}>
            {skeleton ? (
              <Skeleton width="100%" height={6} radius={4} />
            ) : (
              <MarksBar part={entered} of={students.length} />
            )}
            <Words skeleton={skeleton} style={s.hint}>
              Students left blank will be marked absent.
            </Words>
          </View>
        )}
      </View>
    );
  };

  const renderColumns = (skeleton: boolean) => (
    <View style={s.columns}>
      <View style={s.roll}>
        <Words skeleton={skeleton} style={s.column}>
          {editing ? 'Roll' : 'S.No.'}
        </Words>
      </View>
      <View style={s.body}>
        <Words skeleton={skeleton} style={s.column}>
          Student
        </Words>
      </View>
      <View style={editing ? s.markHead : s.result}>
        <Words skeleton={skeleton} style={s.column}>
          Marks
        </Words>
      </View>
    </View>
  );

  const renderEntryRow = (st: SheetStudent, i: number, skeleton: boolean) => {
    const value = typed[st.student_detail_id] ?? '';
    return (
      <View key={st.student_detail_id} style={[s.row, i < students.length - 1 && s.rowDivider]}>
        <View style={s.roll}>
          <Words skeleton={skeleton} style={s.rollText} numberOfLines={1}>
            {st.roll_no || '—'}
          </Words>
        </View>
        <View style={s.body}>
          <Words skeleton={skeleton} style={s.name} numberOfLines={2}>
            {st.name}
          </Words>
          <Words skeleton={skeleton} style={s.meta} numberOfLines={1}>
            {st.admission_no || '—'}
          </Words>
        </View>
        <View style={s.markCol}>
          {skeleton ? (
            <Skeleton width={62} height={42} radius={13} />
          ) : (
            <TextInput
              ref={r => {
                inputs.current[st.student_detail_id] = r;
              }}
              style={[s.input, value !== '' && s.inputFilled]}
              value={value}
              onChangeText={t => setMark(st.student_detail_id, t)}
              placeholder="—"
              placeholderTextColor={SITE.hint}
              keyboardType="decimal-pad"
              maxLength={6}
              returnKeyType={i < students.length - 1 ? 'next' : 'done'}
              blurOnSubmit={false}
              onSubmitEditing={() => focusNext(i)}
              editable={!saving}
            />
          )}
          <View style={s.outOfBox}>
            <Words skeleton={skeleton} style={s.outOfInput}>
              / {fmt(total)}
            </Words>
          </View>
        </View>
      </View>
    );
  };

  const renderPage = (v: MarksSheet, skeleton: boolean) => {
    if (students.length === 0) {
      return (
        <ScrollView
          contentContainerStyle={look.scrollEmpty}
          refreshControl={<AppRefreshControl refreshing={false} onRefresh={reload} />}
        >
          <DocNoData
            icon="people-outline"
            title="No students"
            subtitle="There are no students in this class yet."
            skeleton={skeleton}
          />
        </ScrollView>
      );
    }

    if (!editing) {
      return (
        <ScrollView
          contentContainerStyle={look.scroll}
          showsVerticalScrollIndicator={false}
          // The skeleton stands in for the spinner.
          refreshControl={<AppRefreshControl refreshing={false} onRefresh={reload} />}
        >
          {renderIntro(v, skeleton)}
          <View style={[look.card, s.sheet]}>
            {renderColumns(skeleton)}
            {students.map((st, i) => (
              <SavedRow
                key={st.student_detail_id}
                st={st}
                serial={i + 1}
                total={total}
                isLast={i === students.length - 1}
                skeleton={skeleton}
              />
            ))}
          </View>
        </ScrollView>
      );
    }

    // Typed marks are not thrown away by a pull to refresh.
    return (
      <ScrollView
        contentContainerStyle={look.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        scrollEnabled={!skeleton}
      >
        {renderIntro(v, skeleton)}
        <View style={[look.card, s.sheet]}>
          {renderColumns(skeleton)}
          {students.map((st, i) => renderEntryRow(st, i, skeleton))}
        </View>

        <View style={s.footer}>
          <Words skeleton={skeleton} style={s.footerHint}>
            {blank > 0
              ? `${plural(blank, 'student', 'students')} left blank will be marked absent`
              : 'Every student has marks'}
          </Words>
          {skeleton ? (
            <Skeleton width="100%" height={50} radius={25} />
          ) : (
            <SavingButton
              state={saveStateOf(saving, saved)}
              label="Save marks"
              busyLabel="Saving marks"
              doneLabel="Marks saved"
              onPress={save}
              style={[s.saveBtn, !saving && !saved && entered === 0 && s.saveOff]}
              textStyle={s.saveText}
            />
          )}
        </View>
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

  const canEdit = !editing && !!sheet && !loading && students.length > 0;

  return (
    <SitePage>
      <KeyboardAvoidingView style={look.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <AttendanceHeader
          title={edit ? 'Edit marks' : view && !editing ? 'View marks' : 'Marks'}
          onBack={() => navigation.goBack()}
          right={
            canEdit
              ? {
                  icon: 'create-outline',
                  label: 'Edit marks',
                  size: 18,
                  onPress: () => navigation.push('MarksSheet', { exam, cls, edit: true }),
                }
              : undefined
          }
        />
        <View style={look.fill}>{renderBody()}</View>
      </KeyboardAvoidingView>
    </SitePage>
  );
};

export default MarksSheetScreen;

const s = StyleSheet.create({
  // Class, subject and exam, and the figures
  intro: { padding: 16, gap: 14 },
  introTop: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  introTitle: {
    fontFamily: FONT_HEADING,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: SITE.ink,
  },
  progress: { gap: 8 },
  hint: { fontSize: 12.5, lineHeight: 17, color: SITE.muted },

  // The students, under their column headings
  sheet: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 4 },
  columns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: ROW_LINE,
  },
  column: { fontSize: 12, fontWeight: '600', color: SITE.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: ROW_LINE },
  roll: { width: 32 },
  rollText: { fontSize: 13, fontWeight: '600', color: SITE.teal700 },
  body: { flex: 1, gap: 2 },
  name: { fontSize: 14.5, lineHeight: 20, fontWeight: '600', color: SITE.ink },
  meta: { fontSize: 12.5, lineHeight: 17, color: SITE.muted },

  // Entry
  markCol: { width: 108, flexDirection: 'row', alignItems: 'center', gap: 6 },
  // Over the box: the column less the "/ 50" beside it
  markHead: { width: 108, paddingRight: 46, alignItems: 'center' },
  input: {
    width: 62,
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
  inputFilled: { borderColor: SITE.teal, backgroundColor: SITE.teal50, color: SITE.teal700 },
  outOfBox: { width: 40 },
  outOfInput: { fontSize: 13, color: SITE.muted },

  // Saved
  serial: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  serialText: { fontSize: 13, lineHeight: 17, fontWeight: '700', color: SITE.teal700 },
  result: { width: 96, alignItems: 'flex-end', gap: 4 },
  score: { fontFamily: FONT_HEADING, fontSize: 15.5, lineHeight: 20, fontWeight: '800', color: SITE.ink },
  outOf: { fontSize: 12.5, fontWeight: '600', color: SITE.muted },
  gradePill: { paddingHorizontal: 9, paddingVertical: 2, borderRadius: 999, backgroundColor: SITE.teal50 },
  grade: { fontSize: 11.5, lineHeight: 16, fontWeight: '600', color: SITE.teal700 },
  absentPill: { paddingHorizontal: 11, paddingVertical: 4, borderRadius: 999, backgroundColor: ROSE_FILL },
  absent: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: ROSE },
  notAdded: { fontSize: 12.5, color: SITE.muted },

  // Save, after the last student
  footer: { marginTop: 4, gap: 12 },
  footerHint: { fontSize: 13, lineHeight: 18, color: SITE.muted, textAlign: 'center' },
  saveBtn: { height: 50, borderRadius: 999, backgroundColor: SITE.teal },
  saveOff: { opacity: 0.45 },
  saveText: { fontSize: 15, fontWeight: '700', color: SITE.white },
});
