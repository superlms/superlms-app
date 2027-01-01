import React, { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import moment from 'moment';
import VectorIcon from '../../components/VectorIcon';
import { BarSpace } from '../../components/FloatingBar';
import AppRefreshControl from '../../components/AppRefreshControl';
import { AppAlert } from '../../components/AppDialog';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { apiErr } from '../../utils/filePickers';
import { AdminAnnouncement, deleteAnnouncement, getAdminAnnouncements } from '../../api/adminContentApi';
import {
  AnnouncementBody,
  AnnouncementFact,
  AnnouncementFiles,
  AnnouncementHead,
  AnnouncementPoster,
  AnnouncementSection,
  AnnouncementText,
  announcementStyles as look,
} from '../announcement/announcementLook';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { DocNoData } from '../more/docUi';
import { SITE, SitePage } from '../more/siteLook';
import { confirmDestructive } from './adminFormUi';

/**
 * One announcement, as a student's View Announcement page draws it — the title
 * and when it was posted, the description with its files, and who posted it, in
 * one card with lines between — with what the admin panel's view adds: who it went to. The
 * pencil opens it to edit; Delete removes it, and its files, for everyone.
 */

const TITLE = 'View Announcement';

const SENT_TO: Record<string, string> = {
  all: 'Students and teachers',
  user: 'Students',
  teacher: 'Teachers',
};

const AdminAnnouncementDetailScreen = ({ navigation, route }: any) => {
  const [item, setItem] = useState<AdminAnnouncement | null>(route?.params?.item ?? null);
  const [deleting, setDeleting] = useState(false);
  const id: number | undefined = item?.id ?? route?.params?.id;

  // What the list passed shows at once; coming back (from Edit) refreshes it
  // in place. The list is the only source for one announcement.
  const refresh = useCallback(async () => {
    if (!id) return;
    try {
      const res = await getAdminAnnouncements();
      const found = res.announcements.find(a => a.id === id);
      if (found) setItem(found);
    } catch {
      // keep what was passed
    }
  }, [id]);

  useFocusLoad(refresh);
  const { refreshing, onRefresh } = useRefresh(refresh);

  const remove = () =>
    confirmDestructive(
      'Delete announcement?',
      'This cannot be undone. The announcement and all its attachments will be permanently removed.',
      'Delete',
      async () => {
        setDeleting(true);
        try {
          await deleteAnnouncement(id!);
          navigation.goBack();
        } catch (e) {
          AppAlert.alert('Could not delete', apiErr(e, 'Please try again.'));
        } finally {
          setDeleting(false);
        }
      },
    );

  if (!item) {
    return (
      <SitePage>
        <AttendanceHeader title={TITLE} onBack={() => navigation.goBack()} />
        <DocNoData icon="megaphone-outline" title="Announcement not found" />
      </SitePage>
    );
  }

  const dateLabel = item.created_at ? moment(item.created_at).format('DD MMM YYYY, hh:mm A') : '';

  return (
    <SitePage>
      <AttendanceHeader
        title={TITLE}
        onBack={() => navigation.goBack()}
        right={{
          icon: 'create-outline',
          size: 19,
          label: 'Edit announcement',
          onPress: () => navigation.navigate('AdminAnnouncementForm', { item }),
        }}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={look.page}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <AnnouncementBody>
          <AnnouncementHead title={item.announcement_name} date={dateLabel} />

          <AnnouncementSection title="Description">
            <AnnouncementText>{item.announcement_content || 'No description available'}</AnnouncementText>
            <AnnouncementFiles
              title={item.announcement_name}
              imageUrl={item.image_url}
              pdfUrl={item.pdf_url}
            />
          </AnnouncementSection>

          <AnnouncementSection title="Audience">
            <AnnouncementFact first label="Sent to" value={SENT_TO[item.type] ?? SENT_TO.all} />
            {item.type === 'user' && (
              <AnnouncementFact label="Class" value={item.standard_name || 'All classes'} />
            )}
          </AnnouncementSection>

          <AnnouncementSection title="Posted by">
            <AnnouncementPoster
              name={item.creator_name || 'Admin'}
              line={dateLabel ? `Posted ${dateLabel}` : undefined}
            />
          </AnnouncementSection>
        </AnnouncementBody>

        <TouchableOpacity
          style={s.remove}
          activeOpacity={0.75}
          disabled={deleting}
          onPress={remove}
          accessibilityRole="button"
        >
          {deleting ? (
            <ActivityIndicator size="small" color={SITE.red} />
          ) : (
            <VectorIcon iconSet="Ionicons" iconName="trash-outline" size={17} color={SITE.red} />
          )}
          <Text style={s.removeText}>Delete announcement</Text>
        </TouchableOpacity>
        <BarSpace />
      </ScrollView>
    </SitePage>
  );
};

export default AdminAnnouncementDetailScreen;

const s = StyleSheet.create({
  remove: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
    borderRadius: 25,
    borderWidth: 1.5,
    borderColor: '#f3c9cc',
    backgroundColor: SITE.white,
  },
  removeText: { fontSize: 15, fontWeight: '600', color: SITE.red },
});
