import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { OptionRow } from '../../components/OptionRow';
import { AppAlert } from '../../components/AppDialog';
import { quietCaps } from '../../utils/quietCaps';
import {
  createChapter,
  createTopic,
  contentErrorMessage,
  type SyllabusChapter,
  type TeacherCombo,
} from '../../api/contentApi';
import { FieldName, formStyles } from '../homework/homeworkLook';
import { CARD_EDGE, SITE } from '../more/siteLook';
import { comboLabel } from '../subjects/outlineUi';
import { NameOrderFields, SyllabusSheet } from './syllabusSheet';

export type SyllabusAddKind = 'chapter' | 'topic';

const KINDS: { key: SyllabusAddKind; label: string }[] = [
  { key: 'chapter', label: 'Chapter' },
  { key: 'topic', label: 'Topic' },
];

/**
 * The + on a teacher's syllabus: first whether to add a chapter or a topic,
 * then its name and order — and, for a topic, the chapter it goes into.
 */
export const AddToSyllabusSheet = ({
  visible,
  combo,
  chapters,
  chapterOnly,
  onClose,
  onAdded,
}: {
  visible: boolean;
  combo: TeacherCombo;
  chapters: SyllabusChapter[];
  /** A chapter only — no Chapter / Topic switch (the syllabus has no topics). */
  chapterOnly?: boolean;
  onClose: () => void;
  onAdded: (kind: SyllabusAddKind, chapterId: number) => void;
}) => {
  const [kind, setKind] = useState<SyllabusAddKind>('chapter');
  const [chapterId, setChapterId] = useState<number | null>(null);
  const [picking, setPicking] = useState(false);
  const [name, setName] = useState('');
  const [order, setOrder] = useState('');
  const [saving, setSaving] = useState(false);

  const chapter = chapters.find(c => c.id === chapterId) ?? null;
  const chapterCount = useRef(chapters.length);
  chapterCount.current = chapters.length;

  // Each time it opens: a chapter, unnamed, after the last one.
  useEffect(() => {
    if (!visible) return;
    setKind('chapter');
    setChapterId(null);
    setPicking(false);
    setName('');
    setOrder(String(chapterCount.current + 1));
  }, [visible]);

  // A chapter goes after the last chapter; a topic after its chapter's last topic.
  const switchKind = (next: SyllabusAddKind) => {
    setKind(next);
    setPicking(false);
    setOrder(String(next === 'chapter' ? chapters.length + 1 : (chapter?.topics.length ?? 0) + 1));
  };

  const pickChapter = (picked: SyllabusChapter) => {
    setChapterId(picked.id);
    setPicking(false);
    setOrder(String(picked.topics.length + 1));
  };

  const canSave = !!name.trim() && !saving && (kind === 'chapter' || !!chapter);

  const submit = async () => {
    if (!canSave) return;
    const cleanName = name.trim();
    const cleanOrder = parseInt(order, 10) || 0;
    setSaving(true);
    try {
      if (kind === 'chapter') {
        const created = await createChapter({
          standard_id: combo.standardId,
          section_id: combo.sectionId,
          subject_id: combo.subjectId,
          name: cleanName,
          order: cleanOrder,
        });
        onAdded('chapter', created.id);
      } else if (chapter) {
        await createTopic(chapter.id, cleanName, cleanOrder);
        onAdded('topic', chapter.id);
      }
    } catch (e: any) {
      AppAlert.alert('Error', contentErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const isTopic = kind === 'topic';

  return (
    <SyllabusSheet
      visible={visible}
      title={chapterOnly ? 'Add chapter' : 'Add to syllabus'}
      subtitle={comboLabel(combo)}
      saveLabel="Add"
      busyLabel="Adding"
      saving={saving}
      canSave={canSave}
      onClose={onClose}
      onSave={submit}
    >
      {/* Chapter or topic */}
      {!chapterOnly && (
        <View style={s.kinds}>
          {KINDS.map(k => {
            const active = kind === k.key;
            return (
              <TouchableOpacity
                key={k.key}
                activeOpacity={0.75}
                onPress={() => switchKind(k.key)}
                style={[s.kind, active && s.kindOn]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[s.kindText, active && s.kindTextOn]}>{k.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* A topic's chapter: a field that opens onto the chapters, numbered */}
      {isTopic &&
        (chapters.length === 0 ? (
          <Text style={s.hint}>Add a chapter first — every topic goes into one.</Text>
        ) : (
          <>
            <View style={[formStyles.wrap, s.pickWrap]}>
              <TouchableOpacity
                style={[formStyles.field, s.pick, (picking || !!chapter) && formStyles.fieldOn]}
                activeOpacity={0.7}
                onPress={() => setPicking(p => !p)}
                accessibilityRole="button"
                accessibilityState={{ expanded: picking }}
              >
                <Text style={[s.pickText, !chapter && s.placeholder]} numberOfLines={1}>
                  {chapter ? quietCaps(chapter.name) : 'Select chapter'}
                </Text>
                <VectorIcon
                  iconSet="Ionicons"
                  iconName={picking ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={chapter ? SITE.teal700 : SITE.hint}
                />
              </TouchableOpacity>
              <FieldName label="Chapter" on={!!chapter} />
            </View>

            {picking && (
              <ScrollView
                style={s.pickList}
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {chapters.map((c, i) => (
                  <OptionRow
                    key={c.id}
                    no={i + 1}
                    label={quietCaps(c.name)}
                    active={c.id === chapterId}
                    onPress={() => pickChapter(c)}
                  />
                ))}
              </ScrollView>
            )}
          </>
        ))}

      <NameOrderFields
        nameLabel={isTopic ? 'Topic name' : 'Chapter name'}
        namePlaceholder={isTopic ? "e.g. Newton's Laws of Motion" : 'e.g. Thermodynamics'}
        name={name}
        onName={setName}
        order={order}
        onOrder={setOrder}
      />
    </SyllabusSheet>
  );
};

const s = StyleSheet.create({
  // Chapter or topic
  kinds: { flexDirection: 'row', gap: 8, marginTop: 10 },
  kind: {
    height: 40,
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SITE.line,
    backgroundColor: SITE.white,
  },
  kindOn: { borderColor: SITE.teal, backgroundColor: SITE.teal },
  kindText: { fontSize: 13.5, fontWeight: '600', color: SITE.muted },
  kindTextOn: { color: SITE.white },

  hint: { marginTop: 14, fontSize: 13.5, lineHeight: 20, color: SITE.muted },

  // A topic's chapter
  pickWrap: { marginTop: 10 },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pickText: { flex: 1, fontSize: 15, color: SITE.ink },
  placeholder: { color: SITE.hint },
  pickList: { maxHeight: 200, marginTop: 6, padding: 6, borderRadius: 20, ...CARD_EDGE },
});
