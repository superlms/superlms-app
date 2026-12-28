import React, { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { FONT_HEADING } from '../../utils/appFont';
import { SITE } from '../more/siteLook';
import constant from '../../utils/constant';
import { Skeleton } from '../../components/Skeleton';
import { STATUS_CONFIG, formatLong, type AttendanceStatus } from './markAttendanceData';

/**
 * Shared by Mark Attendance and Review Attendance, in the sign-in screens' look
 * (user's ask of 2026-12-28): a student as they are being marked, their photo,
 * the card of the class's figures, and the review — that card, then a card of
 * students under each status — with its skeleton.
 */

export interface MarkStudent {
  id: number; // student_detail_id
  rollNo: string;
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
type GroupKey = AttendanceStatus | 'unmarked';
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
export const ClassCard = ({
  kicker,
  big,
  rest,
  students,
  children,
}: {
  kicker: string;
  big: string;
  rest: string;
  students: MarkStudent[];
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
        {tiles.map(k => (
          <View key={k} style={[s.tile, { backgroundColor: groupLook(k).bg }]}>
            <Text style={[s.tileValue, { color: groupLook(k).color }]}>{count(k)}</Text>
            <Text style={s.tileLabel} numberOfLines={1}>
              {k === 'unmarked' ? 'Left' : groupLook(k).full}
            </Text>
          </View>
        ))}
      </View>
      {children}
    </View>
  );
};

const BAR: Record<AttendanceStatus, string> = { present: SITE.teal, absent: '#f0506e', holiday: SITE.olive };

// ── A student's photo, name, and roll and admission numbers ──────────────────
export const StudentWho = ({ student }: { student: MarkStudent }) => (
  <>
    <Avatar name={student.name} photo={student.photo} />
    <View style={s.body}>
      <Text style={s.name} numberOfLines={1}>
        {student.name}
      </Text>
      <Text style={s.meta} numberOfLines={1}>
        {`Roll ${student.rollNo || '—'} · ${student.admissionNo || '—'}`}
      </Text>
    </View>
  </>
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
      <View key={g.key} style={[s.card, s.groupCard]}>
        <View style={s.groupHead}>
          <Text style={s.groupTitle}>{groupLook(g.key).full}</Text>
          <View style={[s.pill, { backgroundColor: groupLook(g.key).bg }]}>
            <Text style={[s.pillText, { color: groupLook(g.key).color }]}>{g.list.length}</Text>
          </View>
        </View>
        {g.list.map((st, i) => (
          <View key={st.id} style={[s.row, i < g.list.length - 1 && s.rowDivider]}>
            <StudentWho student={st} />
          </View>
        ))}
      </View>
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

  // Loading
  skBig: { marginTop: 9, marginBottom: 13 },
  skTile: { backgroundColor: '#f4f7f6' },
  skBody: { flex: 1, gap: 8 },
});
