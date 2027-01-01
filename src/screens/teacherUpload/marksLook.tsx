import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import type { Moment } from 'moment';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import AppRefreshControl from '../../components/AppRefreshControl';
import { FONT_HEADING } from '../../utils/appFont';
import { AnalyticsTabs } from '../analytics/analyticsLook';
import type { Exam, ExamStatus } from '../exam/examData';
import {
  SEARCH_FROM,
  STATUS_ORDER,
  Words,
  dayOf,
  examMeta,
  examWhen,
  humanize,
  shortRange,
  yearKey,
} from '../exam/examUi';
import { QUIET_FILL, ROSE, ROSE_FILL } from '../fees/feesLook';
import { DocNoData } from '../more/docUi';
import { SITE } from '../more/siteLook';
import { SubjectsError, subjectStyles as look } from '../subjects/SubjectsScreen';

/**
 * What a teacher's Marks is built from, in the website's look as their Subjects
 * and Books are: the exams as cards, and the figures and bars its pages share.
 */

/** A day on a tile: teal, solid while it is on, grey once it is over. */
export const DateTile = ({
  day,
  live,
  quiet,
  icon = 'school-outline',
  skeleton,
}: {
  day: Moment | null;
  live?: boolean;
  quiet?: boolean;
  /** In place of a day that isn't set. */
  icon?: string;
  skeleton?: boolean;
}) =>
  skeleton ? (
    <Skeleton width={52} height={56} radius={16} />
  ) : (
    <View style={[s.date, live && s.dateLive, quiet && s.dateDone]}>
      {day ? (
        <>
          <Text style={[s.month, live && s.pillTextLive, quiet && s.quiet]}>{day.format('MMM').toUpperCase()}</Text>
          <Text style={[s.day, live && s.pillTextLive, quiet && s.quiet]}>{day.format('D')}</Text>
        </>
      ) : (
        <VectorIcon iconSet="Ionicons" iconName={icon} size={22} color={quiet ? SITE.muted : SITE.teal700} />
      )}
    </View>
  );

/** Where an exam or a paper stands, in a word or two. */
export const ExamPill = ({
  live,
  quiet,
  skeleton,
  children,
}: {
  live?: boolean;
  quiet?: boolean;
  skeleton?: boolean;
  children: string;
}) =>
  skeleton ? (
    <Skeleton width={66} height={22} radius={11} />
  ) : (
    <View style={[s.pill, live && s.pillLive, quiet && s.pillDone]}>
      <Text style={[s.pillText, live && s.pillTextLive, quiet && s.quiet]}>{children}</Text>
    </View>
  );

// ── One exam ─────────────────────────────────────────────────────────────────
//  [ FEB ]  Mid Term                              Ongoing
//  [ 10  ]  Term 1 · Unit Test · 80 marks
//           10 – 20 Feb 2026 · Ends in 4 days           >
const ExamCard = ({
  exam,
  showYear,
  onPress,
  skeleton,
  plain,
}: {
  exam: Exam;
  showYear: boolean;
  plain?: boolean;
  onPress: () => void;
  skeleton: boolean;
}) => {
  const from = dayOf(exam.startIso);
  const live = exam.status === 'Ongoing';
  const done = exam.status === 'Completed';
  const meta = examMeta(exam, showYear);
  const when = examWhen(exam);

  return (
    <TouchableOpacity
      style={plain ? [s.exam, s.examPlain] : [look.card, s.exam]}
      activeOpacity={0.75}
      onPress={onPress}
      disabled={skeleton}
      accessibilityRole="button"
      accessibilityLabel={`${exam.name}, ${exam.status}`}
    >
      <DateTile day={from} quiet={done} skeleton={skeleton} />
      <View style={s.examBody}>
        <View style={s.examTop}>
          <View style={look.fill}>
            <Words skeleton={skeleton} style={look.name} numberOfLines={2}>
              {exam.name}
            </Words>
          </View>
          <ExamPill live={live} quiet={done} skeleton={skeleton}>
            {exam.status}
          </ExamPill>
        </View>
        {!!meta && (
          <Words skeleton={skeleton} style={look.meta} numberOfLines={1}>
            {meta}
          </Words>
        )}
        <View style={s.examFoot}>
          <View style={look.fill}>
            <Words skeleton={skeleton} style={s.when} numberOfLines={2}>
              {[shortRange(exam), when].filter(Boolean).join(' · ')}
            </Words>
          </View>
          {!skeleton && <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={16} color={SITE.hint} />}
        </View>
      </View>
    </TouchableOpacity>
  );
};

// ── The exams ────────────────────────────────────────────────────────────────
type Tab = ExamStatus | 'All';

// The earliest first, whatever its status; an exam without a date goes last.
const byStartDate = (list: Exam[]): Exam[] =>
  [...list].sort((a, b) => {
    const ka = a.startIso?.slice(0, 10) || '9999';
    const kb = b.startIso?.slice(0, 10) || '9999';
    return ka === kb ? 0 : ka < kb ? -1 : 1;
  });

/**
 * The exams as cards, for what useExamList gives: by start date, the earliest first (or in
 * the page's own `order`), a row of statuses when there is more than one, and a search once the list is long.
 */
export const MarksExamList = ({
  exams,
  loading,
  error,
  onRefresh,
  onRetry,
  drawn,
  onPressExam,
  plain,
  order = byStartDate,
  emptySubtitle = 'Exams set for the classes and subjects you teach will appear here.',
}: {
  exams: Exam[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onRetry: () => void;
  /** What the skeleton is drawn from while `loading`. */
  drawn: Exam[];
  onPressExam: (exam: Exam) => void;
  /** Straight on the page with a line between the exams, in place of a card each. */
  plain?: boolean;
  /** How the exams are sorted: by start date, unless the page has its own way. */
  order?: (list: Exam[]) => Exam[];
  emptySubtitle?: string;
}) => {
  const [tab, setTab] = useState<Tab>('All');
  const [query, setQuery] = useState('');
  const list = loading ? drawn : exams;

  const sorted = useMemo(() => order(list), [list, order]);
  const countOf = (status: ExamStatus) => list.filter(e => e.status === status).length;
  const present = STATUS_ORDER.filter(status => countOf(status) > 0);
  const tabs: Tab[] = present.length > 1 ? ['All', ...present] : [];
  // A refresh can take away the status being looked at; fall back to All.
  const active: Tab = tabs.includes(tab) ? tab : 'All';
  const showYear = new Set(list.map(e => e.academicYear).filter(Boolean).map(yearKey)).size > 1;

  const searching = list.length >= SEARCH_FROM;
  const q = searching ? query.trim().toLowerCase() : '';
  const visible = sorted.filter(
    e =>
      (active === 'All' || e.status === active) &&
      (!q ||
        [e.name, humanize(e.type), humanize(e.term), e.academicYear].some(v => (v ?? '').toLowerCase().includes(q))),
  );

  const refreshControl = <AppRefreshControl refreshing={false} onRefresh={onRefresh} />;

  if (!loading && error && exams.length === 0) {
    return (
      <ScrollView contentContainerStyle={look.scrollEmpty} refreshControl={refreshControl}>
        <SubjectsError message={error} onRetry={onRetry} />
      </ScrollView>
    );
  }

  return (
    <>
      {searching &&
        (loading ? (
          <View style={s.searchBox}>
            <Skeleton width="100%" height={46} radius={23} />
          </View>
        ) : (
          <View style={[s.searchBox, s.search]}>
            <VectorIcon iconSet="Ionicons" iconName="search-outline" size={17} color={SITE.muted} />
            <TextInput
              style={s.searchInput}
              placeholder="Search exams"
              placeholderTextColor={SITE.hint}
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search">
                <VectorIcon iconSet="Ionicons" iconName="close-circle" size={17} color={SITE.hint} />
              </TouchableOpacity>
            )}
          </View>
        ))}

      {tabs.length > 0 &&
        (loading ? (
          <View style={s.skTabs}>
            {tabs.map(t => (
              <Skeleton key={t} width={t === 'All' ? 56 : 100} height={36} radius={18} />
            ))}
          </View>
        ) : (
          <AnalyticsTabs
            tabs={tabs.map(t => ({ key: t, label: `${t}  ${t === 'All' ? list.length : countOf(t)}` }))}
            active={active}
            onChange={setTab}
          />
        ))}

      <ScrollView
        style={look.fill}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[look.scroll, plain ? s.listPlain : s.list, visible.length === 0 && look.scrollEmpty]}
        // The skeleton stands in for the spinner.
        refreshControl={refreshControl}
      >
        {visible.length > 0 ? (
          visible.map(exam => (
            <ExamCard
              key={exam.id}
              exam={exam}
              showYear={showYear}
              skeleton={loading}
              plain={plain}
              onPress={() => onPressExam(exam)}
            />
          ))
        ) : q ? (
          <DocNoData icon="search-outline" title="No matches" subtitle={`No exam matches “${query.trim()}”.`} />
        ) : (
          <DocNoData
            icon="school-outline"
            title="No exams"
            subtitle={emptySubtitle}
            skeleton={loading}
          />
        )}
      </ScrollView>
    </>
  );
};

// ── Shared by the classes and the students' sheet ────────────────────────────
/** How many of a class's students have marks. */
export const MarksBar = ({ part, of, thick }: { part: number; of: number; thick?: boolean }) => (
  <View style={[look.barBg, thick && look.barThick]}>
    <View style={[look.barFill, { width: `${of > 0 ? Math.min(100, (part / of) * 100) : 0}%` }]} />
  </View>
);

export interface MarksFigure {
  label: string;
  value: string;
  tone?: 'teal' | 'rose';
}

/** The sheet's figures in a row, each on its own tint. */
export const MarksFigures = ({ items, skeleton }: { items: MarksFigure[]; skeleton?: boolean }) => (
  <View style={s.figures}>
    {items.map(it => (
      <View
        key={it.label}
        style={[s.figure, it.tone === 'teal' && s.figureTeal, it.tone === 'rose' && s.figureRose]}
      >
        <Words
          skeleton={skeleton}
          style={[s.figureValue, it.tone === 'teal' && s.valueTeal, it.tone === 'rose' && s.valueRose]}
          numberOfLines={1}
        >
          {it.value}
        </Words>
        <Words skeleton={skeleton} style={s.figureLabel} numberOfLines={1}>
          {it.label}
        </Words>
      </View>
    ))}
  </View>
);

const s = StyleSheet.create({
  list: { gap: 12 },
  listPlain: { gap: 0, paddingHorizontal: 20, paddingTop: 4 },

  // An exam
  exam: { flexDirection: 'row', gap: 14, padding: 14 },
  examPlain: { paddingHorizontal: 0, borderBottomWidth: 1, borderBottomColor: SITE.edge },
  date: {
    width: 52,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  dateLive: { backgroundColor: SITE.teal },
  dateDone: { backgroundColor: QUIET_FILL },
  month: { fontSize: 10.5, lineHeight: 14, fontWeight: '700', letterSpacing: 0.6, color: SITE.teal700 },
  day: {
    fontFamily: FONT_HEADING,
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: SITE.teal700,
  },
  quiet: { color: SITE.muted },
  examBody: { flex: 1, gap: 4 },
  examTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  examFoot: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  when: { fontSize: 12.5, lineHeight: 17, fontWeight: '500', color: SITE.text },
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: SITE.teal50 },
  pillLive: { backgroundColor: SITE.teal },
  pillDone: { backgroundColor: QUIET_FILL },
  pillText: { fontSize: 11.5, lineHeight: 16, fontWeight: '600', color: SITE.teal700 },
  pillTextLive: { color: SITE.white },

  // Search and the statuses
  searchBox: { marginHorizontal: 16, marginTop: 12 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    height: 46,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: SITE.line,
    backgroundColor: SITE.white,
  },
  searchInput: { flex: 1, paddingVertical: 0, fontSize: 14.5, color: SITE.ink },
  skTabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 2, overflow: 'hidden' },

  // Figures
  figures: { flexDirection: 'row', gap: 8 },
  figure: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
    paddingHorizontal: 4,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: QUIET_FILL,
  },
  figureTeal: { backgroundColor: SITE.teal50 },
  figureRose: { backgroundColor: ROSE_FILL },
  figureValue: {
    fontFamily: FONT_HEADING,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: SITE.ink,
  },
  valueTeal: { color: SITE.teal700 },
  valueRose: { color: ROSE },
  figureLabel: { fontSize: 11.5, lineHeight: 16, color: SITE.muted },
});
