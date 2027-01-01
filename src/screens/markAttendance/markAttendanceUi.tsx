import React, { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { FONT_HEADING } from '../../utils/appFont';
import { SITE } from '../more/siteLook';
import constant from '../../utils/constant';
import { Skeleton } from '../../components/Skeleton';
import { EDIT_WINDOW_DAYS, STATUS_CONFIG, formatLong, type AttendanceStatus } from './markAttendanceData';

/**
 * Shared by Mark Attendance and Review Attendance, in the sign-in screens' look
 * (user's ask of 2026-12-28): a student as they are being marked, their photo,
 * the card of the class's figures, and the review — that card, then a card of
 * students under each status — with its skeleton.
 */

export interface MarkStudent {
  id: number; // student_detail_id
  admissionNo: string;
  name: string;
  photo: string | null;
  /** null until the teacher marks them. */
  status: AttendanceStatus | null;
}

// Resolve a (possibly relative) photo path into a full URL.
const FILE_ORIGIN = constant.API_BASE_URL.replace(/\/api\/v\d+\/?$/, '');
const resolveFileUrl = (url?: string | null): string | undefined => {
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  return `${FILE_ORIGIN}/${url.replace(/^\/+/, '')}`;
};

/** Every student has a status — the class can go on to be submitted. */
export const allMarked = (students: MarkStudent[]) =>
  students.length > 0 && students.every(st => st.status !== null);

/**
 * A holiday is the whole class's, never mixed with present or absent (user's
 * ask of 2026-12-31). What a student can be marked goes by the others: with one
 * of them present or absent, not holiday; with holidays only, nothing but
 * holiday. "Mark all" changes the class from one to the other.
 */
export const markRules = (students: MarkStudent[]) => {
  const holidays = students.filter(st => st.status === 'holiday').length;
  const attended = students.filter(st => st.status === 'present' || st.status === 'absent').length;
  return {
    /** Both are there: a day saved before this rule. */
    mixed: holidays > 0 && attended > 0,
    holidays,
    attended,
    canMark: (student: MarkStudent, status: AttendanceStatus) => {
      const own = student.status;
      const othersAttended = attended - (own === 'present' || own === 'absent' ? 1 : 0);
      if (status === 'holiday') return othersAttended === 0;
      return othersAttended > 0 || holidays - (own === 'holiday' ? 1 : 0) === 0;
    },
  };
};

// ── Student photo with first-letter fallback ──
// Decoded at the avatar's size (resizeMethod "resize"): students' photos are
// full camera shots (4000 px), and a class of them decoded whole ran out of
// image memory, so some rows lost theirs at random. One that still misses is
// asked for twice more before the initial stands in.
export const Avatar = ({ name, photo }: { name: string; photo: string | null }) => {
  const uri = resolveFileUrl(photo);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const retry = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setFailed(false);
    setTries(0);
  }, [uri]);
  useEffect(() => () => {
    if (retry.current) clearTimeout(retry.current);
  }, []);

  const onError = () => {
    if (tries < 2) retry.current = setTimeout(() => setTries(t => t + 1), 800 * (tries + 1));
    else setFailed(true);
  };

  if (uri && !failed) {
    return <Image key={tries} source={{ uri }} style={s.avatar} resizeMethod="resize" onError={onError} />;
  }
  return (
    <View style={[s.avatar, s.avatarFallback]}>
      <Text style={s.avatarInitial}>{(name || '?').charAt(0).toUpperCase()}</Text>
    </View>
  );
};

// ── A class's figures ────────────────────────────────────────────────────────
// Present first, then absent, then holiday; anyone not marked yet comes last.
export type GroupKey = AttendanceStatus | 'unmarked';
const GROUP_ORDER: GroupKey[] = ['present', 'absent', 'holiday', 'unmarked'];

const UNMARKED = { full: 'Not marked', color: SITE.muted, bg: '#f4f7f6' };
const groupLook = (key: GroupKey) => (key === 'unmarked' ? UNMARKED : STATUS_CONFIG[key]);

export const reviewGroups = (students: MarkStudent[]) =>
  GROUP_ORDER.map(key => ({
    key,
    list: students.filter(st => (st.status ?? 'unmarked') === key),
  })).filter(g => g.list.length > 0);

//   CLASS 5 - A
//   18 of 32 marked
//   ▬▬▬▬▬▬▬▬▬▬──────
//   [12 Present] [4 Absent] [2 Holiday] [14 Left]
// With onSelect, a figure is tapped to list its students (`selected` is the open one).
export const ClassCard = ({
  kicker,
  big,
  rest,
  students,
  selected,
  onSelect,
  children,
}: {
  kicker: string;
  big: string;
  rest: string;
  students: MarkStudent[];
  selected?: GroupKey | null;
  onSelect?: (key: GroupKey) => void;
  children?: React.ReactNode;
}) => {
  const count = (key: GroupKey) => students.filter(st => (st.status ?? 'unmarked') === key).length;
  const left = count('unmarked');
  const total = students.length;
  const tiles = GROUP_ORDER.filter(k => k !== 'unmarked' || left > 0);
  return (
    <View style={s.card}>
      {!!kicker && (
        <Text style={s.kicker} numberOfLines={1}>
          {kicker.toUpperCase()}
        </Text>
      )}
      <View style={s.bigRow}>
        <Text style={s.big}>{big}</Text>
        <Text style={s.rest} numberOfLines={1}>
          {rest}
        </Text>
      </View>
      {/* How the class stands: each status as long as its share */}
      <View style={s.bar}>
        {total > 0 &&
          GROUP_ORDER.filter(k => k !== 'unmarked' && count(k) > 0).map(k => (
            <View key={k} style={{ flex: count(k), backgroundColor: BAR[k as AttendanceStatus] }} />
          ))}
        {left > 0 && <View style={{ flex: left }} />}
      </View>
      <View style={s.tiles}>
        {tiles.map(k => {
          const look = groupLook(k);
          const label = k === 'unmarked' ? 'Left' : look.full;
          const inside = (
            <>
              <Text style={[s.tileValue, { color: look.color }]}>{count(k)}</Text>
              <Text style={s.tileLabel} numberOfLines={1}>
                {label}
              </Text>
            </>
          );
          if (!onSelect) {
            return (
              <View key={k} style={[s.tile, { backgroundColor: look.bg }]}>
                {inside}
              </View>
            );
          }
          const open = selected === k;
          const none = count(k) === 0;
          return (
            <TouchableOpacity
              key={k}
              activeOpacity={0.7}
              disabled={none}
              onPress={() => onSelect(k)}
              accessibilityRole="button"
              accessibilityLabel={`${label}: ${count(k)}`}
              accessibilityState={{ expanded: open, disabled: none }}
              style={[s.tile, s.tileTap, { backgroundColor: look.bg }, open && { borderColor: look.color }]}
            >
              {inside}
              <View style={none && s.unseen}>
                <VectorIcon iconSet="Ionicons" iconName={open ? 'chevron-up' : 'chevron-down'} size={13} color={look.color} />
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
      {children}
    </View>
  );
};

const BAR: Record<AttendanceStatus, string> = { present: SITE.teal, absent: '#f0506e', holiday: SITE.olive };

// ── A student's photo, name and admission number ────────────────────────────
export const StudentWho = ({ student }: { student: MarkStudent }) => (
  <>
    <Avatar name={student.name} photo={student.photo} />
    <View style={s.body}>
      <Text style={s.name} numberOfLines={1}>
        {student.name}
      </Text>
      <Text style={s.meta} numberOfLines={1}>
        {`Adm. No. ${student.admissionNo || '—'}`}
      </Text>
    </View>
  </>
);

// ── A status and its students ────────────────────────────────────────────────
export const GroupCard = ({ group, list }: { group: GroupKey; list: MarkStudent[] }) => (
  <View style={[s.card, s.groupCard]}>
    <View style={s.groupHead}>
      <Text style={s.groupTitle}>{groupLook(group).full}</Text>
      <View style={[s.pill, { backgroundColor: groupLook(group).bg }]}>
        <Text style={[s.pillText, { color: groupLook(group).color }]}>{list.length}</Text>
      </View>
    </View>
    {list.map((st, i) => (
      <View key={st.id} style={[s.row, i < list.length - 1 && s.rowDivider]}>
        <StudentWho student={st} />
      </View>
    ))}
  </View>
);

// ── A class already marked ───────────────────────────────────────────────────
// Its figures — a tap on one lists its students — then, as the Super Admin
// panel's empty screens are (x-empty-state): a small picture, a title, a line
// and the next step as a pill.
export const MarkedContent = ({
  date,
  classLabel,
  students,
  onEdit,
}: {
  date: string;
  classLabel: string;
  students: MarkStudent[];
  /** Not given for a day too old to be edited. */
  onEdit?: () => void;
}) => {
  const [open, setOpen] = useState<GroupKey | null>(null);
  const shown = reviewGroups(students).find(g => g.key === open);
  return (
    <View style={s.stack}>
      <ClassCard
        kicker={[classLabel, formatLong(date)].filter(Boolean).join(' · ')}
        big={String(students.length)}
        rest={students.length === 1 ? 'student' : 'students'}
        students={students}
        selected={open}
        onSelect={key => setOpen(prev => (prev === key ? null : key))}
      />
      {shown && <GroupCard group={shown.key} list={shown.list} />}

      <View style={[s.card, s.marked]}>
        <MarkedArt />
        <Text style={s.markedTitle}>Attendance already marked</Text>
        <Text style={s.markedText}>
          {onEdit
            ? 'Attendance for this day is saved. Tap Edit attendance to change any student.'
            : `Attendance for this day is saved. It can be edited only up to ${EDIT_WINDOW_DAYS} days back.`}
        </Text>
        {onEdit && (
          <TouchableOpacity style={s.editBtn} activeOpacity={0.85} onPress={onEdit} accessibilityRole="button">
            <VectorIcon iconSet="Ionicons" iconName="create-outline" size={17} color={SITE.white} />
            <Text style={s.editText}>Edit attendance</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

// The panels' empty-screen picture (EmptyStateArt), with a tick for its badge.
const MarkedArt = () => (
  <View style={s.art}>
    <View style={s.artDisc} />
    <View style={[s.artCard, s.artBack]} />
    <View style={[s.artCard, s.artFront]}>
      <View style={s.artFace}>
        <VectorIcon iconSet="Ionicons" iconName="person" size={13} color={SITE.teal} />
      </View>
      <View style={s.artLines}>
        <View style={s.artLine} />
        <View style={[s.artLine, s.artLineShort]} />
      </View>
    </View>
    <View style={s.artBadge}>
      <VectorIcon iconSet="Ionicons" iconName="checkmark" size={16} color={SITE.white} />
    </View>
  </View>
);

// ── The review ───────────────────────────────────────────────────────────────
export const ReviewContent = ({
  date,
  classLabel,
  students,
}: {
  date: string;
  classLabel: string;
  students: MarkStudent[];
}) => (
  <View style={s.stack}>
    <ClassCard
      kicker={[classLabel, formatLong(date)].filter(Boolean).join(' · ')}
      big={String(students.length)}
      rest={students.length === 1 ? 'student' : 'students'}
      students={students}
    />

    {reviewGroups(students).map(g => (
      <GroupCard key={g.key} group={g.key} list={g.list} />
    ))}
  </View>
);

// ── Loading ──────────────────────────────────────────────────────────────────
export const StudentSkeleton = () => (
  <>
    <Skeleton width={40} height={40} radius={20} />
    <View style={s.skBody}>
      <Skeleton width="60%" height={14} />
      <Skeleton width="42%" height={11} />
    </View>
  </>
);

export const ClassCardSkeleton = ({ children }: { children?: React.ReactNode }) => (
  <View style={s.card}>
    <Skeleton width={110} height={11} />
    <Skeleton width={150} height={28} style={s.skBig} />
    <Skeleton width="100%" height={8} radius={4} />
    <View style={s.tiles}>
      {[0, 1, 2].map(i => (
        <View key={i} style={[s.tile, s.skTile]}>
          <Skeleton width={26} height={19} />
          <Skeleton width={46} height={11} />
        </View>
      ))}
    </View>
    {children}
  </View>
);

// The review as it will be — `groups` is how many students each status holds.
export const ReviewSkeleton = ({ groups }: { groups: number[] }) => {
  const shown = groups.length > 0 ? groups : [6];
  return (
    <View style={s.stack}>
      <ClassCardSkeleton />
      {shown.map((count, gi) => {
        const n = Math.min(count, 15);
        return (
          <View key={gi} style={[s.card, s.groupCard]}>
            <View style={s.groupHead}>
              <Skeleton width={74} height={15} />
              <Skeleton width={30} height={20} radius={10} />
            </View>
            {Array.from({ length: n }, (_, i) => (
              <View key={i} style={[s.row, i < n - 1 && s.rowDivider]}>
                <StudentSkeleton />
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
};

const s = StyleSheet.create({
  avatar: { width: 40, height: 40, borderRadius: 20 },
  avatarFallback: { backgroundColor: SITE.teal50, alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontFamily: FONT_HEADING, fontSize: 15, fontWeight: '700', color: SITE.teal700 },

  stack: { gap: 14 },
  card: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },

  // The class's figures
  kicker: { fontSize: 11, fontWeight: '600', letterSpacing: 0.8, color: SITE.muted },
  bigRow: { flexDirection: 'row', alignItems: 'baseline', gap: 7, marginTop: 2, marginBottom: 10 },
  big: { fontFamily: FONT_HEADING, fontSize: 32, lineHeight: 40, fontWeight: '800', letterSpacing: -1, color: SITE.teal },
  rest: { flexShrink: 1, fontSize: 14, fontWeight: '600', color: SITE.ink },
  bar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: SITE.teal100 },
  tiles: { flexDirection: 'row', gap: 8, marginTop: 14 },
  tile: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 10, borderRadius: 14 },
  tileTap: { borderWidth: 1.5, borderColor: 'transparent' },
  unseen: { opacity: 0 },
  tileValue: { fontFamily: FONT_HEADING, fontSize: 19, lineHeight: 24, fontWeight: '800', letterSpacing: -0.4 },
  tileLabel: { fontSize: 11.5, color: SITE.muted },

  // A status and its students
  groupCard: { paddingBottom: 4 },
  groupHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 2 },
  groupTitle: { fontFamily: FONT_HEADING, fontSize: 16, fontWeight: '700', letterSpacing: -0.3, color: SITE.ink },
  pill: { minWidth: 30, alignItems: 'center', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  pillText: { fontSize: 12, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 11 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: '#edf2f0' },
  body: { flex: 1, gap: 2 },
  name: { fontSize: 14.5, fontWeight: '600', color: SITE.ink },
  meta: { fontSize: 12, color: SITE.muted },

  // Already marked
  marked: { alignItems: 'center', paddingTop: 22, paddingBottom: 28, paddingHorizontal: 16 },
  markedTitle: { fontFamily: FONT_HEADING, fontSize: 17, fontWeight: '700', letterSpacing: -0.2, color: SITE.ink, textAlign: 'center' },
  markedText: { marginTop: 6, fontSize: 13.5, lineHeight: 21, color: SITE.muted, textAlign: 'center' },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 46,
    marginTop: 20,
    paddingHorizontal: 24,
    borderRadius: 999,
    backgroundColor: SITE.teal,
  },
  editText: { fontSize: 14.5, fontWeight: '600', color: SITE.white },
  art: { width: 168, height: 120, marginBottom: 18 },
  artDisc: {
    position: 'absolute',
    left: 32,
    top: 10,
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 1,
    borderColor: SITE.teal100,
    backgroundColor: SITE.teal50,
  },
  artCard: { position: 'absolute', borderRadius: 11, borderWidth: 1.5, backgroundColor: SITE.white },
  artBack: { left: 38, top: 30, width: 80, height: 48, borderColor: SITE.teal100, transform: [{ rotate: '-7deg' }] },
  artFront: {
    left: 50,
    top: 44,
    width: 84,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 8,
    borderColor: '#b1e6db',
  },
  artFace: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: SITE.teal100 },
  artLines: { flex: 1, gap: 5 },
  artLine: { height: 6, borderRadius: 3, backgroundColor: '#b1e6db' },
  artLineShort: { width: '65%', height: 5, backgroundColor: SITE.teal100 },
  artBadge: {
    position: 'absolute',
    left: 120,
    top: 32,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal,
  },

  // Loading
  skBig: { marginTop: 9, marginBottom: 13 },
  skTile: { backgroundColor: '#f4f7f6' },
  skBody: { flex: 1, gap: 8 },
});
