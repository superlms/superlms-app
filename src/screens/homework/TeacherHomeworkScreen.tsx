import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useFocusLoad } from '../../hooks/useRefresh';
import { BarSpace } from '../../components/FloatingBar';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { SITE, SitePage } from '../more/siteLook';
import AttachmentPreviewModal from '../announcement/AttachmentPreviewModal';
import {
  getTeacherHomework,
  deleteHomework,
  homeworkErrorMessage,
  type HomeworkItem,
} from '../../api/homeworkApi';
import { getTeacherClassesSubjects } from '../../api/marksApi';
import { DayCard, HomeworkCard, HomeworkDays, HomeworkNote } from './homeworkLook';
import {
  HOMEWORK_DAYS,
  SkeletonList,
  canChangeHomework,
  dayTitle,
  homeworkToDraw,
  shortPeriod,
  tasks,
  todayKey,
  useLastHomework,
} from './homeworkUi';
import { AppAlert } from '../../components/AppDialog';

const TITLE = 'Homework';

const TeacherHomeworkScreen = ({ navigation }: any) => {
  const [items, setItems] = useState<HomeworkItem[]>([]);
  const [loading, setLoading] = useState(true);
  // The list on screen came from the school, not a failed load.
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noSubjects, setNoSubjects] = useState(false);
  const [selected, setSelected] = useState(todayKey);
  const [preview, setPreview] = useState<string | null>(null);
  const [last, rememberLast] = useLastHomework('teacher');

  // The skeleton shows on the first load, on a pull to refresh and on "Try
  // again"; coming back from Add updates the list in place.
  const load = useCallback(async (showSkeleton = false) => {
    if (showSkeleton) setLoading(true);
    setError(null);
    try {
      const [res, subs] = await Promise.all([
        getTeacherHomework(HOMEWORK_DAYS),
        getTeacherClassesSubjects().catch(() => []),
      ]);
      const list = res?.homeworks ?? [];
      const none = (subs?.length ?? 0) === 0;
      setItems(list);
      setNoSubjects(none);
      setLoaded(true);
      rememberLast({ items: list, noSubjects: none });
    } catch (e: any) {
      console.log('[getTeacherHomework] Error:', e?.response?.status, e?.message);
      setError(homeworkErrorMessage(e));
      setItems([]);
      setLoaded(false);
    } finally {
      setLoading(false);
    }
  }, [rememberLast]);

  const reload = useCallback(() => load(true), [load]);

  // Refetch whenever the screen gains focus (e.g. returning from Add).
  useFocusLoad(load);

  const confirmDelete = (hw: HomeworkItem) => {
    // The list may have stayed open past midnight.
    if (!canChangeHomework(hw)) {
      AppAlert.alert('Deleting has closed', 'Homework can only be deleted on the day it was set.');
      return;
    }
    AppAlert.alert('Delete homework', `Remove "${hw.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteHomework(hw.id);
            setItems(prev => prev.filter(h => h.id !== hw.id));
          } catch (e: any) {
            AppAlert.alert('Error', homeworkErrorMessage(e));
          }
        },
      },
    ]);
  };

  const marked = useMemo(
    () => new Set(items.map(h => h.assigned_date).filter(Boolean) as string[]),
    [items],
  );

  // While it loads, the page is drawn as a skeleton from the homework it shows
  // — and, before the first load, from whether there were subjects last time.
  const shown = loading ? homeworkToDraw(loaded, items, last, selected) : items;
  const dayItems = shown.filter(h => h.assigned_date === selected);
  const noSubjectsShown = loading && !loaded ? !!last?.noSubjects : noSubjects;

  // "10th (A)" — the section as its last letter.
  const classOf = (hw: HomeworkItem) => {
    const letter = hw.section?.trim().slice(-1).toUpperCase();
    return [hw.standard, letter && `(${letter})`].filter(Boolean).join(' ');
  };

  // Homework is only ever set for today, so Add is there only on today's page.
  const canAdd = !noSubjectsShown && !error && selected === todayKey();

  const add = () => navigation.navigate('AddHomework');

  // Asked again at the tap: the list may have stayed open past midnight.
  const edit = (hw: HomeworkItem) =>
    canChangeHomework(hw)
      ? navigation.navigate('AddHomework', { homework: hw })
      : AppAlert.alert('Editing has closed', 'Homework can only be edited on the day it was set.');

  // A card held for two seconds.
  const askChange = (hw: HomeworkItem) =>
    AppAlert.alert(
      hw.title,
      'Would you like to edit or delete this homework?',
      [
        { text: 'Edit', onPress: () => edit(hw) },
        { text: 'Delete', style: 'destructive', onPress: () => confirmDelete(hw) },
        { text: 'Cancel', style: 'cancel' },
      ],
      { cancelable: true },
    );

  const noSubjectsNote = (skeleton: boolean) => (
    <HomeworkNote
      icon="book-outline"
      title="No subject assigned"
      text="No classes or subjects are assigned to you in the timetable yet."
      skeleton={skeleton}
    />
  );

  // The chosen day — what was set, then its homework, or that there is none.
  const page = (skeleton: boolean) =>
    dayItems.length === 0 ? (
      <HomeworkNote
        icon="create-outline"
        kicker={dayTitle(selected)}
        title="No homework"
        text={selected === todayKey() ? 'You have not set any for today yet.' : 'Nothing was set on this day.'}
        action={selected === todayKey() ? 'Add homework' : undefined}
        onAction={add}
        skeleton={skeleton}
      />
    ) : (
      <>
        <DayCard day={selected} line={`${tasks(dayItems.length)} set`} total={dayItems.length} skeleton={skeleton} />
        {dayItems.map(hw => (
          <HomeworkCard
            key={hw.id}
            hw={hw}
            who={classOf(hw)}
            period={shortPeriod(hw)}
            onPreviewImage={setPreview}
            skeleton={skeleton}
            // Once its day is over, a homework can only be read.
            onHold={canChangeHomework(hw) ? () => askChange(hw) : undefined}
          />
        ))}
      </>
    );

  return (
    <SitePage>
      <AttendanceHeader
        title={TITLE}
        onBack={() => navigation.goBack()}
        right={canAdd ? { icon: 'add', size: 22, label: 'Add homework', onPress: add } : undefined}
      />

      {noSubjectsShown && !error ? (
        loading ? (
          <SkeletonList bare>
            <View style={[s.list, s.lone]}>{noSubjectsNote(true)}</View>
          </SkeletonList>
        ) : (
          <ScrollView
            contentContainerStyle={[s.list, s.lone]}
            refreshControl={<AppRefreshControl refreshing={false} onRefresh={reload} />}
          >
            {noSubjectsNote(false)}
            <BarSpace />
          </ScrollView>
        )
      ) : (
        <>
          <HomeworkDays selected={selected} onSelect={setSelected} marked={marked} />

          {loading ? (
            <SkeletonList bare>
              <View style={s.list}>{page(true)}</View>
            </SkeletonList>
          ) : error && items.length === 0 ? (
            <View style={s.list}>
              <HomeworkNote icon="cloud-offline-outline" title="Could not load" text={error} action="Try again" onAction={reload} />
            </View>
          ) : (
            <ScrollView
              style={s.fill}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={s.list}
              // The skeleton stands in for the spinner.
              refreshControl={<AppRefreshControl refreshing={false} onRefresh={reload} />}
            >
              {page(false)}
              <BarSpace />
            </ScrollView>
          )}
        </>
      )}

      <AttachmentPreviewModal
        visible={!!preview}
        accentColor={SITE.teal}
        imageUrl={preview ?? undefined}
        onClose={() => setPreview(null)}
      />
    </SitePage>
  );
};

export default TeacherHomeworkScreen;

const s = StyleSheet.create({
  fill: { flex: 1 },
  list: { paddingHorizontal: 16, paddingBottom: 32, gap: 14 },
  lone: { paddingTop: 14 },
});
