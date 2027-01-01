import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import { AppAlert } from '../../components/AppDialog';
import { useFocusLoad, useRefresh } from '../../hooks/useRefresh';
import { quietCaps } from '../../utils/quietCaps';
import { apiErr } from '../../utils/filePickers';
import { getAcademicLookups, LookupClass } from '../../api/adminStandardApi';
import { getCurriculumSubjects, CurriculumSubject } from '../../api/adminCurriculumApi';
import {
  OutlineChapter,
  SyllabusOutline,
  SyllabusStats,
  deleteChapter,
  getSyllabusOutline,
} from '../../api/adminSyllabusApi';
import type { SyllabusChapter } from '../../api/contentApi';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { DocNoData } from '../more/docUi';
import { SITE, SitePage } from '../more/siteLook';
import { useChapters } from '../subjects/useChapters';
import { ChapterActions, ChapterOutline } from '../subjects/chapterOutline';
import { confirmDestructive, OptionSheet } from './adminFormUi';
import { PickPill, PickPills } from './curriculumLook';
import type { CurriculumSelection } from './AdminCurriculumFilter';

/**
 * The school's Syllabus in the website's look, as the admin panel keeps it and
 * a teacher's Manage Syllabus draws it. A class, a section (or all of them) and a subject the
 * class is taught are picked from the pills; the subject then opens as its
 * outline — every chapter it has, in order. The syllabus has no topics (the
 * user's ask of 8 Oct 2026): a chapter opens onto Edit chapter and Delete only.
 *
 * The + in the header opens the subject's chapters as one set to add to,
 * rename, reorder or take off, as the panel's chapter manager does; a chapter
 * is edited on its own or removed from its row.
 */

const TITLE = 'Syllabus';

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// The outline as the shared chapter rows read it.
const asChapters = (list: OutlineChapter[]): SyllabusChapter[] =>
  list.map(c => ({
    id: c.id,
    name: c.name,
    description: c.description,
    order: c.order,
    topics: c.topics.map(t => ({ id: t.id, name: t.name, order: t.order })),
  }));

const AdminSyllabusScreen = ({ navigation }: any) => {
  const [classes, setClasses] = useState<LookupClass[]>([]);
  const [subjects, setSubjects] = useState<CurriculumSubject[]>([]);
  const [standardId, setStandardId] = useState<number | null>(null);
  const [sectionId, setSectionId] = useState<number | null>(null);
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [sheet, setSheet] = useState<null | 'class' | 'section' | 'subject'>(null);
  const [stats, setStats] = useState<SyllabusStats | null>(null);
  const [subject, setSubject] = useState<SyllabusOutline['subject']>(null);
  const [raw, setRaw] = useState<OutlineChapter[]>([]);
  const [busyId, setBusyId] = useState<number | null>(null);
  // What is picked now; each pick puts a new one here, before it loads.
  const pickedRef = useRef<{ standardId: number | null; sectionId: number | null; subjectId: number | null }>({
    standardId: null,
    sectionId: null,
    subjectId: null,
  });

  useEffect(() => {
    getAcademicLookups()
      .then(r => setClasses(r.classes ?? []))
      .catch(() => setClasses([]));
  }, []);

  const outline = useChapters(async () => {
    const p = pickedRef.current;
    const d = await getSyllabusOutline({ standard_id: p.standardId, section_id: p.sectionId, subject_id: p.subjectId });
    // Another subject was picked meanwhile: its own load fills the page.
    if (pickedRef.current === p) {
      setStats(d.stats);
      setSubject(d.subject);
      setRaw(d.chapters ?? []);
    }
    return asChapters(d.chapters ?? []);
  });
  const { refreshing, onRefresh } = useRefresh(outline.load);

  // Back from a manager, the outline shows what was saved.
  useFocusLoad(outline.load);

  const reload = useCallback(() => {
    outline.setChapters(null);
    outline.load();
  }, [outline]);

  const cls = classes.find(c => c.id === standardId) ?? null;
  const sec = cls?.sections.find(x => x.id === sectionId) ?? null;
  const sub = subjects.find(x => x.id === subjectId) ?? null;
  const picked = !!standardId && !!subjectId;

  const loadSubjects = async (std: number, section: number | null) => {
    // Only for the class and section still picked when they come.
    const still = () => pickedRef.current.standardId === std && pickedRef.current.sectionId === section;
    try {
      const list = await getCurriculumSubjects(std, section);
      if (still()) setSubjects(list);
    } catch {
      if (still()) setSubjects([]);
    }
  };

  const pickClass = (id: number) => {
    setStandardId(id);
    setSectionId(null);
    setSubjectId(null);
    setSubjects([]);
    pickedRef.current = { standardId: id, sectionId: null, subjectId: null };
    loadSubjects(id, null);
    reload();
  };

  const pickSection = (id: number | null) => {
    setSectionId(id);
    setSubjectId(null);
    setSubjects([]);
    pickedRef.current = { standardId, sectionId: id, subjectId: null };
    if (standardId) loadSubjects(standardId, id);
    reload();
  };

  const pickSubject = (id: number) => {
    setSubjectId(id);
    pickedRef.current = { standardId, sectionId, subjectId: id };
    reload();
  };

  const sel: CurriculumSelection = {
    standardId,
    sectionId,
    subjectId,
    standardName: cls?.name,
    sectionName: sec?.name,
    subjectName: subject?.name ?? sub?.name,
  };

  // The + in the header: the subject's chapters as one set, as the panel's manager opens them.
  const manageChapters = () => {
    if (!picked) return AppAlert.alert('Select subject', 'Pick a class and subject first.');
    navigation.navigate('AdminSyllabusChapterForm', { sel, chapters: raw });
  };

  const editChapter = (chapterId: number) => {
    const c = raw.find(x => x.id === chapterId);
    if (c) navigation.navigate('AdminSyllabusChapterForm', { chapter: c });
  };

  const removeChapter = (c: SyllabusChapter) =>
    confirmDestructive('Delete chapter?', `"${quietCaps(c.name)}" and its topics will be removed.`, 'Delete', async () => {
      setBusyId(c.id);
      try {
        await deleteChapter(c.id);
        await outline.load();
      } catch (e) {
        AppAlert.alert('Not deleted', apiErr(e, 'Could not delete this chapter.'));
      } finally {
        setBusyId(null);
      }
    });

  const statLine = stats
    ? [plural(stats.standards, 'class', 'classes'), plural(stats.subjects, 'subject'), plural(stats.chapters, 'chapter')].join(' · ')
    : null;

  return (
    <SitePage>
      <AttendanceHeader
        title={TITLE}
        onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('PanelHome'))}
        right={{ icon: 'add', size: 21, label: 'Add chapters', onPress: manageChapters }}
      />

      <PickPills>
        <PickPill label={cls ? cls.name : 'Class'} active={!!cls} onPress={() => setSheet('class')} />
        {!!cls && cls.sections.length > 0 && (
          <PickPill label={sec ? `Section ${sec.name}` : 'All sections'} active={!!sec} onPress={() => setSheet('section')} />
        )}
        {!!cls && <PickPill label={sub ? sub.name : 'Subject'} active={!!sub} onPress={() => setSheet('subject')} />}
      </PickPills>
      {!!statLine && <Text style={s.stats}>{statLine}</Text>}

      {!picked ? (
        <DocNoData icon="library-outline" title="Pick a class and subject" subtitle="Its chapters show here, to add to and change." />
      ) : outline.chapters !== null && !subject ? (
        <DocNoData icon="library-outline" title="Not taught here" subtitle="This subject isn't taught in the class or section picked." />
      ) : (
        <ChapterOutline
          outline={outline}
          title={subject?.name ?? sub?.name ?? ''}
          subtitle={[cls?.name, sec ? `Section ${sec.name}` : null].filter(Boolean).join(' · ') || null}
          image={subject?.image}
          refreshing={refreshing}
          onRefresh={onRefresh}
          emptyChapters={{ title: 'No chapters yet', subtitle: 'Add them with + above.' }}
          // Every chapter opens here — onto its own Edit and Delete; no topics.
          hideTopics
          chapterExpandable={() => true}
          renderTrailing={c => (busyId === c.id ? <ActivityIndicator size="small" color={SITE.teal} /> : undefined)}
          renderTopics={chapter => (
            <ChapterActions
              disabled={busyId === chapter.id}
              onEdit={() => editChapter(chapter.id)}
              onDelete={() => removeChapter(chapter)}
            />
          )}
        />
      )}

      <OptionSheet
        visible={sheet === 'class'}
        title="Class"
        options={classes.map(c => ({ key: String(c.id), label: c.name }))}
        selected={cls ? [String(cls.id)] : []}
        onPick={k => {
          setSheet(null);
          pickClass(Number(k));
        }}
        onClose={() => setSheet(null)}
        emptyText="No classes yet."
      />
      <OptionSheet
        visible={sheet === 'section'}
        title="Section"
        options={[{ key: '', label: 'All sections' }, ...(cls?.sections ?? []).map(x => ({ key: String(x.id), label: `Section ${x.name}` }))]}
        selected={[sec ? String(sec.id) : '']}
        onPick={k => {
          setSheet(null);
          pickSection(k ? Number(k) : null);
        }}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === 'subject'}
        title="Subject"
        options={subjects.map(x => ({ key: String(x.id), label: x.name }))}
        selected={sub ? [String(sub.id)] : []}
        onPick={k => {
          setSheet(null);
          pickSubject(Number(k));
        }}
        onClose={() => setSheet(null)}
        emptyText="No subjects are taught here yet."
      />
    </SitePage>
  );
};

export default AdminSyllabusScreen;

const s = StyleSheet.create({
  stats: { paddingHorizontal: 20, paddingTop: 10, fontSize: 12.5, lineHeight: 17, color: SITE.muted },
});
