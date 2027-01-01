import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { FlatList } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import moment from 'moment';
import AppRefreshControl from '../../components/AppRefreshControl';
import { BarSpace } from '../../components/FloatingBar';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import apiClient from '../../api/apiClient';
import { FILTERS, mapApiItem } from './announcementData';
import type { Announcement, FilterKey } from './announcementData';
import { syncAnnouncementReads, useAnnouncementReads } from './announcementReads';
import {
  AnnouncementRow,
  AnnouncementDay,
  AnnouncementListSkeleton,
  announcementStyles as look,
} from './announcementLook';
import { AnalyticsTabs } from '../analytics/analyticsLook';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { DocNoData } from '../more/docUi';
import { SitePage } from '../more/siteLook';
import { groupByDay, timeLabel } from '../notification/inboxUi';
import { SubjectsError } from '../subjects/SubjectsScreen';

/**
 * The student's and teacher's announcements in the website's look: the period
 * as rounded tabs, then a card per day with its announcements in it.
 */

const TABS = FILTERS.map(f => ({ key: f.label, label: f.label }));

// ── Role → allowed tags ───────────────────────────────────────────────────────
const ROLE_TAGS: Record<string, Array<Announcement['tag']>> = {
  student: ['All', 'Student'],
  teacher: ['All', 'Teacher'],
  admin: ['All', 'Teacher', 'Student', 'Admin'],
};

// When it was posted, as epoch ms (0 when the server sent no date).
const postedAt = (a: Announcement) => (a.date ? moment(a.date).valueOf() : 0);

const inWindow = (a: Announcement, days: number) => (days === 0 ? a.daysAgo === 0 : a.daysAgo <= days);

const AnnouncementScreen = ({ navigation }: any) => {
  const [role, setRole] = useState<string>('student');
  useEffect(() => {
    AsyncStorage.getItem('user_role').then(r => {
      if (r) setRole(r);
    });
  }, []);

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterKey>('15 Days');
  const loadedOnce = useRef(false);
  const reads = useAnnouncementReads();

  // ── Fetch ───────────────────────────────────────────────────────────────────
  // The skeleton shows on the first load, on a pull to refresh and on "Try
  // again"; coming back from an announcement updates the list in place.
  const fetchAnnouncements = useCallback(async (showSkeleton = !loadedOnce.current) => {
    if (showSkeleton) {
      setLoading(true);
      setError(null);
    }

    try {
      const { data } = await apiClient.post('/announcement', {
        per_page: 50,
      });

      const items = data?.data ?? data?.announcements ?? [];
      const list: Announcement[] = items.map(mapApiItem);
      setAnnouncements(list);
      syncAnnouncementReads(list);
      setError(null);
      loadedOnce.current = true;
    } catch (err: any) {
      console.error('[Announcement] ❌', err?.response?.data);
      const msg = err?.response?.data?.message ?? err?.message ?? 'Something went wrong';
      // Coming back to the list with no connection leaves what is already on it.
      if (showSkeleton || !loadedOnce.current) setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  const { refreshing, onRefresh } = useRefresh(() => fetchAnnouncements(true));

  useFocusLoad(() => fetchAnnouncements());

  // ── Role, then date window ──────────────────────────────────────────────────
  const allowedTags = ROLE_TAGS[role.toLowerCase()] ?? ROLE_TAGS.student;

  const forRole = useMemo(
    () => announcements.filter(a => allowedTags.includes(a.tag)),
    [announcements, allowedTags],
  );

  const sections = useMemo(() => {
    const window = FILTERS.find(x => x.label === activeFilter)!;
    return groupByDay(
      forRole.filter(a => inWindow(a, window.days)),
      postedAt,
    );
  }, [activeFilter, forRole]);

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <SitePage>
      <AttendanceHeader title="Announcement" onBack={() => navigation.goBack()} />
      <AnalyticsTabs tabs={TABS} active={activeFilter} onChange={setActiveFilter} />

      {loading ? (
        <AnnouncementListSkeleton />
      ) : error ? (
        <SubjectsError message={error} onRetry={() => fetchAnnouncements(true)} />
      ) : (
        <FlatList
          data={sections}
          keyExtractor={day => day.title}
          contentContainerStyle={look.list}
          showsVerticalScrollIndicator={false}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <DocNoData
              icon="megaphone-outline"
              title="No announcements"
              subtitle="Nothing posted in this period."
            />
          }
          ListFooterComponent={<BarSpace />}
          renderItem={({ item: day }) => (
            <AnnouncementDay title={day.title}>
              {day.data.map((item, i) => {
                const at = postedAt(item);
                return (
                  <AnnouncementRow
                    key={item.id}
                    first={i === 0}
                    title={item.title}
                    body={item.content}
                    time={at ? timeLabel(at) : undefined}
                    // A green dot marks one not yet opened.
                    unread={!!reads && !item.isRead && !reads.has(item.id)}
                    attachment={item.hasImage || item.hasPdf}
                    onPress={() => navigation.navigate('ViewAnnouncement', { item })}
                  />
                );
              })}
            </AnnouncementDay>
          )}
        />
      )}
    </SitePage>
  );
};

export default AnnouncementScreen;
