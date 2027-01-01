import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { quietCaps } from '../../utils/quietCaps';
import { FONT_HEADING } from '../../utils/appFont';
import { getChapters, type TeacherCombo } from '../../api/contentApi';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { DocNoData } from '../more/docUi';
import { SITE, SitePage } from '../more/siteLook';
import { comboChapters, comboClass } from './outlineUi';
import { SubjectIcon } from './subjectIcon';
import { plural, syllabusDone } from './subjectsUi';
import { SubjectsError, subjectStyles as look } from './SubjectsScreen';
import { useChapters } from './useChapters';

/**
 * One subject's chapters, in the website's look as Subjects is: the subject and
 * how much of it is complete in one card, then its chapters in another. Only to
 * read — chapters are added and ticked in Syllabus. A student arrives with the
 * subject; a teacher arrives with a class-and-subject pair.
 *
 * The syllabus has no topics (the user's ask of 8 Oct 2026): chapters only.
 */

// The page as it will be, with a row per chapter there was, or five before the
// first load.
const ChaptersSkeleton = ({ count }: { count: number }) => {
  const n = count > 0 ? Math.min(count, 10) : 5;
  return (
    <View style={look.scroll}>
      <View style={[look.card, look.summary]}>
        <View style={s.head}>
          <Skeleton width={48} height={48} radius={10} />
          <View style={look.skLines}>
            <Skeleton width={140} height={18} />
            <Skeleton width={64} height={25} radius={13} />
          </View>
        </View>
        <View style={s.progress}>
          <Skeleton width={160} height={14} />
          <Skeleton width="100%" height={8} radius={4} />
        </View>
      </View>
      <View style={[look.card, s.list]}>
        {Array.from({ length: n }, (_, i) => (
          <View key={i} style={[s.row, i > 0 && s.rowLine]}>
            <Skeleton width={34} height={34} radius={11} />
            <Skeleton width="60%" height={15} />
          </View>
        ))}
      </View>
    </View>
  );
};

const SubjectDetailsScreen = ({ navigation, route }: any) => {
  const combo: TeacherCombo | undefined = route?.params?.combo;
  const subjectId: number | undefined = route?.params?.subjectId;
  const subjectName: string = combo?.subjectName ?? route?.params?.subjectName ?? 'Subject';
  const image = combo ? combo.subjectImage : route?.params?.subjectImage;
  const cls = combo ? comboClass(combo) : '';

  const { chapters, error, load } = useChapters(() =>
    combo ? comboChapters(combo) : getChapters({ subject_id: subjectId }),
  );
  const { refreshing, onRefresh } = useRefresh(load);
  useFocusLoad(load);

  const content = () => {
    if (chapters === null && error && !refreshing) {
      return <SubjectsError message={error} onRetry={load} />;
    }

    // The first load and a pull to refresh show the skeleton; coming back to
    // the page refetches quietly, without blanking it.
    if (chapters === null || refreshing) {
      return <ChaptersSkeleton count={chapters?.length ?? 0} />;
    }

    const { done, total, pct } = syllabusDone(chapters);

    return (
      <ScrollView
        style={look.fill}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[look.scroll, total === 0 && look.scrollEmpty]}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* The subject, and how much of it is complete */}
        <View style={[look.card, look.summary]}>
          <View style={s.head}>
            <SubjectIcon image={image} size={48} />
            <View style={s.headText}>
              {/* The name as the school typed it in the admin panel. */}
              <Text style={s.title}>{subjectName}</Text>
              {!!cls && (
                <View style={s.cls}>
                  <Text style={s.clsText}>{cls}</Text>
                </View>
              )}
            </View>
          </View>
          {total > 0 && (
            <View style={s.progress}>
              <View style={s.progressLine}>
                <Text style={s.progressText}>
                  {done} of {plural(total, 'chapter')} complete
                </Text>
                <Text style={[look.pct, done === 0 && look.pctNone]}>{pct}%</Text>
              </View>
              <View style={[look.barBg, look.barThick]}>
                <View style={[look.barFill, { width: `${pct}%` }]} />
              </View>
            </View>
          )}
        </View>

        {total === 0 ? (
          <DocNoData
            icon="albums-outline"
            title="No chapters yet"
            subtitle={
              combo
                ? 'Add chapters from Syllabus.'
                : `Chapters for ${subjectName} will appear here once your teacher adds them.`
            }
          />
        ) : (
          <View style={[look.card, s.list]}>
            {chapters.map((chapter, i) => (
              <View key={chapter.id} style={[s.row, i > 0 && s.rowLine]}>
                <View style={s.no}>
                  <Text style={s.noText}>{i + 1}</Text>
                </View>
                <Text style={s.name}>{quietCaps(chapter.name)}</Text>
                {chapter.completed && (
                  <View accessible accessibilityLabel="Complete">
                    <VectorIcon iconSet="Ionicons" iconName="checkmark-circle" size={22} color={SITE.teal} />
                  </View>
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    );
  };

  return (
    <SitePage>
      <AttendanceHeader title="View Syllabus" onBack={() => navigation.goBack()} />
      {content()}
    </SitePage>
  );
};

export default SubjectDetailsScreen;

const s = StyleSheet.create({
  // The subject
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  headText: { flex: 1, gap: 6 },
  title: {
    fontFamily: FONT_HEADING,
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: SITE.ink,
  },
  cls: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: SITE.teal50,
  },
  clsText: { fontSize: 12.5, lineHeight: 17, fontWeight: '600', color: SITE.teal700 },
  progress: { marginTop: 16, gap: 8 },
  progressLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  progressText: { flex: 1, fontSize: 13.5, lineHeight: 18, fontWeight: '500', color: SITE.text },

  // The chapters
  list: { paddingHorizontal: 16, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rowLine: { borderTopWidth: 1, borderTopColor: SITE.edge },
  no: {
    minWidth: 34,
    height: 34,
    paddingHorizontal: 6,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  noText: { fontFamily: FONT_HEADING, fontSize: 14, fontWeight: '800', color: SITE.teal700 },
  name: { flex: 1, fontSize: 15, lineHeight: 21, fontWeight: '500', color: SITE.ink },
});
