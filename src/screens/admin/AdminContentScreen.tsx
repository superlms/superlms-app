import React, { useCallback, useRef, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useRefresh } from '../../hooks/useRefresh';
import { quietCaps } from '../../utils/quietCaps';
import { apiErr } from '../../utils/filePickers';
import AdminCurriculumFilter, { CurriculumSelection } from './AdminCurriculumFilter';
import {
  ContentChapter,
  ContentData,
  ContentStats,
  clearContent,
  getContent,
  getContentStats,
} from '../../api/adminContentLibApi';
import { AppAlert } from '../../components/AppDialog';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { ExamPart, NumberTile, examStyles } from '../exam/examLook';
import { DocNoData } from '../more/docUi';
import { SITE, SitePage } from '../more/siteLook';
import { SubjectsError, subjectStyles as look } from '../subjects/SubjectsScreen';
import { plural } from '../subjects/subjectsUi';
import { TotalsCard } from './curriculumLook';

/**
 * The school's study material in the website's look: its totals, then the
 * chapters of the class and subject picked. A chapter opens onto what it holds
 * and its topics, each with a pencil to set its content and a bin to remove it.
 */

const ROSE = '#d02c4c';

const openUrl = async (url: string) => {
  try {
    await Linking.openURL(url);
  } catch {
    AppAlert.alert('Error', 'Unable to open this on your device.');
  }
};

// What a chapter or a topic holds: its text, and its link and files to open.
const Material = ({ c }: { c: ContentData }) => {
  const links = [
    { url: c.url, icon: 'link-outline', label: c.url ?? '' },
    { url: c.image, icon: 'image-outline', label: 'View image' },
    { url: c.pdf, icon: 'document-text-outline', label: 'View PDF' },
  ].filter((l): l is { url: string; icon: string; label: string } => !!l.url);
  return (
    <View style={s.material}>
      {!!c.text && <Text style={s.materialText}>{c.text}</Text>}
      {links.map(l => (
        <TouchableOpacity
          key={l.icon}
          style={s.link}
          activeOpacity={0.6}
          onPress={() => openUrl(l.url)}
          accessibilityRole="link"
        >
          <VectorIcon iconSet="Ionicons" iconName={l.icon} size={16} color={SITE.teal700} />
          <Text style={s.linkText} numberOfLines={1}>
            {l.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const Actions = ({ name, onEdit, onClear }: { name: string; onEdit: () => void; onClear?: () => void }) => (
  <View style={s.actions}>
    <TouchableOpacity
      style={s.act}
      activeOpacity={0.7}
      hitSlop={4}
      onPress={onEdit}
      accessibilityRole="button"
      accessibilityLabel={`Set content of ${name}`}
    >
      <VectorIcon iconSet="Ionicons" iconName="create-outline" size={16} color={SITE.teal700} />
    </TouchableOpacity>
    {!!onClear && (
      <TouchableOpacity
        style={[s.act, s.actRose]}
        activeOpacity={0.7}
        hitSlop={4}
        onPress={onClear}
        accessibilityRole="button"
        accessibilityLabel={`Remove content of ${name}`}
      >
        <VectorIcon iconSet="Ionicons" iconName="trash-outline" size={16} color={ROSE} />
      </TouchableOpacity>
    )}
  </View>
);

const ChaptersSkeleton = ({ rows }: { rows: number }) => (
  <View style={look.scroll}>
    <ExamPart skeleton>
      {Array.from({ length: rows > 0 ? Math.min(rows, 10) : 5 }, (_, i) => (
        <View key={i} style={[s.chapter, i > 0 && examStyles.rowLine]}>
          <Skeleton width={34} height={34} radius={11} />
          <View style={s.skWords}>
            <Skeleton width="62%" height={14} />
            <Skeleton width="40%" height={11} />
          </View>
          <Skeleton width={34} height={34} radius={17} />
        </View>
      ))}
    </ExamPart>
  </View>
);

const NONE: CurriculumSelection = { standardId: null, sectionId: null, subjectId: null };

const AdminContentScreen = ({ navigation }: any) => {
  const [stats, setStats] = useState<ContentStats | null>(null);
  const [sel, setSel] = useState<CurriculumSelection>(NONE);
  // null until the picked subject's chapters have come.
  const [chapters, setChapters] = useState<ContentChapter[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<number[]>([]);
  // Whether there is a list on screen, and the newest load: an older one's
  // answer, for a subject picked before, is dropped.
  const shown = useRef(false);
  shown.current = chapters !== null;
  const newest = useRef(0);

  const loadStats = useCallback(async () => { try { setStats(await getContentStats()); } catch {} }, []);
  const loadList = useCallback(async () => {
    const mine = ++newest.current;
    setError(null);
    if (!sel.standardId || !sel.subjectId) { setChapters(null); return; }
    try {
      const list = await getContent({ standard_id: sel.standardId, section_id: sel.sectionId, subject_id: sel.subjectId });
      if (mine === newest.current) setChapters(list);
    } catch (e) {
      if (mine !== newest.current) return;
      const message = apiErr(e, 'Could not load content.');
      // A failed refresh keeps the list there was.
      if (shown.current) AppAlert.alert('Error', message);
      else setError(message);
    }
  }, [sel]);

  useFocusEffect(useCallback(() => { loadStats(); loadList(); }, [loadStats, loadList]));
  const { refreshing, onRefresh } = useRefresh(async () => { await Promise.all([loadStats(), loadList()]); });

  // Another class, section or subject: the chapters of the last one go at once.
  const pick = useCallback((next: CurriculumSelection) => {
    shown.current = false;
    setChapters(null);
    setExpanded([]);
    setSel(next);
  }, []);

  const toggle = (id: number) => setExpanded(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]));

  const editContent = (type: 'chapter' | 'topic', id: number, name: string, existing?: ContentData) =>
    navigation.navigate('AdminContentForm', { targetType: type, targetId: id, name, existing });

  const clear = (type: 'chapter' | 'topic', id: number, name: string) =>
    AppAlert.alert('Remove Content', `Remove all content from "${name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => {
        try { await clearContent(type, id); await Promise.all([loadStats(), loadList()]); }
        catch (e) { AppAlert.alert('Error', apiErr(e, 'Could not remove.')); }
      } },
    ]);

  const picked = !!sel.standardId && !!sel.subjectId;

  const content = () => {
    if (picked && error && chapters === null) return <SubjectsError message={error} onRetry={loadList} />;
    if (picked && (chapters === null || refreshing)) return <ChaptersSkeleton rows={chapters?.length ?? 0} />;

    const list = chapters ?? [];
    return (
      <ScrollView
        style={look.fill}
        contentContainerStyle={[look.scroll, list.length === 0 && look.scrollEmpty]}
        showsVerticalScrollIndicator={false}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {!picked ? (
          <DocNoData
            icon="library-outline"
            title="Pick a class and subject"
            subtitle="Select a class and subject to manage content."
          />
        ) : list.length === 0 ? (
          <DocNoData
            icon="albums-outline"
            title="No chapters found"
            subtitle="Add this subject's chapters on the Syllabus screen first."
          />
        ) : (
          <ExamPart skeleton={false}>
            {list.map((c, i) => {
              const open = expanded.includes(c.id);
              // With no topics and nothing of its own there is nothing to open onto.
              const canOpen = c.has_content || c.topics.length > 0;
              return (
                <View key={c.id} style={i > 0 && examStyles.rowLine}>
                  <View style={s.chapter}>
                    <TouchableOpacity
                      style={s.chapterMain}
                      activeOpacity={0.7}
                      onPress={() => toggle(c.id)}
                      disabled={!canOpen}
                      accessibilityRole="button"
                      accessibilityState={{ expanded: open }}
                    >
                      <NumberTile n={i + 1} skeleton={false} />
                      <View style={look.fill}>
                        <Text style={s.chapterName}>{quietCaps(c.name)}</Text>
                        <Text style={look.meta}>
                          <Text style={c.has_content && s.has}>{c.has_content ? 'Has content' : 'No content'}</Text>
                          {` · ${plural(c.topics.length, 'topic')}`}
                        </Text>
                      </View>
                      {canOpen && (
                        <VectorIcon
                          iconSet="Ionicons"
                          iconName={open ? 'chevron-up' : 'chevron-down'}
                          size={17}
                          color={SITE.hint}
                        />
                      )}
                    </TouchableOpacity>
                    <Actions
                      name={c.name}
                      onEdit={() => editContent('chapter', c.id, c.name, c.content)}
                      onClear={c.has_content ? () => clear('chapter', c.id, c.name) : undefined}
                    />
                  </View>

                  {open && canOpen && (
                    <View style={s.inside}>
                      {c.has_content && <Material c={c.content} />}
                      {c.topics.map((t, j) => (
                        <View key={t.id} style={[s.topic, (j > 0 || c.has_content) && examStyles.rowLine]}>
                          <View style={s.topicHead}>
                            <Text style={s.topicName}>{quietCaps(t.name)}</Text>
                            <Actions
                              name={t.name}
                              onEdit={() => editContent('topic', t.id, t.name, t.content)}
                              onClear={t.has_content ? () => clear('topic', t.id, t.name) : undefined}
                            />
                          </View>
                          {t.has_content && <Material c={t.content} />}
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              );
            })}
          </ExamPart>
        )}
      </ScrollView>
    );
  };

  return (
    <SitePage>
      <AttendanceHeader
        title="Content"
        onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('PanelHome'))}
      />
      <TotalsCard
        items={[
          { label: 'Chapters', value: stats?.chapters },
          { label: 'Topics', value: stats?.topics },
          { label: 'With content', value: stats?.with_content },
        ]}
      />
      <AdminCurriculumFilter onChange={pick} />
      {content()}
    </SitePage>
  );
};

export default AdminContentScreen;

const s = StyleSheet.create({
  chapter: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  chapterMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  chapterName: { fontSize: 15, lineHeight: 21, fontWeight: '500', color: SITE.ink },
  has: { fontWeight: '600', color: SITE.teal700 },
  skWords: { flex: 1, gap: 8 },

  actions: { flexDirection: 'row', gap: 6 },
  act: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  actRose: { backgroundColor: '#fdeef1' },

  // Under the chapter's name: past the number and its gap
  inside: { paddingLeft: 46, paddingBottom: 8 },
  topic: { paddingVertical: 8 },
  topicHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  topicName: { flex: 1, fontSize: 14, lineHeight: 20, color: SITE.ink },

  material: { gap: 2, paddingBottom: 8 },
  materialText: { fontSize: 13.5, lineHeight: 20, color: SITE.text },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 },
  linkText: { flexShrink: 1, fontSize: 13.5, lineHeight: 19, fontWeight: '500', color: SITE.teal700 },
});
