import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import AppRefreshControl from '../../components/AppRefreshControl';
import { BarSpace } from '../../components/FloatingBar';
import { FONT_HEADING } from '../../utils/appFont';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { DocNoData } from '../more/docUi';
import { SITE, SitePage } from '../more/siteLook';
import { SubjectIcon } from './subjectIcon';
import { useStudentSubjects } from './subjectLists';
import { plural, syllabusDone } from './subjectsUi';

/**
 * A student's subjects, in the sign-in screens' look as Attendance is: how much
 * of the whole syllabus is complete in one card, then a card per subject, two in
 * a row, each with its own share. Teachers mark the chapters complete in their
 * Subjects. The cards are the list alone — a subject opens nothing.
 */

const SIDE = 16;
const GAP = 12;

// Two cards in a row on a phone, more on a tablet.
export const useCardsInRow = () => Math.max(2, Math.floor(useWindowDimensions().width / 210));

export const useCardWidth = () => {
  const { width } = useWindowDimensions();
  const inRow = useCardsInRow();
  return Math.floor((width - SIDE * 2 - GAP * (inRow - 1)) / inRow);
};

const Bar = ({ pct, thick }: { pct: number; thick?: boolean }) => (
  <View style={[s.barBg, thick && s.barThick]}>
    <View style={[s.barFill, { width: `${pct}%` }]} />
  </View>
);

// ── Could not be loaded ──────────────────────────────────────────────────────
export const SubjectsError = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <View style={s.error}>
    <View style={s.errorIcon}>
      <VectorIcon iconSet="Ionicons" iconName="cloud-offline-outline" size={26} color={SITE.teal700} />
    </View>
    <Text style={s.errorText}>{message}</Text>
    <TouchableOpacity style={s.retry} activeOpacity={0.85} onPress={onRetry} accessibilityRole="button">
      <Text style={s.retryText}>Try again</Text>
    </TouchableOpacity>
  </View>
);

// ── Loading ──────────────────────────────────────────────────────────────────
// The page as it will be, with a card per subject there was, or six before the
// first load.
const SubjectsSkeleton = ({ count, cardWidth }: { count: number; cardWidth: number }) => (
  <View style={s.scroll}>
    <View style={[s.card, s.summary]}>
      <Skeleton width={130} height={11} />
      <View style={s.pctRow}>
        <Skeleton width={84} height={40} />
        <View style={s.skLines}>
          <Skeleton width={150} height={14} />
          <Skeleton width={70} height={12} />
        </View>
      </View>
      <Skeleton width="100%" height={8} radius={4} />
    </View>
    <View style={s.grid}>
      {Array.from({ length: count > 0 ? Math.min(count, 10) : 6 }, (_, i) => (
        <View key={i} style={[s.card, s.subject, { width: cardWidth }]}>
          <Skeleton width={46} height={46} radius={9} />
          <View style={[s.words, s.skLines]}>
            <Skeleton width="70%" height={15} />
            <Skeleton width="90%" height={12} />
          </View>
          <Skeleton width="100%" height={6} radius={3} />
        </View>
      ))}
    </View>
  </View>
);

const SubjectsScreen = ({ navigation }: any) => {
  const { subjects, loading, error, load, refreshing, onRefresh } = useStudentSubjects();
  const cardWidth = useCardWidth();
  const all = syllabusDone(subjects.flatMap(sub => sub.chapters));

  const content = () => {
    // The first load and a pull to refresh show the skeleton; coming back to
    // the page refetches quietly, without blanking it.
    if (refreshing || (loading && subjects.length === 0)) {
      return <SubjectsSkeleton count={subjects.length} cardWidth={cardWidth} />;
    }

    if (error && subjects.length === 0) {
      return <SubjectsError message={error} onRetry={load} />;
    }

    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[s.scroll, subjects.length === 0 && s.scrollEmpty]}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {subjects.length === 0 ? (
          <DocNoData
            icon="albums-outline"
            title="No subjects yet"
            subtitle="No subjects have been assigned to your class."
          />
        ) : (
          <>
            <View style={[s.card, s.summary]}>
              <Text style={s.kicker}>SYLLABUS COMPLETED</Text>
              <View style={s.pctRow}>
                <Text style={s.total}>{all.pct}%</Text>
                <View style={s.fill}>
                  <Text style={s.summaryTitle}>
                    {all.total > 0 ? `${all.done} of ${plural(all.total, 'chapter')} complete` : 'No chapters yet'}
                  </Text>
                  <Text style={s.meta}>{plural(subjects.length, 'subject')}</Text>
                </View>
              </View>
              <Bar pct={all.pct} thick />
            </View>

            <View style={s.grid}>
              {subjects.map(sub => {
                const { done, total, pct } = syllabusDone(sub.chapters);
                return (
                  <View key={sub.id} style={[s.card, s.subject, { width: cardWidth }]}>
                    <View style={s.top}>
                      <SubjectIcon image={sub.image} size={42} />
                      {total > 0 &&
                        (done === total ? (
                          <VectorIcon iconSet="Ionicons" iconName="checkmark-circle" size={24} color={SITE.teal} />
                        ) : (
                          <Text style={[s.pct, done === 0 && s.pctNone]}>{pct}%</Text>
                        ))}
                    </View>
                    <View style={s.words}>
                      {/* The name as the school typed it in the admin panel. */}
                      <Text style={s.name} numberOfLines={2}>
                        {sub.name}
                      </Text>
                      <Text style={s.meta} numberOfLines={2}>
                        {total > 0 ? `${done} of ${plural(total, 'chapter')}` : 'No chapters yet'}
                      </Text>
                    </View>
                    {/* At the bottom, so the bars of a row line up. */}
                    <View style={s.barBox}>
                      <Bar pct={pct} />
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        )}
        <BarSpace />
      </ScrollView>
    );
  };

  return (
    <SitePage>
      <AttendanceHeader title="Subjects" onBack={() => navigation.goBack()} />
      {content()}
    </SitePage>
  );
};

export default SubjectsScreen;

/** The cards' styles, shared with the teacher's Subjects (TeacherSubjectsScreen). */
export const subjectStyles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { paddingHorizontal: SIDE, paddingTop: 14, paddingBottom: 32, gap: 14 },
  scrollEmpty: { flexGrow: 1 },

  card: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },

  // The whole syllabus
  summary: { padding: 16 },
  kicker: { fontSize: 11, fontWeight: '600', letterSpacing: 0.8, color: SITE.muted },
  pctRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 6, marginBottom: 12 },
  total: {
    fontFamily: FONT_HEADING,
    fontSize: 38,
    lineHeight: 46,
    fontWeight: '800',
    letterSpacing: -1.2,
    color: SITE.teal,
  },
  summaryTitle: { marginBottom: 2, fontSize: 14, fontWeight: '600', color: SITE.ink },

  // A card per subject: its own coloured icon and share, its name, its chapters
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  subject: { padding: 14, gap: 12 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pct: { fontFamily: FONT_HEADING, fontSize: 17, fontWeight: '800', letterSpacing: -0.4, color: SITE.teal700 },
  pctNone: { color: SITE.hint },
  words: { gap: 4 },
  name: {
    fontFamily: FONT_HEADING,
    fontSize: 15.5,
    lineHeight: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: SITE.ink,
  },
  meta: { fontSize: 12.5, lineHeight: 17, color: SITE.muted },

  barBox: { flexGrow: 1, justifyContent: 'flex-end' },
  barBg: { height: 6, borderRadius: 4, overflow: 'hidden', backgroundColor: SITE.teal100 },
  barThick: { height: 8 },
  barFill: { height: '100%', borderRadius: 4, backgroundColor: SITE.teal },

  skLines: { flexGrow: 1, gap: 8 },

  // Error
  error: { alignItems: 'center', gap: 14, paddingTop: 72, paddingHorizontal: 32 },
  errorIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  errorText: { fontSize: 14, lineHeight: 20, textAlign: 'center', color: SITE.muted },
  retry: { paddingHorizontal: 24, paddingVertical: 11, borderRadius: 999, backgroundColor: SITE.teal },
  retryText: { fontSize: 14, fontWeight: '700', color: SITE.white },
});

const s = subjectStyles;
