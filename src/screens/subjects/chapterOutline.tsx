import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { useLastLoaded } from '../../hooks/useLastLoaded';
import { quietCaps } from '../../utils/quietCaps';
import type { SyllabusChapter } from '../../api/contentApi';
import { AttendanceHeader, type HeaderButton } from '../attendance/attendanceLook';
import { ExamPart, NumberTile, examStyles } from '../exam/examLook';
import { Words } from '../exam/examUi';
import { DocNoData } from '../more/docUi';
import { SITE, SitePage } from '../more/siteLook';
import { SubjectIcon } from './subjectIcon';
import { SubjectsError, subjectStyles as look } from './SubjectsScreen';
import { plural, syllabusDone } from './subjectsUi';
import { useChapters, type ChaptersState } from './useChapters';

/**
 * A subject's chapters as a page in the website's look, as View Syllabus is —
 * shared by Syllabus, Manage Syllabus, Study Content and the admin's Syllabus.
 *
 * The subject's icon, its name and how much it holds in one card, then the
 * chapters numbered in another, a line between them. A chapter opens to show
 * its topics, or whatever the screen puts there.
 */

// ── Topic ────────────────────────────────────────────────────────────────────
//   1.2   Newton's Laws                                   (right)
export const TopicLine = ({
  label,
  name,
  muted,
  right,
  onPress,
  first,
  skeleton = false,
}: {
  label: string;
  name: string;
  muted?: boolean;
  right?: React.ReactNode;
  onPress?: () => void;
  /** No line over the first one. */
  first?: boolean;
  /** The number and name as bars as long as their words; nothing to press. */
  skeleton?: boolean;
}) => (
  <TouchableOpacity
    style={[s.topic, !first && examStyles.rowLine]}
    activeOpacity={0.7}
    onPress={onPress}
    disabled={!onPress || skeleton}
    accessibilityRole={onPress ? 'button' : undefined}
  >
    <View style={s.topicNo}>
      <Words skeleton={skeleton} style={s.topicNoText}>
        {label}
      </Words>
    </View>
    <View style={look.fill}>
      <Words skeleton={skeleton} style={[s.topicName, muted && s.topicMuted]}>
        {quietCaps(name)}
      </Words>
    </View>
    {right}
  </TouchableOpacity>
);

// ── Chapter ──────────────────────────────────────────────────────────────────
//  [1]  Motion and Laws                                   ⌄
//       3 topics
//       Introduction to Motion · Newton's Laws · Friction
const ChapterLine = ({
  number,
  chapter,
  open,
  onToggle,
  expandable,
  trailing,
  showDescription,
  hideTopics,
  skeleton,
  children,
}: {
  number: number;
  chapter: SyllabusChapter;
  open: boolean;
  onToggle: () => void;
  /** Defaults to "has topics": a chapter with nothing in it does not offer to open. */
  expandable?: boolean;
  /** Replaces the chevron — a spinner while the chapter is being changed. */
  trailing?: React.ReactNode;
  showDescription?: boolean;
  hideTopics?: boolean;
  skeleton: boolean;
  /** What the chapter opens onto; its topics on one line, dot-separated, by default. */
  children?: React.ReactNode;
}) => {
  const count = chapter.topics.length;
  const canOpen = expandable ?? (!hideTopics && count > 0);

  return (
    <View style={number > 1 && examStyles.rowLine}>
      <TouchableOpacity
        style={s.chapter}
        activeOpacity={0.7}
        onPress={onToggle}
        disabled={!canOpen || skeleton}
        accessibilityRole={canOpen ? 'button' : undefined}
        accessibilityState={canOpen ? { expanded: open } : undefined}
      >
        <NumberTile n={number} skeleton={skeleton} />
        <View style={s.chapterText}>
          <Words skeleton={skeleton} style={s.chapterName}>
            {quietCaps(chapter.name)}
          </Words>
          {showDescription && !!chapter.description && (
            <Words skeleton={skeleton} style={look.meta} numberOfLines={open ? undefined : 1}>
              {chapter.description}
            </Words>
          )}
          {!hideTopics && (
            <Words skeleton={skeleton} style={look.meta}>
              {count > 0 ? plural(count, 'topic') : 'No topics yet'}
            </Words>
          )}
        </View>
        {!skeleton &&
          (trailing ??
            (canOpen && (
              <VectorIcon iconSet="Ionicons" iconName={open ? 'chevron-up' : 'chevron-down'} size={17} color={SITE.hint} />
            )))}
      </TouchableOpacity>

      {open && canOpen && (
        <View style={s.topics}>
          {children ??
            (!hideTopics && (
              <Words skeleton={skeleton} style={examStyles.text}>
                {chapter.topics.map(topic => quietCaps(topic.name)).join('  ·  ')}
              </Words>
            ))}
        </View>
      )}
    </View>
  );
};

// ── Loading ──────────────────────────────────────────────────────────────────
// Ordinary chapters, for a page that has nothing of its own to draw yet.
const SAMPLE: SyllabusChapter[] = ['Introduction', 'Basic Concepts', 'Working with Examples', 'Applications', 'Revision'].map(
  (name, i) => ({ id: -(i + 1), name, description: null, order: i + 1, topics: [] }),
);

/**
 * What a chapter keeps for the next load's skeleton: names and order, and for
 * each topic only which kinds of material it has — not the material itself.
 */
const keepChapters = (chapters: SyllabusChapter[]): SyllabusChapter[] =>
  chapters.map(c => ({
    id: c.id,
    name: c.name,
    description: null,
    subjectId: c.subjectId,
    order: c.order,
    completed: c.completed,
    topics: c.topics.map(t => ({
      id: t.id,
      name: t.name,
      order: t.order,
      content: t.content?.trim() ? '·' : null,
      imageUrl: t.imageUrl ? '·' : null,
      pdfUrl: t.pdfUrl ? '·' : null,
      link: t.link?.trim() ? '·' : null,
    })),
  }));

// "10th A · 6 chapters · 24 topics · 3 with material"
const sizeLine = (
  chapters: SyllabusChapter[],
  subtitle?: string | null,
  summaryExtra?: (chapters: SyllabusChapter[]) => string | null,
  hideTopics?: boolean,
) => {
  const topicCount = chapters.reduce((sum, c) => sum + c.topics.length, 0);
  return [
    subtitle,
    chapters.length === 0 ? 'No chapters yet' : plural(chapters.length, 'chapter'),
    chapters.length > 0 && !hideTopics ? plural(topicCount, 'topic') : null,
    chapters.length > 0 ? summaryExtra?.(chapters) : null,
  ]
    .filter(Boolean)
    .join(' · ');
};

// ── How much of the syllabus is complete ─────────────────────────────────────
//   2 of 4 chapters complete                              50%
//   ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬──────────────────────────────
const SyllabusProgress = ({ chapters, skeleton }: { chapters: SyllabusChapter[]; skeleton: boolean }) => {
  const { done, total, pct } = syllabusDone(chapters);
  return (
    <View style={s.progress}>
      <View style={s.progressLine}>
        <View style={look.fill}>
          <Words skeleton={skeleton} style={s.progressText}>
            {`${done} of ${plural(total, 'chapter')} complete`}
          </Words>
        </View>
        <Words skeleton={skeleton} style={[look.pct, done === 0 && look.pctNone]}>
          {`${pct}%`}
        </Words>
      </View>
      {skeleton ? (
        <Skeleton width="100%" height={8} radius={4} />
      ) : (
        <View style={[look.barBg, look.barThick]}>
          <View style={[look.barFill, { width: `${pct}%` }]} />
        </View>
      )}
    </View>
  );
};

// ── The page ─────────────────────────────────────────────────────────────────
export interface ChapterOutlineProps {
  outline: ChaptersState;
  /** The subject's name. */
  title: string;
  /** Said ahead of the counts — the class, on a teacher's screens. */
  subtitle?: string | null;
  image?: string | null;
  refreshing: boolean;
  onRefresh: () => void;
  emptyChapters: { title: string; subtitle: string };
  /** One more thing to say after the counts, e.g. how much has material. */
  summaryExtra?: (chapters: SyllabusChapter[]) => string | null;
  /** What an open chapter shows; its topics as plain lines by default. `skeleton` while drawn loading. */
  renderTopics?: (chapter: SyllabusChapter, number: number, skeleton?: boolean) => React.ReactNode;
  chapterExpandable?: (chapter: SyllabusChapter) => boolean;
  renderTrailing?: (chapter: SyllabusChapter, outline: ChaptersState) => React.ReactNode;
  /** Chapter descriptions under their names — only where the syllabus is edited. */
  showDescriptions?: boolean;
  /** The syllabus without topics (its screens): chapters only, no topic counts. Content keeps them. */
  hideTopics?: boolean;
  /** Under the subject, how much of it is marked complete. */
  progress?: boolean;
  /**
   * The chapters to draw as the skeleton while loading, those left open drawn
   * open (OutlineScreen's `keep`). Without, those on screen or ordinary ones,
   * all closed.
   */
  drawn?: SyllabusChapter[];
}

export const ChapterOutline = ({
  outline,
  title,
  subtitle,
  image,
  refreshing,
  onRefresh,
  emptyChapters,
  summaryExtra,
  renderTopics,
  chapterExpandable,
  renderTrailing,
  showDescriptions,
  hideTopics,
  progress,
  drawn,
}: ChapterOutlineProps) => {
  const { chapters, error, load, openIds, toggle } = outline;

  if (chapters === null && error) {
    return <SubjectsError message={error} onRetry={load} />;
  }

  // The first load and a pull to refresh show the skeleton; coming back to the
  // page refetches quietly, without blanking it.
  const skeleton = chapters === null || refreshing;
  const list = skeleton ? drawn ?? chapters ?? SAMPLE : chapters;

  return (
    <ScrollView
      style={look.fill}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[look.scroll, list.length === 0 && look.scrollEmpty]}
      // The skeleton stands in for the spinner.
      refreshControl={<AppRefreshControl refreshing={false} onRefresh={onRefresh} />}
    >
      {/* The subject, and how much of it there is */}
      <View style={[look.card, look.summary]}>
        <View style={s.head}>
          {skeleton ? <Skeleton width={48} height={48} radius={10} /> : <SubjectIcon image={image} size={48} />}
          <View style={s.headText}>
            {/* The subject's name as the school typed it in the admin panel */}
            <Words skeleton={skeleton} style={examStyles.title}>
              {title}
            </Words>
            <Words skeleton={skeleton} style={look.meta}>
              {sizeLine(list, subtitle, summaryExtra, hideTopics)}
            </Words>
          </View>
        </View>
        {progress && list.length > 0 && <SyllabusProgress chapters={list} skeleton={skeleton} />}
      </View>

      {list.length === 0 ? (
        <DocNoData
          icon="albums-outline"
          title={emptyChapters.title}
          subtitle={emptyChapters.subtitle}
          skeleton={skeleton}
        />
      ) : (
        <ExamPart skeleton={skeleton}>
          {list.map((chapter, i) => {
            const open = openIds.includes(chapter.id) && (!skeleton || !!drawn);
            return (
              <ChapterLine
                key={chapter.id}
                number={i + 1}
                chapter={chapter}
                open={open}
                onToggle={() => toggle(chapter.id)}
                expandable={chapterExpandable?.(chapter)}
                trailing={skeleton ? undefined : renderTrailing?.(chapter, outline)}
                showDescription={showDescriptions}
                hideTopics={hideTopics}
                skeleton={skeleton}
              >
                {open ? renderTopics?.(chapter, i + 1, skeleton) : undefined}
              </ChapterLine>
            );
          })}
        </ExamPart>
      )}
    </ScrollView>
  );
};

// ── A chapter's own actions, where the syllabus is edited ────────────────────
//   ( ✎ Edit chapter )  ( 🗑 Delete )
export const ChapterActions = ({
  onEdit,
  onDelete,
  disabled,
}: {
  onEdit: () => void;
  onDelete: () => void;
  disabled?: boolean;
}) => (
  <View style={s.actions}>
    <TouchableOpacity
      style={[s.action, disabled && s.actionOff]}
      activeOpacity={0.75}
      onPress={onEdit}
      disabled={disabled}
      accessibilityRole="button"
    >
      <VectorIcon iconSet="Ionicons" iconName="create-outline" size={15} color={SITE.teal700} />
      <Text style={s.actionText}>Edit chapter</Text>
    </TouchableOpacity>
    <TouchableOpacity
      style={[s.action, s.actionRose, disabled && s.actionOff]}
      activeOpacity={0.75}
      onPress={onDelete}
      disabled={disabled}
      accessibilityRole="button"
    >
      <VectorIcon iconSet="Ionicons" iconName="trash-outline" size={15} color={ROSE} />
      <Text style={[s.actionText, s.actionTextRose]}>Delete</Text>
    </TouchableOpacity>
  </View>
);

// ── A whole detail screen: header, then the page ─────────────────────────────
export const OutlineScreen = ({
  navigation,
  headerTitle,
  right,
  also,
  renderExtra,
  fetchChapters,
  keep,
  ...page
}: Omit<ChapterOutlineProps, 'outline' | 'refreshing' | 'onRefresh' | 'drawn'> & {
  navigation: any;
  headerTitle: string;
  right?: HeaderButton;
  also?: HeaderButton;
  /** Drawn after the page with its chapters to hand — e.g. a sheet that adds to them. */
  renderExtra?: (outline: ChaptersState) => React.ReactNode;
  fetchChapters: () => Promise<SyllabusChapter[]>;
  /**
   * Keep the chapters on this phone under `name` (keepChapters), and while the
   * page loads draw it from them — or from `sample` before its first load.
   */
  keep?: { name: string; sample: SyllabusChapter[] };
}) => {
  const outline = useChapters(fetchChapters);
  const { refreshing, onRefresh } = useRefresh(outline.load);
  const [last, remember] = useLastLoaded<SyllabusChapter[]>(keep?.name ?? null);

  useFocusLoad(outline.load);

  const keepName = keep?.name;
  useEffect(() => {
    if (keepName && outline.chapters) remember(keepChapters(outline.chapters));
  }, [keepName, outline.chapters, remember]);

  const drawn = keep ? outline.chapters ?? (Array.isArray(last) ? last : keep.sample) : undefined;

  return (
    <SitePage>
      <AttendanceHeader title={headerTitle} onBack={() => navigation.goBack()} right={right} also={also} />
      <ChapterOutline outline={outline} refreshing={refreshing} onRefresh={onRefresh} drawn={drawn} {...page} />
      {renderExtra?.(outline)}
    </SitePage>
  );
};

const ROSE = '#d02c4c';

const s = StyleSheet.create({
  // The subject
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  headText: { flex: 1, gap: 2 },
  progress: { marginTop: 16, gap: 8 },
  progressLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  progressText: { fontSize: 13.5, lineHeight: 18, fontWeight: '500', color: SITE.text },

  // The chapters
  chapter: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  chapterText: { flex: 1, gap: 1 },
  chapterName: { fontSize: 15, lineHeight: 21, fontWeight: '500', color: SITE.ink },
  // Under the chapter's name: past the number and its gap
  topics: { paddingLeft: 46, paddingBottom: 12 },

  topic: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  topicNo: { minWidth: 28 },
  topicNoText: { fontSize: 12.5, lineHeight: 20, fontWeight: '600', color: SITE.teal700 },
  topicName: { fontSize: 14, lineHeight: 20, color: SITE.ink },
  topicMuted: { color: SITE.muted },

  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  action: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: SITE.teal50,
  },
  actionRose: { backgroundColor: '#fdeef1' },
  actionOff: { opacity: 0.5 },
  actionText: { fontSize: 13, fontWeight: '600', color: SITE.teal700 },
  actionTextRose: { color: ROSE },
});
