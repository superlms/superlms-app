import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AttendanceStatus,
  EDIT_WINDOW_DAYS,
  STATUS_CONFIG,
  canEdit,
  formatLong,
  isSundayIso,
  lastSave,
  sessionStartIso,
  toIso,
} from './markAttendanceData';
import {
  attendanceErrorMessage,
  getStudentsForAttendance,
  type AttendanceClass,
  type AttendanceStudent,
} from '../../api/attendanceApi';
import { BarSpace } from '../../components/FloatingBar';
import { FONT_HEADING } from '../../utils/appFont';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useFocusLoad, useRefresh } from '../../hooks/useRefresh';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { DocNoData } from '../more/docUi';
import { SITE, SitePage } from '../more/siteLook';
import AttendanceDateSheet from './AttendanceDateSheet';
import {
  ClassCard,
  ClassCardSkeleton,
  MarkedContent,
  StudentSkeleton,
  StudentWho,
  allMarked,
  markRules,
  type MarkStudent,
} from './markAttendanceUi';

/**
 * Mark Attendance, in the sign-in screens' look (user's ask of 2026-12-28): the
 * white page with its soft teal and olive glow, the date in a pill at the top,
 * then the class — its figures as they are marked, over a card of students.
 * Each student is marked P / A / H (or all at once), and Continue — once every
 * student is marked — leads on to the review, where it is submitted. A class
 * already marked for that day shows its figures — a tap on one lists its
 * students — and says so below, with Edit attendance (user's ask of 2026-12-31).
 */

const STATUS_ORDER: AttendanceStatus[] = ['present', 'absent', 'holiday'];

// The server's per-student attendance as P / A / H — null while not marked.
const mapStatus = (a: AttendanceStudent['attendance']): AttendanceStatus | null => {
  switch (a?.status) {
    case 'absent':
      return 'absent';
    case 'holiday':
      return 'holiday';
    case 'present':
    case 'late':
    case 'half_day':
      return 'present';
    default:
      return null; // not_marked
  }
};

// The section's last letter, to tell sections apart in one list: "A" of
// "Section A", "B" of "5B".
const sectionLetter = (section?: string | null) => {
  const t = String(section ?? '').trim();
  return t ? t.slice(-1).toUpperCase() : '';
};

// The students who can be marked: not those still to pay the platform fee in the app.
const markable = (c: AttendanceClass | null) =>
  (c?.students ?? []).filter(st => !st.fee_locked).map(toMarkStudent);

const toMarkStudent = (st: AttendanceStudent): MarkStudent => ({
  id: st.student_id,
  admissionNo: String(st.admission_no ?? ''),
  // Aarav Sharma (A)
  name: sectionLetter(st.section_name) ? `${st.full_name} (${sectionLetter(st.section_name)})` : st.full_name,
  photo: st.photo ?? null,
  status: mapStatus(st.attendance),
});

// ── One student ──────────────────────────────────────────────────────────────
//   (photo)  Aarav Sharma                          (P) (A) (H)
//            Adm. No. 2024/0012
// The rows make one card between them: the first and last round its corners.
const StudentRow = ({
  student,
  first,
  last,
  canMark,
  onChange,
}: {
  student: MarkStudent;
  first: boolean;
  last: boolean;
  canMark: (student: MarkStudent, status: AttendanceStatus) => boolean;
  onChange: (status: AttendanceStatus) => void;
}) => (
  <View style={[s.rowCard, first && s.rowFirst, last && s.rowLast]}>
    <View style={[s.row, !last && s.rowDivider]}>
      <StudentWho student={student} />
      <View style={s.toggles}>
        {STATUS_ORDER.map(st => {
          const active = student.status === st;
          const cfg = STATUS_CONFIG[st];
          const off = !active && !canMark(student, st);
          return (
            <TouchableOpacity
              key={st}
              activeOpacity={0.7}
              hitSlop={{ top: 6, bottom: 6 }}
              disabled={off}
              onPress={() => onChange(st)}
              accessibilityRole="button"
              accessibilityLabel={`${student.name}: ${cfg.full}`}
              accessibilityState={{ selected: active, disabled: off }}
              // The chosen one in a light tint of its colour.
              style={[s.toggle, active && { backgroundColor: cfg.bg, borderColor: cfg.color }, off && s.toggleOff]}
            >
              <Text style={[s.toggleText, active && { color: cfg.color }]}>{cfg.short}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  </View>
);

// ── Loading ──────────────────────────────────────────────────────────────────
const PillsSkeleton = ({ count }: { count: number }) => (
  <View style={s.skPills}>
    {Array.from({ length: Math.min(count, 4) }, (_, i) => (
      <Skeleton key={i} width={84} height={36} radius={18} />
    ))}
  </View>
);

// Marking as it will be: the class pills when there are several, the class's
// figures with "Mark all as", and a row per student in the class (seven before
// the first load).
const MarkSkeleton = ({ pills, rows }: { pills: number; rows: number }) => {
  const n = rows > 0 ? Math.min(rows, 15) : 7;
  return (
    <View style={s.list}>
      {pills > 1 && <PillsSkeleton count={pills} />}
      <ClassCardSkeleton>
        <View style={s.markAll}>
          <Skeleton width={56} height={13} />
          {[0, 1, 2].map(i => (
            <View key={i} style={s.fill}>
              <Skeleton width="100%" height={34} radius={17} />
            </View>
          ))}
        </View>
      </ClassCardSkeleton>
      <View style={s.skList}>
        {Array.from({ length: n }, (_, i) => (
          <View key={i} style={[s.rowCard, i === 0 && s.rowFirst, i === n - 1 && s.rowLast]}>
            <View style={[s.row, i < n - 1 && s.rowDivider]}>
              <StudentSkeleton />
              <Skeleton width={114} height={34} radius={17} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

const MarkAttendanceScreen = ({ navigation }: any) => {
  // Any day of the session, from 1 April up to today; it opens on today.
  const [today, setToday] = useState(() => toIso(new Date()));
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [dateSheet, setDateSheet] = useState(false);
  const sunday = isSundayIso(selectedDate);
  // Older than the days a teacher may mark or edit: only looked at.
  const tooOld = !canEdit(selectedDate);
  // Bumped each time the screen is opened afresh, so its list starts at the top.
  const [visit, setVisit] = useState(0);

  const [classes, setClasses] = useState<AttendanceClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number | null>(null);
  const [students, setStudents] = useState<MarkStudent[]>([]);
  // Changing a class already marked for the day; one not marked yet is simply
  // being marked.
  const [editing, setEditing] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const selectedClass = useMemo(
    () => classes.find(c => c.assignment_id === selectedClassId) ?? null,
    [classes, selectedClassId],
  );
  const classLabel = selectedClass?.class_info.class_display ?? '';

  // Already marked when any student has a saved status for the day.
  const alreadyMarked = useMemo(
    () => !!selectedClass?.students.some(st => mapStatus(st.attendance) !== null),
    [selectedClass],
  );
  const showMarked = alreadyMarked && !editing;
  // Students who have not paid the platform fee in the app: not marked till they pay.
  const feeLocked = useMemo(
    () => (selectedClass?.students ?? []).filter(st => st.fee_locked),
    [selectedClass],
  );
  // Holiday or present / absent, not both in one class.
  const rules = useMemo(() => markRules(students), [students]);
  const canContinue = allMarked(students) && !rules.mixed;
  const left = students.filter(st => st.status === null).length;

  // ── Load the teacher's classes + students for the chosen date ──
  // Only the latest request lands: with the date changed quickly, a slower
  // answer for the day before would put that day's marks under the new date.
  const requestRef = useRef(0);
  const loadClasses = useCallback(async (date: string, quiet = false) => {
    const id = ++requestRef.current;
    if (!quiet) setLoading(true);
    setError(null);
    try {
      const res = await getStudentsForAttendance(date);
      if (id !== requestRef.current) return;
      const list = res?.classes ?? [];
      setClasses(list);
      setSelectedClassId(prev => {
        const stillThere = list.some(c => c.assignment_id === prev);
        return stillThere ? prev : list[0]?.assignment_id ?? null;
      });
    } catch (e: any) {
      console.log('[getStudentsForAttendance] Error:', e?.response?.status, e?.message);
      if (id !== requestRef.current) return;
      setError(attendanceErrorMessage(e));
      setClasses([]);
      setSelectedClassId(null);
    } finally {
      if (id === requestRef.current) setLoading(false);
    }
  }, []);

  // A Sunday is already a holiday: there is nothing to load or mark.
  useEffect(() => {
    if (sunday) {
      requestRef.current++; // nor does one still on its way
      setLoading(false);
      setError(null);
      return;
    }
    loadClasses(selectedDate);
  }, [selectedDate, sunday, loadClasses]);

  // Opened again from the bottom tabs or the drawer: start over on today, as a
  // fresh screen — not the day, class or unsaved marks left behind.
  const startFresh = () => {
    const now = toIso(new Date());
    setToday(now);
    setDateSheet(false);
    setEditing(false);
    setSelectedClassId(null); // the load picks the first class again
    setVisit(v => v + 1);
    if (now !== selectedDate) {
      setSelectedDate(now); // the date effect above loads it
    } else if (!isSundayIso(now)) {
      loadClasses(now);
    }
  };

  // Back from the review, the marks are kept; coming back from anywhere else
  // starts afresh — as after a save, which leads to the dashboard. The first
  // focus is the mount, already loading above.
  const focusedOnce = useRef(false);
  const inReview = useRef(false);
  const savesSeen = useRef(0); // lastSave when the review was opened
  useFocusLoad(() => {
    if (!focusedOnce.current) {
      focusedOnce.current = true;
      return;
    }
    if (inReview.current) {
      inReview.current = false;
      if (lastSave.at === savesSeen.current) return; // nothing saved there
    }
    startFresh();
  });

  // The chosen class's students, freshly copied whenever the class or the
  // day's data changes — which also ends any editing.
  useEffect(() => {
    setStudents(markable(selectedClass));
    setEditing(false);
  }, [selectedClass]);

  const { refreshing, onRefresh } = useRefresh(() => loadClasses(selectedDate, true));

  // ── Actions ──
  const setStatus = (id: number, status: AttendanceStatus) =>
    setStudents(prev => prev.map(st => (st.id === id ? { ...st, status } : st)));

  // Sets the list only — a holiday for everyone is saved on the review, like
  // any other marking.
  const markAll = (status: AttendanceStatus) =>
    setStudents(prev => prev.map(st => ({ ...st, status })));

  // Leave editing without saving: back to the "already marked" page.
  const cancelEdit = () => {
    setStudents(markable(selectedClass));
    setEditing(false);
  };

  const openReview = () => {
    inReview.current = true;
    savesSeen.current = lastSave.at;
    navigation.navigate('MarkAttendanceReview', {
      date: selectedDate,
      classLabel,
      students,
    });
  };

  // ── Class pills, when there is more than one class ──
  const renderClassPills = () =>
    classes.length > 1 ? (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        // A horizontal ScrollView grows to fill a column by default.
        style={s.classBar}
        contentContainerStyle={s.classStrip}
      >
        {classes.map(c => {
          const active = c.assignment_id === selectedClassId;
          return (
            <TouchableOpacity
              key={c.assignment_id}
              activeOpacity={0.7}
              onPress={() => setSelectedClassId(c.assignment_id)}
              style={[s.classPill, active && s.classPillActive]}
            >
              <Text style={[s.classPillText, active && s.classPillTextActive]}>
                {c.class_info.class_display}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    ) : null;

  // ── Marking: the pills and "Mark all as" above the students ──
  const renderListHead = () => (
    <View style={s.head}>
      {renderClassPills()}
      {students.length > 0 && (
        <ClassCard
          kicker={classLabel}
          big={String(students.length - left)}
          rest={`of ${students.length} marked`}
          students={students}
        >
          <View style={s.markAll}>
            <Text style={s.markAllLabel}>Mark all</Text>
            {STATUS_ORDER.map(st => (
              <TouchableOpacity
                key={st}
                activeOpacity={0.6}
                hitSlop={4}
                onPress={() => markAll(st)}
                accessibilityRole="button"
                accessibilityLabel={`Mark all as ${STATUS_CONFIG[st].full}`}
                style={s.markAllBtn}
              >
                <Text style={s.markAllText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                  {STATUS_CONFIG[st].full}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {(rules.holidays > 0 || rules.attended > 0) && (
            <Text style={s.rule}>
              {rules.mixed
                ? 'Holiday is for the whole class: mark the students on holiday present or absent, or mark all as Holiday.'
                : rules.holidays > 0
                ? 'Holiday is for the whole class. To take attendance, mark all as Present or Absent first.'
                : 'Holiday is for the whole class: use Mark all.'}
            </Text>
          )}
        </ClassCard>
      )}
      {feeLocked.length > 0 && (
        <View style={s.locked}>
          <VectorIcon iconSet="Ionicons" iconName="lock-closed" size={15} color={STATUS_CONFIG.absent.color} />
          <Text style={s.lockedText}>
            {feeLocked.length === 1 ? '1 student is' : `${feeLocked.length} students are`} not listed — platform fee not
            paid in the app yet: {feeLocked.slice(0, 3).map(st => st.full_name).join(', ')}
            {feeLocked.length > 3 ? ` and ${feeLocked.length - 3} more` : ''}.
          </Text>
        </View>
      )}
    </View>
  );

  // Continue after the last student, reached by scrolling down, and only once
  // every student is marked.
  const renderListFoot = () =>
    students.length > 0 ? (
      <View style={s.footer}>
        {!canContinue && (
          <Text style={s.footerHint}>
            {left > 0
              ? `Mark ${left} more ${left === 1 ? 'student' : 'students'} to continue`
              : 'A class cannot be part holiday, part present or absent'}
          </Text>
        )}
        <TouchableOpacity
          style={[s.continueBtn, !canContinue && s.continueOff]}
          activeOpacity={0.85}
          disabled={!canContinue}
          onPress={openReview}
        >
          <Text style={s.continueText}>Continue</Text>
        </TouchableOpacity>
      </View>
    ) : null;

  const renderBody = () => {
    if (sunday) {
      return (
        <ScrollView contentContainerStyle={s.fillGrow}>
          <DocNoData
            icon="sunny-outline"
            title="Sunday is a holiday"
            subtitle={`${formatLong(selectedDate)} is a Sunday, already marked as a holiday. Choose another date to mark attendance.`}
          />
          <BarSpace />
        </ScrollView>
      );
    }

    // The first load and a pull to refresh show the marking list's skeleton,
    // with as many rows as the class has.
    if (loading || refreshing) {
      return <MarkSkeleton pills={classes.length} rows={students.length} />;
    }

    if (error) {
      return (
        <View style={s.centeredBox}>
          <VectorIcon iconSet="Ionicons" iconName="cloud-offline-outline" size={32} color={SITE.hint} />
          <Text style={s.errorText}>{error}</Text>
          <TouchableOpacity onPress={() => loadClasses(selectedDate)} hitSlop={10}>
            <Text style={s.linkText}>Try again</Text>
          </TouchableOpacity>
        </View>
      );
    }
    if (classes.length === 0) {
      return (
        <ScrollView
          contentContainerStyle={s.fillGrow}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <DocNoData
            icon="people-outline"
            title="No class assigned"
            subtitle="No classes are assigned to you for attendance. Please contact the administrator."
          />
          <BarSpace />
        </ScrollView>
      );
    }

    if (showMarked) {
      return (
        <ScrollView
          contentContainerStyle={s.list}
          showsVerticalScrollIndicator={false}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {classes.length > 1 && <View style={s.pillsGap}>{renderClassPills()}</View>}
          <MarkedContent
            key={`${selectedDate}:${selectedClassId}`}
            date={selectedDate}
            classLabel={classLabel}
            students={students}
            onEdit={tooOld ? undefined : () => setEditing(true)}
          />
          <BarSpace />
        </ScrollView>
      );
    }

    if (tooOld && students.length > 0) {
      return (
        <ScrollView
          contentContainerStyle={s.list}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {renderClassPills()}
          <DocNoData
            icon="lock-closed-outline"
            title="Attendance was not marked"
            subtitle={`Attendance can be marked only up to ${EDIT_WINDOW_DAYS} days back. Choose a later date.`}
          />
          <BarSpace />
        </ScrollView>
      );
    }

    return (
      <FlatList
        data={students}
        keyExtractor={i => String(i.id)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.list}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={renderListHead()}
        renderItem={({ item, index }) => (
          <StudentRow
            student={item}
            first={index === 0}
            last={index === students.length - 1}
            canMark={rules.canMark}
            onChange={st => setStatus(item.id, st)}
          />
        )}
        ListEmptyComponent={
          <View style={[s.rowCard, s.rowFirst, s.rowLast]}>
            <Text style={s.empty}>No students in this class.</Text>
          </View>
        }
        ListFooterComponent={
          <>
            {renderListFoot()}
            <BarSpace />
          </>
        }
      />
    );
  };

  // While editing a day already marked, a cross to leave without saving.
  const settled = !sunday && !loading && !refreshing && !error && students.length > 0;
  const headerAction =
    settled && alreadyMarked && editing
      ? { icon: 'close', label: 'Leave without saving', onPress: cancelEdit }
      : undefined;

  return (
    <SitePage>
      <AttendanceHeader
        title={alreadyMarked && editing ? 'Edit Attendance' : 'Mark Attendance'}
        onBack={() => navigation.goBack()}
        right={headerAction}
      />

      {/* The day being marked — tap to pick another from the calendar */}
      <TouchableOpacity
        style={s.dateBar}
        activeOpacity={0.7}
        onPress={() => setDateSheet(true)}
        accessibilityRole="button"
        accessibilityLabel={`${formatLong(selectedDate)}, choose another date`}
      >
        <View style={s.dateIcon}>
          <VectorIcon iconSet="Ionicons" iconName="calendar-outline" size={17} color={SITE.teal700} />
        </View>
        <Text style={s.dateText} numberOfLines={1}>
          {formatLong(selectedDate)}
        </Text>
        {selectedDate === today && (
          <View style={s.today}>
            <Text style={s.todayText}>Today</Text>
          </View>
        )}
        <VectorIcon iconSet="Ionicons" iconName="chevron-down" size={15} color={SITE.muted} />
      </TouchableOpacity>

      <View key={visit} style={s.fill}>
        {renderBody()}
      </View>

      <AttendanceDateSheet
        visible={dateSheet}
        selected={selectedDate}
        minDate={sessionStartIso()}
        maxDate={today}
        onClose={() => setDateSheet(false)}
        onSelect={setSelectedDate}
      />
    </SitePage>
  );
};

export default MarkAttendanceScreen;

const s = StyleSheet.create({
  fill: { flex: 1 },
  fillGrow: { flexGrow: 1 },

  // The date, in a pill as the sign-in fields are
  dateBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    marginHorizontal: 16,
    marginVertical: 14,
    paddingLeft: 6,
    paddingRight: 16,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: SITE.line,
    backgroundColor: SITE.white,
  },
  dateIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  dateText: { flex: 1, fontFamily: FONT_HEADING, fontSize: 15, fontWeight: '700', letterSpacing: -0.2, color: SITE.ink },
  today: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: SITE.teal100 },
  todayText: { fontSize: 11.5, fontWeight: '600', color: SITE.teal700 },

  // List
  list: { paddingHorizontal: 16, paddingBottom: 24 },
  head: { gap: 14, marginBottom: 14 },
  pillsGap: { marginBottom: 14 },
  classBar: { flexGrow: 0, marginHorizontal: -16 },
  classStrip: { paddingHorizontal: 16, gap: 8 },
  classPill: {
    height: 36,
    justifyContent: 'center',
    paddingHorizontal: 15,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: SITE.line,
    backgroundColor: SITE.white,
  },
  classPillActive: { backgroundColor: SITE.teal, borderColor: SITE.teal },
  classPillText: { fontSize: 13, fontWeight: '600', color: SITE.muted },
  classPillTextActive: { color: SITE.white },

  // "Mark all", at the foot of the class's card
  markAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#edf2f0',
  },
  markAllLabel: { fontSize: 13, fontWeight: '600', color: SITE.ink, marginRight: 2 },
  markAllBtn: {
    flex: 1,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: SITE.line,
    backgroundColor: SITE.white,
  },
  rule: { marginTop: 12, fontSize: 12, lineHeight: 17, color: SITE.muted },
  markAllText: { fontSize: 13, fontWeight: '600', color: SITE.teal700 },

  // Students left out till they pay the platform fee in the app
  locked: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    padding: 13,
    borderRadius: 16,
    backgroundColor: '#fdeef1',
  },
  lockedText: { flex: 1, fontSize: 12.5, lineHeight: 18, color: STATUS_CONFIG.absent.color },

  // Row
  rowCard: {
    paddingHorizontal: 14,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
  },
  rowFirst: { borderTopWidth: 1, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 3 },
  rowLast: { borderBottomWidth: 1, borderBottomLeftRadius: 20, borderBottomRightRadius: 20, paddingBottom: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 11 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: '#edf2f0' },
  toggles: { flexDirection: 'row', gap: 6 },
  toggle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: SITE.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleOff: { opacity: 0.35 },
  toggleText: { fontSize: 13, fontWeight: '700', color: SITE.hint },

  empty: { textAlign: 'center', fontSize: 14, color: SITE.muted, paddingVertical: 30 },

  // Continue, after the last student
  footer: { marginTop: 20, gap: 10 },
  footerHint: { fontSize: 13, color: SITE.muted, textAlign: 'center' },
  continueBtn: { height: 50, borderRadius: 999, backgroundColor: SITE.teal, alignItems: 'center', justifyContent: 'center' },
  continueOff: { opacity: 0.45 },
  continueText: { fontSize: 15, fontWeight: '600', color: SITE.white },

  // Loading
  skPills: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  skList: { marginTop: 14 },

  // Error
  centeredBox: { alignItems: 'center', paddingTop: 72, paddingHorizontal: 24, gap: 10 },
  errorText: { fontSize: 14, color: SITE.muted, textAlign: 'center', lineHeight: 20 },
  linkText: { fontSize: 14, fontWeight: '600', color: SITE.teal700 },
});
