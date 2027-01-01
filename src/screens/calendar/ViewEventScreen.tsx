import React, { useState, useEffect, useCallback } from 'react';
import { ScrollView } from 'react-native';
import moment from 'moment';
import AppRefreshControl from '../../components/AppRefreshControl';
import { BarSpace } from '../../components/FloatingBar';
import { useRefresh } from '../../hooks/useRefresh';
import {
  AnnouncementFact,
  AnnouncementFiles,
  AnnouncementHead,
  AnnouncementPageSkeleton,
  AnnouncementPoster,
  AnnouncementSection,
  AnnouncementText,
  announcementStyles as look,
} from '../announcement/announcementLook';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { DocNoData } from '../more/docUi';
import { SitePage } from '../more/siteLook';
import { SubjectsError } from '../subjects/SubjectsScreen';
import { getEventById, mapEventType } from '../../api/calendarApi';
import type { EventDetail } from '../../api/calendarApi';
import constant from '../../utils/constant';
import { EventState, EventTime } from './calendarLook';
import { TYPE_ICON } from './calendarTypes';
import type { CalEvent } from './calendarTypes';

/**
 * One event in the website's look, as View Announcement is: its title, kind, day
 * and time, the description with its file, where and for whom it is, and who
 * posted it, on the page with lines between.
 */

const TITLE = 'Event';

// Files come from the same host as the API but outside the /api/v1 prefix
const FILE_ORIGIN = constant.API_BASE_URL.replace(/\/api\/v\d+\/?$/, '');

const resolveFileUrl = (url?: string | null): string | undefined => {
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  return `${FILE_ORIGIN}/${url.replace(/^\/+/, '')}`;
};

// "09:00:00" → "9:00 AM"
const clock = (t?: string | null) => (t ? moment(t, 'HH:mm:ss').format('h:mm A') : '');

const ViewEventScreen = ({ navigation, route }: any) => {
  // From the calendar the event shows at once and the detail fills in the rest.
  // Opened by id alone it is fetched, with the skeleton meanwhile.
  const passedEvent: CalEvent | undefined = route.params?.event;
  const rawId = passedEvent?.id ?? route.params?.id;
  const id: string | undefined = rawId != null ? String(rawId) : undefined;

  const [detail, setDetail] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState(!passedEvent && !!id);
  // The load failed for some reason other than the event being gone.
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    if (!id) {
      setLoading(false);
      return;
    }
    setFailed(false);
    try {
      const data = await getEventById(id);
      if (data?.id) setDetail(data);
    } catch (err: any) {
      console.log('[ViewEvent] Fetch failed:', err?.response?.status ?? err?.message);
      setFailed(err?.response?.status !== 404);
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Pulling to refresh shows the skeleton again while the page reloads.
  const { refreshing, onRefresh } = useRefresh(async () => {
    setLoading(true);
    await load();
  });

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const type = detail ? mapEventType(detail.event_type) : passedEvent?.type ?? 'Event';
  const title = detail?.title ?? passedEvent?.title ?? 'Event';
  const description = detail?.description ?? passedEvent?.description ?? '';
  const dateStr = detail?.date ?? passedEvent?.date;
  const isAllDay = detail ? detail.is_all_day : passedEvent?.isAllDay;

  // "Exam · Saturday, 13 Sep 2026"
  const headLine = [type, dateStr ? moment(dateStr).format('dddd, D MMM YYYY') : null].filter(Boolean).join(' · ');

  // "All day event", or "9:00 AM – 10:00 AM"
  const timing = isAllDay
    ? 'All day event'
    : detail?.start_time
    ? [clock(detail.start_time), clock(detail.end_time)].filter(Boolean).join(' – ')
    : passedEvent?.time;

  const location = detail?.location;
  const academic = detail?.academic_details;
  const isCancelled = detail?.is_cancelled;
  const attachmentUrl = resolveFileUrl(detail?.attachment);

  const creatorAvatar = resolveFileUrl(detail?.creator_avatar);
  // Older servers send no school name; the admin account's own name is the
  // school's there.
  const schoolName = detail?.organization_name || detail?.creator_name;

  const classLabel =
    academic?.standard || academic?.section
      ? [academic?.standard?.name, academic?.section?.name].filter(Boolean).join(' - ')
      : undefined;

  // Where and for whom — only the lines that are actually filled in.
  const rows = [
    ['Location', location?.full_address],
    ['Class', classLabel],
    ['Subject', academic?.subject?.name],
    ['Teacher', academic?.teacher?.name],
  ].filter(([, v]) => !!v) as [string, string][];

  const page = (content: React.ReactNode) => (
    <SitePage>
      <AttendanceHeader title={TITLE} onBack={() => navigation.goBack()} />
      {content}
    </SitePage>
  );

  if (loading) return page(<AnnouncementPageSkeleton />);

  if (!passedEvent && !detail) {
    return page(
      failed ? (
        <SubjectsError
          message="Could not load this event."
          onRetry={() => {
            setLoading(true);
            load();
          }}
        />
      ) : (
        <DocNoData icon="calendar-outline" title="Event not found" />
      ),
    );
  }

  const isPdf = /\.pdf(\?|#|$)/i.test(attachmentUrl ?? '');

  return page(
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={look.page}
      refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <AnnouncementHead icon={TYPE_ICON[type]} title={title} date={headLine}>
        {!!timing && <EventTime>{timing}</EventTime>}
        {isCancelled && <EventState danger>Cancelled</EventState>}
      </AnnouncementHead>

      <AnnouncementSection title="Description">
        <AnnouncementText>{description || 'No description available'}</AnnouncementText>
      </AnnouncementSection>
      <AnnouncementFiles
        title={title}
        imageUrl={isPdf ? undefined : attachmentUrl}
        pdfUrl={isPdf ? attachmentUrl : undefined}
      />

      {isCancelled && !!detail?.cancellation_reason && (
        <AnnouncementSection title="Cancellation reason">
          <AnnouncementText>{detail.cancellation_reason}</AnnouncementText>
        </AnnouncementSection>
      )}

      {rows.length > 0 && (
        <AnnouncementSection title="Details">
          {rows.map(([label, value]) => (
            <AnnouncementFact key={label} label={label} value={value} />
          ))}
        </AnnouncementSection>
      )}

      {/* "Admin", with the school's name under it */}
      {!!detail?.creator_name && (
        <AnnouncementSection title="Posted by">
          <AnnouncementPoster name="Admin" line={schoolName ?? undefined} avatar={creatorAvatar} />
        </AnnouncementSection>
      )}
      <BarSpace />
    </ScrollView>,
  );
};

export default ViewEventScreen;
