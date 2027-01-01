import React, { useCallback, useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import moment from 'moment';
import AppRefreshControl from '../../components/AppRefreshControl';
import { AppAlert } from '../../components/AppDialog';
import { useRefresh } from '../../hooks/useRefresh';
import constant from '../../utils/constant';
import {
  AnnouncementHead,
  AnnouncementPoster,
  AnnouncementSection,
  AnnouncementText,
  announcementStyles as look,
} from '../announcement/announcementLook';
import { DocNoData } from '../more/docUi';
import { MorePage, MoreRow, moreStyles } from '../more/moreLook';
import { STATUS_COLOR, type Query } from './queryTypes';
import { fetchQueries } from './queryData';

/**
 * One query, as View Announcement is: its subject with when it was raised and
 * where it stands, the query with its files, and the school's reply, on the
 * page with lines between.
 */

const TITLE = 'View Query';

// Files come from the same host as the API but outside the /api/v1 prefix
const FILE_ORIGIN = constant.API_BASE_URL.replace(/\/api\/v\d+\/?$/, '');

const resolveFileUrl = (url?: string | null): string | undefined => {
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  return `${FILE_ORIGIN}/${url.replace(/^\/+/, '')}`;
};

const when = (iso?: string | null) => (iso ? moment(iso).format('DD MMM YYYY, hh:mm A') : '');

// Open attachments directly in the device's viewer / browser.
const openFile = async (url: string) => {
  try {
    await Linking.openURL(url);
  } catch {
    AppAlert.alert('Error', 'Unable to open this file on this device.');
  }
};

const ViewQueryScreen = ({ navigation, route }: any) => {
  const opened: Query | undefined = route.params?.item;
  const [item, setItem] = useState<Query | undefined>(opened);

  // What the list passed shows at once; it is fetched again on opening and on a
  // pull to refresh, so a reply sent since shows up.
  const load = useCallback(async () => {
    if (!opened) return;
    try {
      const role = (await AsyncStorage.getItem('user_role')) || 'student';
      const found = (await fetchQueries(role)).find(q => String(q.id) === String(opened.id));
      if (found) setItem(found);
    } catch (err: any) {
      // The query as it was opened stays on screen.
      console.log('[ViewQueryScreen] Fetch error:', err?.message);
    }
  }, [opened]);

  useEffect(() => {
    load();
  }, [load]);

  const { refreshing, onRefresh } = useRefresh(load);

  if (!item) {
    return (
      <MorePage title={TITLE} onBack={() => navigation.goBack()}>
        <DocNoData icon="chatbubbles-outline" title="Query not found" />
      </MorePage>
    );
  }

  const files = [
    { url: resolveFileUrl(item.attachmentUrl), name: 'Image', icon: 'image-outline' },
    { url: resolveFileUrl(item.pdfUrl), name: 'PDF', icon: 'document-text-outline' },
  ].filter((f): f is { url: string; name: string; icon: string } => !!f.url);

  return (
    <MorePage title={TITLE} onBack={() => navigation.goBack()}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={look.page}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <AnnouncementHead icon="chatbubble-ellipses" title={item.subject} date={when(item.created_at)}>
          <Text style={[s.status, { color: STATUS_COLOR[item.status] }]}>{item.status}</Text>
        </AnnouncementHead>

        <AnnouncementSection title="Your Query">
          <AnnouncementText>{item.message}</AnnouncementText>
          {files.map((f, i) => (
            <MoreRow
              key={f.name}
              icon={f.icon}
              title={f.name}
              body="Tap to view"
              end="open-outline"
              isLast={i === files.length - 1}
              onPress={() => openFile(f.url)}
            />
          ))}
        </AnnouncementSection>

        <AnnouncementSection title="School's Reply">
          {item.admin_reply ? (
            <View style={s.reply}>
              <AnnouncementPoster name="School Admin" line={when(item.replied_at)} />
              <AnnouncementText>{item.admin_reply}</AnnouncementText>
            </View>
          ) : (
            <Text style={moreStyles.hint}>No reply yet. The school will get back to you shortly.</Text>
          )}
        </AnnouncementSection>
      </ScrollView>
    </MorePage>
  );
};

export default ViewQueryScreen;

const s = StyleSheet.create({
  status: { marginTop: 3, fontSize: 12.5, lineHeight: 18, fontWeight: '600' },
  reply: { gap: 10, marginTop: 4 },
});
