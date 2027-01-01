import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import AppRefreshControl from '../../components/AppRefreshControl';
import { BarSpace } from '../../components/FloatingBar';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { DocNoData } from '../more/docUi';
import { SITE, SitePage } from '../more/siteLook';
import { comboClass } from './outlineUi';
import { SubjectIcon } from './subjectIcon';
import { useTeacherSubjects } from './subjectLists';
import { SubjectsError, subjectStyles as look, useCardWidth } from './SubjectsScreen';

/**
 * The classes and subjects a teacher teaches, in the website's look as the
 * student's Subjects is: how many there are in one card, then a card per
 * subject and class. Each opens onto that class's chapters.
 */

// The page as it will be, with a card per subject there was, or six before the
// first load.
const TeacherSubjectsSkeleton = ({ count, cardWidth }: { count: number; cardWidth: number }) => (
  <View style={look.scroll}>
    <View style={[look.card, look.summary]}>
      <Skeleton width={80} height={11} />
      <View style={[look.pctRow, s.totalRow]}>
        <Skeleton width={48} height={40} />
        <View style={look.skLines}>
          <Skeleton width={80} height={14} />
          <Skeleton width={90} height={12} />
        </View>
      </View>
    </View>
    <View style={look.grid}>
      {Array.from({ length: count > 0 ? Math.min(count, 10) : 6 }, (_, i) => (
        <View key={i} style={[look.card, look.subject, { width: cardWidth }]}>
          <Skeleton width={42} height={42} radius={9} />
          <Skeleton width="75%" height={16} />
          <View style={s.skClass}>
            <Skeleton width={40} height={13} />
            <Skeleton width={24} height={12} />
          </View>
        </View>
      ))}
    </View>
  </View>
);

const TeacherSubjectsScreen = ({ navigation }: any) => {
  const { combos, loading, error, load, refreshing, onRefresh } = useTeacherSubjects();
  const cardWidth = useCardWidth();
  const classes = new Set(combos.map(c => `${c.standardId}-${c.sectionId}`)).size;

  const content = () => {
    // The first load and a pull to refresh show the skeleton; coming back to
    // the page refetches quietly, without blanking it.
    if (refreshing || (loading && combos.length === 0)) {
      return <TeacherSubjectsSkeleton count={combos.length} cardWidth={cardWidth} />;
    }

    if (error && combos.length === 0) {
      return <SubjectsError message={error} onRetry={load} />;
    }

    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[look.scroll, combos.length === 0 && look.scrollEmpty]}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {combos.length === 0 ? (
          <DocNoData
            icon="albums-outline"
            title="No subjects assigned"
            subtitle="You don’t teach any class and subject yet."
          />
        ) : (
          <>
            <View style={[look.card, look.summary]}>
              <Text style={look.kicker}>YOU TEACH</Text>
              <View style={[look.pctRow, s.totalRow]}>
                <Text style={look.total}>{combos.length}</Text>
                <View style={look.fill}>
                  <Text style={look.summaryTitle}>{combos.length === 1 ? 'subject' : 'subjects'}</Text>
                  <Text style={look.meta}>in {classes === 1 ? '1 class' : `${classes} classes`}</Text>
                </View>
              </View>
            </View>

            <View style={look.grid}>
              {combos.map(combo => {
                const cls = comboClass(combo);
                return (
                  <TouchableOpacity
                    key={combo.key}
                    style={[look.card, look.subject, { width: cardWidth }]}
                    activeOpacity={0.75}
                    onPress={() => navigation.navigate('SubjectDetails', { combo })}
                    accessibilityRole="button"
                    accessibilityLabel={[combo.subjectName, cls].filter(Boolean).join(', ')}
                  >
                    <SubjectIcon image={combo.subjectImage} size={42} />
                    {/* The name as the school typed it in the admin panel. */}
                    <Text style={look.name} numberOfLines={2}>
                      {combo.subjectName}
                    </Text>
                    {/* The class, its section under it, and the arrow — at the bottom, so those of a row line up. */}
                    <View style={look.barBox}>
                      <View style={s.foot}>
                        <View style={look.fill}>
                          {!!combo.standardName && (
                            <Text style={s.cls} numberOfLines={1}>
                              {combo.standardName}
                            </Text>
                          )}
                          {!!combo.sectionName && (
                            <Text style={look.meta} numberOfLines={1}>
                              {combo.sectionName}
                            </Text>
                          )}
                        </View>
                        <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={16} color={SITE.hint} />
                      </View>
                    </View>
                  </TouchableOpacity>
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

export default TeacherSubjectsScreen;

const s = StyleSheet.create({
  // Nothing under the count, as the student's bar is.
  totalRow: { marginBottom: 0 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  skClass: { gap: 6 },
  cls: { fontSize: 13.5, lineHeight: 18, fontWeight: '500', color: SITE.text },
});
