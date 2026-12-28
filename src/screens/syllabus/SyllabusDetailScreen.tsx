import React, { useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, ToastAndroid, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { AppAlert } from '../../components/AppDialog';
import { HeaderIconButton } from '../../components/Header';
import {
  contentErrorMessage,
  getChapters,
  markChapterComplete,
  type SyllabusChapter,
  type TeacherCombo,
} from '../../api/contentApi';
import { AUTH } from '../auth/authLook';
import { OutlineScreen, comboChapters, comboClass } from '../subjects/outlineUi';
import type { ChaptersState } from '../subjects/useChapters';
import { AddToSyllabusSheet } from './AddToSyllabusSheet';

/**
 * One subject's syllabus — its chapters (no topics, the user's ask of 8 Oct
 * 2026). A student arrives with the subject; a teacher arrives with a
 * class-and-subject pair, can add a chapter with +, and can go on to manage it
 * with the pencil. The tick at a chapter's end marks it complete, or takes that
 * back; the student sees the same ticks, and how much is done on Subjects.
 */
const SyllabusDetailScreen = ({ navigation, route }: any) => {
  const combo: TeacherCombo | undefined = route?.params?.combo;
  const subjectId: number | undefined = route?.params?.subjectId;
  const subjectName: string = combo?.subjectName ?? route?.params?.subjectName ?? 'Subject';
  const [adding, setAdding] = useState(false);
  // The chapters whose tick is being saved: a second tap waits for the first.
  const [saving, setSaving] = useState<number[]>([]);
  const inFlight = useRef(new Set<number>());

  const toggleComplete = async (chapter: SyllabusChapter, outline: ChaptersState) => {
    if (inFlight.current.has(chapter.id)) return;
    inFlight.current.add(chapter.id);
    setSaving([...inFlight.current]);
    try {
      const completed = !chapter.completed;
      await markChapterComplete(chapter.id, completed);
      outline.setChapters(prev => prev && prev.map(c => (c.id === chapter.id ? { ...c, completed } : c)));
    } catch (e: any) {
      AppAlert.alert('Error', contentErrorMessage(e));
    } finally {
      inFlight.current.delete(chapter.id);
      setSaving([...inFlight.current]);
    }
  };

  return (
    <OutlineScreen
      navigation={navigation}
      headerTitle="Syllabus"
      title={subjectName}
      subtitle={combo ? comboClass(combo) : null}
      image={combo ? combo.subjectImage : route?.params?.subjectImage}
      fetchChapters={() => (combo ? comboChapters(combo) : getChapters({ subject_id: subjectId }))}
      hideTopics
      progress={{ hint: combo ? 'Tap the tick when a chapter is complete.' : undefined }}
      renderTrailing={(chapter, outline) => {
        const tick = (
          <VectorIcon
            iconSet="Ionicons"
            iconName={chapter.completed ? 'checkmark-circle' : 'checkmark-circle-outline'}
            size={combo ? 26 : 20}
            color={chapter.completed ? AUTH.teal : AUTH.hint}
          />
        );
        // A student only reads it: a tick on what is complete, nothing on the rest.
        if (!combo) return chapter.completed ? tick : null;
        if (saving.includes(chapter.id)) {
          return (
            <View style={s.tick}>
              <ActivityIndicator size="small" color={AUTH.teal} />
            </View>
          );
        }
        return (
          <TouchableOpacity
            style={s.tick}
            activeOpacity={0.6}
            hitSlop={10}
            onPress={() => toggleComplete(chapter, outline)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: !!chapter.completed }}
            accessibilityLabel={`${chapter.name}: mark complete`}
          >
            {tick}
          </TouchableOpacity>
        );
      }}
      rightSlot={
        combo ? (
          <View style={s.headActions}>
            <HeaderIconButton icon="add" size={22} onPress={() => setAdding(true)} />
            <HeaderIconButton
              icon="create-outline"
              onPress={() => navigation.navigate('ManageSyllabus', { combo })}
            />
          </View>
        ) : undefined
      }
      renderExtra={outline =>
        combo ? (
          <AddToSyllabusSheet
            visible={adding}
            combo={combo}
            chapters={outline.chapters ?? []}
            chapterOnly
            onClose={() => setAdding(false)}
            onAdded={(kind, chapterId) => {
              setAdding(false);
              // A new topic shows in its chapter, opened.
              if (kind === 'topic') outline.openChapter(chapterId);
              outline.load();
              if (Platform.OS === 'android') {
                ToastAndroid.show(kind === 'topic' ? 'Topic added' : 'Chapter added', ToastAndroid.SHORT);
              }
            }}
          />
        ) : null
      }
      emptyChapters={
        combo
          ? { title: 'No chapters yet', subtitle: 'Add chapters with the + above.' }
          : {
              title: 'No chapters yet',
              subtitle: `Chapters for ${subjectName} will appear here once your teacher adds them.`,
            }
      }
    />
  );
};

export default SyllabusDetailScreen;

const s = StyleSheet.create({
  // As tall as the name's line, so a row is no taller for its tick.
  tick: { width: 28, height: 20, alignItems: 'center', justifyContent: 'center' },
  headActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
