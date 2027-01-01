import React, { useState, useEffect } from 'react';
import { ScrollView } from 'react-native';
import moment from 'moment';
import AppRefreshControl from '../../components/AppRefreshControl';
import { BarSpace } from '../../components/FloatingBar';
import { useRefresh } from '../../hooks/useRefresh';
import { mapApiItem, type Announcement } from './announcementData';
import { markAnnouncementRead } from './announcementReads';
import apiClient from '../../api/apiClient';
import constant from '../../utils/constant';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { DocNoData } from '../more/docUi';
import { SitePage } from '../more/siteLook';
import { SubjectsError } from '../subjects/SubjectsScreen';
import {
  AnnouncementBody,
  AnnouncementFiles,
  AnnouncementHead,
  AnnouncementPageSkeleton,
  AnnouncementPoster,
  AnnouncementSection,
  AnnouncementText,
  announcementStyles as look,
} from './announcementLook';

/**
 * One announcement in the website's look: its title and when it was posted, the
 * description with its files, and who posted it, in one card with lines between.
 */

const TITLE = 'View Announcement';

// Files come from the same host as the API but outside the /api/v1 prefix
const FILE_ORIGIN = constant.API_BASE_URL.replace(/\/api\/v\d+\/?$/, '');

const resolveFileUrl = (url?: string): string | undefined => {
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  return `${FILE_ORIGIN}/${url.replace(/^\/+/, '')}`;
};

const ViewAnnouncementScreen = ({ navigation, route }: any) => {
  // From the list the announcement arrives whole and shows at once. Opened by
  // id alone (a notification, a link) it is fetched, with the skeleton meanwhile.
  const passed: Announcement | undefined = route.params?.item;
  const rawId = passed?.id ?? route.params?.id ?? route.params?.announcement_id;
  const id: string | undefined = rawId != null ? String(rawId) : undefined;

  const [item, setItem] = useState<Announcement | undefined>(passed?.title ? passed : undefined);
  const [loading, setLoading] = useState(!passed?.title && !!id);
  // The load failed for some reason other than the announcement being gone.
  const [failed, setFailed] = useState(false);

  const dateLabel = item?.date ? moment(item.date).format('DD MMM YYYY, hh:mm A') : '';

  const imageUrl = resolveFileUrl(item?.imageUrl);
  const pdfUrl = resolveFileUrl(item?.pdfUrl);
  const creatorAvatar = resolveFileUrl(item?.creatorAvatar);

  // Fetch the full announcement by id; whatever was passed in is kept for any
  // field the server leaves out.
  const fetchAnnouncementDetails = async () => {
    if (!id) {
      setLoading(false);
      return;
    }

    setFailed(false);
    try {
      const response = await apiClient.get(`/announcement/${id}`);
      const d = response.data?.data || response.data;

      if (d && d.id) {
        setItem(prev =>
          prev
            ? {
                ...prev,
                title: d.announcement_name || prev.title,
                content: d.announcement_content || prev.content,
                date: d.created_at || prev.date,
                imageUrl: d.announcement_image || prev.imageUrl,
                pdfUrl: d.announcement_pdf || prev.pdfUrl,
                hasImage: !!(d.announcement_image || prev.imageUrl),
                hasPdf: !!(d.announcement_pdf || prev.pdfUrl),
                creatorName: d.creator_name || prev.creatorName,
                creatorEmail: d.creator_email || prev.creatorEmail,
                creatorAvatar: d.creator_avatar || prev.creatorAvatar,
                organizationName: d.organization_name || d.organization?.name || prev.organizationName,
              }
            : mapApiItem(d),
        );
      }
    } catch (err: any) {
      // Fall back to the item passed via navigation, if any
      console.log('[ViewAnnouncement] Fetch failed:', err?.response?.status ?? err?.message);
      setFailed(err?.response?.status !== 404);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Opening it is reading it: the green dot in the list goes.
    if (id) markAnnouncementRead(id);
    fetchAnnouncementDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Pulling to refresh shows the skeleton again while the page reloads.
  const { refreshing, onRefresh } = useRefresh(async () => {
    setLoading(true);
    await fetchAnnouncementDetails();
  });

  const page = (content: React.ReactNode) => (
    <SitePage>
      <AttendanceHeader title={TITLE} onBack={() => navigation.goBack()} />
      {content}
    </SitePage>
  );

  if (loading) return page(<AnnouncementPageSkeleton />);

  if (!item) {
    return page(
      failed ? (
        <SubjectsError
          message="Could not load this announcement."
          onRetry={() => {
            setLoading(true);
            fetchAnnouncementDetails();
          }}
        />
      ) : (
        <DocNoData icon="megaphone-outline" title="Announcement not found" />
      ),
    );
  }

  return page(
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={look.page}
      refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <AnnouncementBody>
        <AnnouncementHead title={item.title} date={dateLabel} />

        <AnnouncementSection title="Description">
          <AnnouncementText>{item.content || 'No description available'}</AnnouncementText>
          <AnnouncementFiles title={item.title} imageUrl={imageUrl} pdfUrl={pdfUrl} />
        </AnnouncementSection>

        {/* "Admin", with the school's name under it. Older servers send no school
          name; the admin account's own name is the school's there. */}
        {!!item.creatorName && (
          <AnnouncementSection title="Posted by">
            <AnnouncementPoster
              name="Admin"
              line={item.organizationName || item.creatorName}
              avatar={creatorAvatar}
            />
          </AnnouncementSection>
        )}
      </AnnouncementBody>
      <BarSpace />
    </ScrollView>,
  );
};

export default ViewAnnouncementScreen;
