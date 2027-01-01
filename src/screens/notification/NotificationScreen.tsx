import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, SectionList, StyleSheet } from 'react-native';
import { usePreventRemove } from '@react-navigation/native';
import AppRefreshControl from '../../components/AppRefreshControl';
import { AppDialog } from '../../components/AppDialog';
import { useNotifications, type NotificationItem } from '../../notifications';
import { navigateToScreen } from '../../navigation/navigationRef';
import { AnalyticsTabs } from '../analytics/analyticsLook';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { DocNoData } from '../more/docUi';
import { SitePage } from '../more/siteLook';
import { groupByDay, timeLabel } from './inboxUi';
import {
  NotificationBar,
  NotificationDay,
  NotificationRow,
  NotificationSkeleton,
  notificationStyles as look,
} from './notificationLook';

/**
 * The inbox every panel's bell opens, in the website's look: All / Unread /
 * Read as rounded tabs, then a card per day with a line between its rows.
 */

const TITLE = 'Notifications';

type ReadFilter = 'all' | 'unread' | 'read';
const READ_FILTERS: { key: ReadFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'read', label: 'Read' },
];

const NotificationScreen = ({ navigation }: any) => {
  const { items, ready, unreadCount, markRead, markAllRead, removeMany } = useNotifications();
  const [readFilter, setReadFilter] = useState<ReadFilter>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Totals for the All / Unread / Read selector.
  const readCounts = useMemo(() => {
    const unread = items.filter(i => !i.read).length;
    return { all: items.length, unread, read: items.length - unread };
  }, [items]);
  const tabs = READ_FILTERS.map(f => ({
    key: f.key,
    label: readCounts[f.key] > 0 ? `${f.label} ${readCounts[f.key]}` : f.label,
  }));
  const filtered = useMemo(
    () =>
      readFilter === 'all'
        ? items
        : items.filter(i => (readFilter === 'unread' ? !i.read : i.read)),
    [items, readFilter],
  );
  const sections = useMemo(() => groupByDay(filtered, i => i.createdAt), [filtered]);

  // Pulling to refresh brings the skeleton back for a moment. The inbox lives on
  // this device, so there is nothing to fetch yet (push-synced inboxes can hook
  // a real loader here); the pause is what shows it reloaded. The skeleton
  // stands in for the spinner, which is never turned on.
  const [reloading, setReloading] = useState(false);
  const reloadTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(reloadTimer.current), []);
  const reload = useCallback(() => {
    setSelectedIds([]);
    setReloading(true);
    clearTimeout(reloadTimer.current);
    reloadTimer.current = setTimeout(() => setReloading(false), 600);
  }, []);

  const selectionMode = selectedIds.length > 0;
  // Selecting everything means everything currently on screen, not the whole
  // inbox — a filter is on screen for a reason.
  const allSelected = filtered.length > 0 && selectedIds.length === filtered.length;

  const toggleSelect = (id: string) =>
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));

  const clearSelection = () => setSelectedIds([]);

  // While rows are picked, going back — the header arrow, Android's back
  // button or a swipe — only lets go of the selection.
  usePreventRemove(selectionMode, () => clearSelection());

  const toggleSelectAll = () =>
    setSelectedIds(allSelected ? [] : filtered.map(i => i.id));

  const chooseReadFilter = (f: ReadFilter) => {
    setReadFilter(f);
    clearSelection();
  };

  const deleteSelected = () => {
    removeMany(selectedIds);
    setSelectedIds([]);
    setConfirmDelete(false);
  };

  const open = (item: NotificationItem) => {
    markRead(item.id);
    const data = item.data as { screen?: string; params?: Record<string, any> } | undefined;
    if (data?.screen) navigateToScreen(data.screen, data.params);
  };

  return (
    <SitePage>
      <AttendanceHeader
        title={selectionMode ? `${selectedIds.length} selected` : TITLE}
        onBack={() => (selectionMode ? clearSelection() : navigation.goBack())}
        right={
          selectionMode
            ? { icon: 'trash-outline', size: 18, label: 'Delete selected', onPress: () => setConfirmDelete(true) }
            : undefined
        }
      />
      <AnalyticsTabs tabs={tabs} active={readFilter} onChange={chooseReadFilter} />

      {!ready || reloading ? (
        // The saved inbox is still being read off the device, or was pulled to refresh
        <NotificationSkeleton />
      ) : (
        /* While picking, a tap on any empty part of the screen lets go of the
           selection; rows and links keep their own taps. */
        <Pressable
          style={s.fill}
          accessible={false}
          disabled={!selectionMode}
          onPress={clearSelection}
        >
          {selectionMode ? (
            <NotificationBar
              text={`${selectedIds.length} of ${filtered.length} selected`}
              action={allSelected ? 'Clear all' : 'Select all'}
              onAction={toggleSelectAll}
            />
          ) : unreadCount > 0 ? (
            <NotificationBar text={`${unreadCount} unread`} action="Mark all read" onAction={markAllRead} />
          ) : items.length > 0 ? (
            <NotificationBar text="All caught up" />
          ) : null}

          <SectionList
            sections={sections}
            keyExtractor={i => i.id}
            stickySectionHeadersEnabled={false}
            contentContainerStyle={look.list}
            showsVerticalScrollIndicator={false}
            // Off while picking rows, so a press that drifts down selects
            // without pulling the list.
            refreshControl={
              <AppRefreshControl refreshing={false} onRefresh={reload} enabled={!selectionMode} />
            }
            ListEmptyComponent={
              readFilter === 'unread' && readCounts.all > 0 ? (
                <DocNoData
                  icon="checkmark-done-outline"
                  title="All caught up"
                  subtitle="You have read every notification here."
                />
              ) : readFilter === 'read' && readCounts.all > 0 ? (
                <DocNoData
                  icon="mail-unread-outline"
                  title="Nothing read yet"
                  subtitle="Notifications you open will appear here."
                />
              ) : (
                <DocNoData
                  icon="notifications-off-outline"
                  title="No notifications"
                  subtitle="Anything the school sends you will appear here."
                />
              )
            }
            renderSectionHeader={({ section }) => <NotificationDay title={section.title} />}
            renderItem={({ item, index, section }) => (
              <NotificationRow
                title={item.title}
                body={item.body}
                kind={item.category}
                time={timeLabel(item.createdAt)}
                unread={!item.read}
                opens={!!item.data?.screen}
                first={index === 0}
                last={index === section.data.length - 1}
                selectionMode={selectionMode}
                selected={selectedIds.includes(item.id)}
                onPress={() => (selectionMode ? toggleSelect(item.id) : open(item))}
                onLongPress={() => toggleSelect(item.id)}
              />
            )}
          />
        </Pressable>
      )}

      {/* Delete confirmation */}
      <AppDialog
        visible={confirmDelete}
        title={`Delete ${selectedIds.length === 1 ? 'this notification' : `${selectedIds.length} notifications`}?`}
        message="They will be removed from this device. This cannot be undone."
        actions={[
          { text: 'Cancel', style: 'cancel', onPress: () => setConfirmDelete(false) },
          { text: 'Delete', style: 'destructive', onPress: deleteSelected },
        ]}
        onRequestClose={() => setConfirmDelete(false)}
      />
    </SitePage>
  );
};

export default NotificationScreen;

const s = StyleSheet.create({
  fill: { flex: 1 },
});
