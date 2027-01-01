import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import moment from 'moment';
import VectorIcon from '../../components/VectorIcon';
import { BarSpace } from '../../components/FloatingBar';
import AppRefreshControl from '../../components/AppRefreshControl';
import { AppAlert } from '../../components/AppDialog';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { apiErr } from '../../utils/filePickers';
import { AdminEvent, deleteEvent, getAdminCalendarMonth } from '../../api/adminContentApi';
import {
  AnnouncementFact,
  AnnouncementFiles,
  AnnouncementHead,
  AnnouncementPoster,
  AnnouncementSection,
  AnnouncementText,
  announcementStyles as look,
} from '../announcement/announcementLook';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { EventState, EventTime } from '../calendar/calendarLook';
import { DocNoData } from '../more/docUi';
import { SITE, SitePage } from '../more/siteLook';
import { confirmDestructive, isPdfUrl } from './adminFormUi';
import { eventTiming, isPastDay, typeIcon, typeLabel } from './adminCalendarUi';

/**
 * One event, as a student's Event page draws it — its title, kind, day and
 * time, the description with its file, the details and who posted it — with
 * the admin panel's actions: the pencil opens it to edit, and Delete removes it
 * from the calendar. An event whose day has passed is completed; it can still
 * be deleted but no longer edited, as on the panel.
 */

const TITLE = 'Event';

const AdminCalendarDetailScreen = ({ navigation, route }: any) => {
  const [item, setItem] = useState<AdminEvent | null>(route?.params?.item ?? null);
  const [deleting, setDeleting] = useState(false);

  // The form hands back the event as it saved it.
  const passed: AdminEvent | undefined = route?.params?.item;
  useEffect(() => {
    if (passed) setItem(passed);
  }, [passed]);

  // What the calendar passed shows at once; coming back from Edit refreshes it
  // from its month.
  const refresh = useCallback(async () => {
    if (!item) return;
    try {
      const res = await getAdminCalendarMonth(moment(item.date).format('YYYY-MM'));
      const found = res.events.find(e => e.id === item.id);
      if (found) setItem(found);
    } catch {
      // keep what is shown
    }
    // The event can move to another day on edit; its id stays.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id, item?.date]);

  useFocusLoad(refresh);
  const { refreshing, onRefresh } = useRefresh(refresh);

  if (!item) {
    return (
      <SitePage>
        <AttendanceHeader title={TITLE} onBack={() => navigation.goBack()} />
        <DocNoData icon="calendar-outline" title="Event not found" />
      </SitePage>
    );
  }

  const completed = item.is_completed || isPastDay(item.date);

  const remove = () =>
    confirmDestructive(
      'Delete event?',
      'This will permanently remove the event from the calendar. This action cannot be undone.',
      'Delete',
      async () => {
        setDeleting(true);
        try {
          await deleteEvent(item.id);
          navigation.goBack();
        } catch (e) {
          AppAlert.alert('Could not delete', apiErr(e, 'Please try again.'));
        } finally {
          setDeleting(false);
        }
      },
    );

  const timing = eventTiming(item);

  const classLabel = [item.standard, item.section].filter(Boolean).join(' - ');
  // Where and for whom — only the lines that are filled in.
  const rows = [
    ['Location', item.location],
    ['Class', classLabel],
    ['Subject', item.subject],
    ['Teacher', item.teacher],
  ].filter(([, v]) => !!v) as [string, string][];

  const isPdf = !!item.attachment && isPdfUrl(item.attachment);

  return (
    <SitePage>
      <AttendanceHeader
        title={TITLE}
        onBack={() => navigation.goBack()}
        right={
          completed
            ? undefined
            : {
                icon: 'create-outline',
                size: 19,
                label: 'Edit event',
                onPress: () => navigation.navigate('AdminCalendarForm', { item }),
              }
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={look.page}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <AnnouncementHead
          icon={typeIcon(item.event_type)}
          title={item.title}
          date={`${typeLabel(item.event_type)} · ${moment(item.date).format('dddd, D MMM YYYY')}`}
        >
          {!!timing && <EventTime>{timing}</EventTime>}
          {completed && <EventState>Completed</EventState>}
        </AnnouncementHead>

        <AnnouncementSection title="Description">
          <AnnouncementText>{item.description || 'No description available'}</AnnouncementText>
        </AnnouncementSection>
        <AnnouncementFiles
          title={item.title}
          imageUrl={isPdf ? null : item.attachment}
          pdfUrl={isPdf ? item.attachment : null}
        />

        {rows.length > 0 && (
          <AnnouncementSection title="Details">
            {rows.map(([label, value]) => (
              <AnnouncementFact key={label} label={label} value={value} />
            ))}
          </AnnouncementSection>
        )}

        <AnnouncementSection title="Posted by">
          <AnnouncementPoster name={item.creator_name || 'Admin'} />
        </AnnouncementSection>

        {completed && (
          <Text style={s.hint}>This event is already completed, so it can no longer be edited.</Text>
        )}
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
          <Text style={s.removeText}>Delete event</Text>
        </TouchableOpacity>
        <BarSpace />
      </ScrollView>
    </SitePage>
  );
};

export default AdminCalendarDetailScreen;

const s = StyleSheet.create({
  hint: { marginBottom: 12, fontSize: 12.5, lineHeight: 18, color: SITE.muted },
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
