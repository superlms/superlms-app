import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useFocusLoad } from '../../hooks/useRefresh';
import { BarSpace } from '../../components/FloatingBar';
import { quietCaps } from '../../utils/quietCaps';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { SITE, SitePage } from '../more/siteLook';
import AttachmentPreviewModal from '../announcement/AttachmentPreviewModal';
import {
  getStudentHomework,
  homeworkErrorMessage,
  markHomeworkComplete,
  type HomeworkItem,
} from '../../api/homeworkApi';
import { CompleteButton, DayCard, HomeworkCard, HomeworkDays, HomeworkNote, HomeworkSection } from './homeworkLook';
import {
  HOMEWORK_DAYS,
  SkeletonList,
  dayTitle,
  homeworkToDraw,
  periodLabel,
  tasks,
  todayKey,
  useLastHomework,
} from './homeworkUi';
import { AppAlert, AppDialog } from '../../components/AppDialog';

const TITLE = 'Homework';

// Completing homework used to be kept only on the device. Whatever is still
// there is sent to the school once, then forgotten. Returns the ids it sent.
const sendDeviceCompletions = async (studentId: number | undefined, list: HomeworkItem[]) => {
  const key = `homework_done_${studentId ?? 'me'}`;
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return [];
    const saved = JSON.parse(raw);
    const ids = (Array.isArray(saved) ? saved : []).filter((id: unknown) =>
      list.some(h => h.id === id && !h.is_completed),
    ) as number[];
    await Promise.all(ids.map(id => markHomeworkComplete(id)));
    await AsyncStorage.removeItem(key);
    return ids;
  } catch {
    // Kept for the next load.
    return [];
  }
};

const StudentHomeworkScreen = ({ navigation }: any) => {
  const [items, setItems] = useState<HomeworkItem[]>([]);
  const [loading, setLoading] = useState(true);
  // The list on screen came from the school, not a failed load.
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState(todayKey);
  const [last, rememberLast] = useLastHomework('student');

  const [confirm, setConfirm] = useState<HomeworkItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  // The skeleton shows on the first load, on a pull to refresh and on "Try
  // again"; coming back to the screen updates the list in place.
  const load = useCallback(async (showSkeleton = false) => {
    if (showSkeleton) setLoading(true);
    setError(null);
    try {
      const res = await getStudentHomework(HOMEWORK_DAYS);
      const list = res?.homeworks ?? [];
      const sent = await sendDeviceCompletions(res?.student_info?.id, list);
      const next = list.map(h => (sent.includes(h.id) ? { ...h, is_completed: true } : h));
      setItems(next);
      setLoaded(true);
      rememberLast({ items: next });
    } catch (e: any) {
      console.log('[getStudentHomework] Error:', e?.response?.status, e?.message);
      setError(homeworkErrorMessage(e));
      setItems([]);
      setLoaded(false);
    } finally {
      setLoading(false);
    }
  }, [rememberLast]);

  const reload = useCallback(() => load(true), [load]);

  useFocusLoad(load);

  // The school sees it on its Homework Status tab; here it moves to Completed.
  const markComplete = async () => {
    if (!confirm) return;
    const id = confirm.id;
    setSaving(true);
    try {
      await markHomeworkComplete(id);
      setItems(prev => prev.map(h => (h.id === id ? { ...h, is_completed: true } : h)));
      setConfirm(null);
    } catch (e: any) {
      setConfirm(null);
      AppAlert.alert('Could not mark complete', homeworkErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const marked = useMemo(
    () => new Set(items.map(h => h.assigned_date).filter(Boolean) as string[]),
    [items],
  );

  // While it loads, the page is drawn as a skeleton from the homework it shows.
  const shown = loading ? homeworkToDraw(loaded, items, last, selected) : items;
  const dayItems = shown.filter(h => h.assigned_date === selected);
  const pending = dayItems.filter(h => !h.is_completed);
  const completed = dayItems.filter(h => h.is_completed);

  // The chosen day — how it stands, then its homework, or that there is none.
  const page = (skeleton: boolean) =>
    dayItems.length === 0 ? (
      <HomeworkNote
        icon="create-outline"
        kicker={dayTitle(selected)}
        title="No homework"
        text={selected === todayKey() ? 'Nothing has been set for today.' : 'Nothing was set on this day.'}
        skeleton={skeleton}
      />
    ) : (
      <>
        <DayCard
          day={selected}
          line={`${completed.length} of ${tasks(dayItems.length)} completed`}
          done={completed.length}
          total={dayItems.length}
          skeleton={skeleton}
        />

        {pending.map(hw => (
          <HomeworkCard
            key={hw.id}
            hw={hw}
            who={hw.assigned_by}
            period={periodLabel(hw)}
            actions={<CompleteButton done={false} onPress={() => setConfirm(hw)} skeleton={skeleton} />}
            onPreviewImage={setPreview}
            skeleton={skeleton}
          />
        ))}

        {completed.length > 0 && (
          <>
            <HomeworkSection title="Completed" skeleton={skeleton} />
            {completed.map(hw => (
              <HomeworkCard
                key={hw.id}
                hw={hw}
                who={hw.assigned_by}
                period={periodLabel(hw)}
                actions={<CompleteButton done skeleton={skeleton} />}
                done
                onPreviewImage={setPreview}
                skeleton={skeleton}
              />
            ))}
          </>
        )}
      </>
    );

  return (
    <SitePage>
      <AttendanceHeader title={TITLE} onBack={() => navigation.goBack()} />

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

      {/* Image attachment */}
      <AttachmentPreviewModal
        visible={!!preview}
        accentColor={SITE.teal}
        imageUrl={preview ?? undefined}
        onClose={() => setPreview(null)}
      />

      {/* Marking complete */}
      <AppDialog
        visible={!!confirm}
        title="Mark this homework as complete?"
        message={`“${quietCaps(confirm?.title)}” moves to Completed.`}
        actions={[
          { text: 'Cancel', style: 'cancel', onPress: () => setConfirm(null) },
          { text: 'Mark complete', onPress: markComplete, loading: saving },
        ]}
        onRequestClose={() => setConfirm(null)}
      />
    </SitePage>
  );
};

export default StudentHomeworkScreen;

const s = StyleSheet.create({
  fill: { flex: 1 },
  list: { paddingHorizontal: 16, paddingBottom: 32, gap: 14 },
});
