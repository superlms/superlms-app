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
import { chapterSize, useStudentSubjects } from './subjectLists';

/**
 * A student's subjects, in the sign-in screens' look as Attendance is: how many
 * there are in one card, then a card per subject, two in a row. The cards are
 * the list alone — a subject opens nothing.
 */

const SIDE = 16;
const GAP = 12;

// Two cards in a row on a phone, more on a tablet.
const useCardWidth = () => {
  const { width } = useWindowDimensions();
  const inRow = Math.max(2, Math.floor(width / 210));
  return Math.floor((width - SIDE * 2 - GAP * (inRow - 1)) / inRow);
};

// ── Loading ──────────────────────────────────────────────────────────────────
// The page as it will be, with a card per subject there was, or six before the
// first load.
const SubjectsSkeleton = ({ count, cardWidth }: { count: number; cardWidth: number }) => (
  <View style={s.scroll}>
    <View style={[s.card, s.summary]}>
      <Skeleton width={44} height={40} />
      <View style={s.skLines}>
        <Skeleton width={110} height={14} />
        <Skeleton width={150} height={12} />
      </View>
    </View>
    <View style={s.grid}>
      {Array.from({ length: count > 0 ? Math.min(count, 10) : 6 }, (_, i) => (
        <View key={i} style={[s.card, s.subject, { width: cardWidth }]}>
          <Skeleton width={46} height={46} radius={9} />
          <View style={[s.words, s.skLines]}>
            <Skeleton width="70%" height={15} />
            <Skeleton width="90%" height={12} />
          </View>
        </View>
      ))}
    </View>
  </View>
);

const SubjectsScreen = ({ navigation }: any) => {
  const { subjects, loading, error, load, refreshing, onRefresh } = useStudentSubjects();
  const cardWidth = useCardWidth();

  const content = () => {
    // The first load and a pull to refresh show the skeleton; coming back to
    // the page refetches quietly, without blanking it.
    if (refreshing || (loading && subjects.length === 0)) {
      return <SubjectsSkeleton count={subjects.length} cardWidth={cardWidth} />;
    }

    if (error && subjects.length === 0) {
      return (
        <View style={s.error}>
          <View style={s.errorIcon}>
            <VectorIcon iconSet="Ionicons" iconName="cloud-offline-outline" size={26} color={SITE.teal700} />
          </View>
          <Text style={s.errorText}>{error}</Text>
          <TouchableOpacity style={s.retry} activeOpacity={0.85} onPress={load} accessibilityRole="button">
            <Text style={s.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      );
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
              <Text style={s.total}>{subjects.length}</Text>
              <View style={s.fill}>
                <Text style={s.summaryTitle}>{subjects.length === 1 ? 'Subject' : 'Subjects'} in your class</Text>
                <Text style={s.meta}>{chapterSize(subjects.flatMap(sub => sub.chapters))}</Text>
              </View>
            </View>

            <View style={s.grid}>
              {subjects.map(sub => (
                <View key={sub.id} style={[s.card, s.subject, { width: cardWidth }]}>
                  <SubjectIcon image={sub.image} size={46} />
                  <View style={s.words}>
                    {/* The name as the school typed it in the admin panel. */}
                    <Text style={s.name} numberOfLines={2}>
                      {sub.name}
                    </Text>
                    <Text style={s.meta} numberOfLines={2}>
                      {chapterSize(sub.chapters)}
                    </Text>
                  </View>
                </View>
              ))}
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

const s = StyleSheet.create({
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

  // How many there are
  summary: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 14 },
  total: {
    fontFamily: FONT_HEADING,
    fontSize: 38,
    lineHeight: 46,
    fontWeight: '800',
    letterSpacing: -1.2,
    color: SITE.teal,
  },
  summaryTitle: { marginBottom: 2, fontSize: 14, fontWeight: '600', color: SITE.ink },

  // A card per subject: its own coloured icon, its name, its size
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  subject: { padding: 14, gap: 14 },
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
