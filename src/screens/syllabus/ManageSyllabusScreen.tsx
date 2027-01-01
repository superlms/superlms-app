import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { quietCaps } from '../../utils/quietCaps';
import {
  createChapter,
  updateChapter,
  deleteChapter,
  createTopic,
  updateTopic,
  contentErrorMessage,
  type TeacherCombo,
  type SyllabusChapter,
  type SyllabusTopic,
} from '../../api/contentApi';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { DocNoData } from '../more/docUi';
import { SITE, SitePage } from '../more/siteLook';
import { useChapters } from '../subjects/useChapters';
import { ChapterActions, ChapterOutline } from '../subjects/chapterOutline';
import { comboChapters, comboClass, comboLabel } from '../subjects/outlineUi';
import { AppAlert } from '../../components/AppDialog';
import { NameOrderFields, SyllabusSheet } from './syllabusSheet';

/**
 * A class-and-subject's chapters to add to, rename, reorder and delete, in the
 * website's look as Syllabus is: a chapter opens onto its own Edit and Delete,
 * and Add chapter stays at the foot of the page.
 */

const TITLE = 'Manage Syllabus';

const byOrder = <X extends { order: number; id: number }>(list: X[]): X[] =>
  [...list].sort((a, b) => a.order - b.order || a.id - b.id);

// ─── Name + order sheet — used for both chapters and topics ───────────────────
const NameOrderModal = ({
  visible,
  title,
  subtitle,
  nameLabel,
  namePlaceholder,
  initialName,
  initialOrder,
  saving,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  title: string;
  subtitle: string;
  nameLabel: string;
  namePlaceholder: string;
  initialName: string;
  initialOrder: string;
  saving: boolean;
  onClose: () => void;
  onSubmit: (name: string, order: number) => void;
}) => {
  const [name, setName] = useState(initialName);
  const [order, setOrder] = useState(initialOrder);

  useEffect(() => {
    if (visible) {
      setName(initialName);
      setOrder(initialOrder);
    }
  }, [visible, initialName, initialOrder]);

  const canSave = !!name.trim() && !saving;

  const submit = () => {
    if (!canSave) return;
    onSubmit(name.trim(), parseInt(order, 10) || 0);
  };

  return (
    <SyllabusSheet
      visible={visible}
      title={title}
      subtitle={subtitle}
      saveLabel="Save"
      busyLabel="Saving"
      saving={saving}
      canSave={canSave}
      onClose={onClose}
      onSave={submit}
    >
      <NameOrderFields
        nameLabel={nameLabel}
        namePlaceholder={namePlaceholder}
        name={name}
        onName={setName}
        order={order}
        onOrder={setOrder}
        autoFocus
      />
    </SyllabusSheet>
  );
};

// ─── Main Screen ──────────────────────────────────────────────────────────────
type ChapterModalState = { mode: 'add' } | { mode: 'edit'; chapter: SyllabusChapter } | null;
type TopicModalState =
  | { mode: 'add'; chapter: SyllabusChapter }
  | { mode: 'edit'; chapter: SyllabusChapter; topic: SyllabusTopic }
  | null;

// Opened from a class-and-subject's syllabus, so the subject is already chosen.
const ManageSyllabusScreen = ({ navigation, route }: any) => {
  const combo: TeacherCombo | undefined = route?.params?.combo;

  const outline = useChapters(() => (combo ? comboChapters(combo) : Promise.resolve([])));
  const { refreshing, onRefresh } = useRefresh(outline.load);

  useFocusLoad(outline.load);

  const [busyChapterId, setBusyChapterId] = useState<number | null>(null);
  const [chapterModal, setChapterModal] = useState<ChapterModalState>(null);
  const [topicModal, setTopicModal] = useState<TopicModalState>(null);
  const [saving, setSaving] = useState(false);

  const chapterCount = outline.chapters?.length ?? 0;

  // ── Mutations ────────────────────────────────────────────────────────────
  const submitChapter = async (name: string, order: number) => {
    if (!combo || !chapterModal) return;
    setSaving(true);
    try {
      if (chapterModal.mode === 'add') {
        const created = await createChapter({
          standard_id: combo.standardId,
          section_id: combo.sectionId,
          subject_id: combo.subjectId,
          name,
          order,
        });
        outline.setChapters(prev => {
          const list = prev ?? [];
          return byOrder(list.some(c => c.id === created.id) ? list : [...list, created]);
        });
        outline.openChapter(created.id);
      } else {
        const updated = await updateChapter(chapterModal.chapter.id, { name, order });
        outline.setChapters(prev =>
          byOrder(
            (prev ?? []).map(c =>
              c.id === updated.id ? { ...c, name: updated.name, order: updated.order } : c,
            ),
          ),
        );
      }
      setChapterModal(null);
    } catch (e: any) {
      AppAlert.alert('Error', contentErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteChapter = (chapter: SyllabusChapter) => {
    AppAlert.alert(
      'Delete Chapter',
      `Delete "${chapter.name}" and all its topics? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setBusyChapterId(chapter.id);
            try {
              await deleteChapter(chapter.id);
              outline.setChapters(prev => (prev ?? []).filter(c => c.id !== chapter.id));
            } catch (e: any) {
              AppAlert.alert('Error', contentErrorMessage(e));
            } finally {
              setBusyChapterId(null);
            }
          },
        },
      ],
    );
  };

  const submitTopic = async (name: string, order: number) => {
    if (!topicModal) return;
    setSaving(true);
    try {
      const chapterId = topicModal.chapter.id;
      if (topicModal.mode === 'add') {
        const created = await createTopic(chapterId, name, order);
        outline.setChapters(prev =>
          (prev ?? []).map(c =>
            c.id === chapterId ? { ...c, topics: byOrder([...c.topics, created]) } : c,
          ),
        );
      } else {
        const updated = await updateTopic(topicModal.topic.id, name, order);
        outline.setChapters(prev =>
          (prev ?? []).map(c =>
            c.id === chapterId
              ? { ...c, topics: byOrder(c.topics.map(t => (t.id === updated.id ? updated : t))) }
              : c,
          ),
        );
      }
      setTopicModal(null);
    } catch (e: any) {
      AppAlert.alert('Error', contentErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────
  if (!combo) {
    return (
      <SitePage>
        <AttendanceHeader title={TITLE} onBack={() => navigation.goBack()} />
        <DocNoData
          icon="library-outline"
          title="No subject chosen"
          subtitle="Open a subject from the Syllabus screen to manage its chapters."
        />
      </SitePage>
    );
  }

  return (
    <SitePage>
      <AttendanceHeader title={TITLE} onBack={() => navigation.goBack()} />

      <ChapterOutline
        outline={outline}
        title={combo.subjectName}
        subtitle={comboClass(combo)}
        image={combo.subjectImage}
        refreshing={refreshing}
        onRefresh={onRefresh}
        showDescriptions
        emptyChapters={{
          title: 'No chapters yet',
          subtitle: 'Add the first chapter with the button below.',
        }}
        // Every chapter opens here — onto its own Edit and Delete; the syllabus
        // has no topics (the user's ask of 8 Oct 2026).
        hideTopics
        chapterExpandable={() => true}
        renderTrailing={chapter =>
          busyChapterId === chapter.id ? (
            <ActivityIndicator size="small" color={SITE.teal} />
          ) : undefined
        }
        renderTopics={chapter => (
          <ChapterActions
            disabled={busyChapterId === chapter.id}
            onEdit={() => setChapterModal({ mode: 'edit', chapter })}
            onDelete={() => confirmDeleteChapter(chapter)}
          />
        )}
      />

      {outline.chapters !== null && (
        <View style={s.bar}>
          <TouchableOpacity style={s.addBtn} activeOpacity={0.85} onPress={() => setChapterModal({ mode: 'add' })} accessibilityRole="button">
            <VectorIcon iconSet="Ionicons" iconName="add" size={19} color={SITE.white} />
            <Text style={s.addBtnText}>Add chapter</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Chapter add / edit */}
      <NameOrderModal
        visible={!!chapterModal}
        title={chapterModal?.mode === 'edit' ? 'Edit chapter' : 'New chapter'}
        subtitle={comboLabel(combo)}
        nameLabel="Chapter name"
        namePlaceholder="e.g. Thermodynamics"
        initialName={chapterModal?.mode === 'edit' ? chapterModal.chapter.name : ''}
        initialOrder={
          chapterModal?.mode === 'edit' ? String(chapterModal.chapter.order) : String(chapterCount + 1)
        }
        saving={saving}
        onClose={() => !saving && setChapterModal(null)}
        onSubmit={submitChapter}
      />

      {/* Topic add / edit */}
      <NameOrderModal
        visible={!!topicModal}
        title={topicModal?.mode === 'edit' ? 'Edit topic' : 'New topic'}
        subtitle={topicModal ? `In ${quietCaps(topicModal.chapter.name)}` : ''}
        nameLabel="Topic name"
        namePlaceholder="e.g. Newton's Laws of Motion"
        initialName={topicModal?.mode === 'edit' ? topicModal.topic.name : ''}
        initialOrder={
          topicModal?.mode === 'edit'
            ? String(topicModal.topic.order)
            : topicModal
            ? String(topicModal.chapter.topics.length + 1)
            : '1'
        }
        saving={saving}
        onClose={() => !saving && setTopicModal(null)}
        onSubmit={submitTopic}
      />
    </SitePage>
  );
};

export default ManageSyllabusScreen;

const s = StyleSheet.create({
  // Add chapter, at the foot of the page
  bar: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: SITE.edge,
    backgroundColor: SITE.white,
  },
  addBtn: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 26,
    backgroundColor: SITE.teal,
  },
  addBtnText: { fontSize: 16, fontWeight: '600', color: SITE.white },
});
