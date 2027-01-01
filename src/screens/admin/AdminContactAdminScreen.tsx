import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, View } from 'react-native';
import moment from 'moment';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useFocusLoad } from '../../hooks/useRefresh';
import { apiErr } from '../../utils/filePickers';
import { SuperAdminContact, SuperAdminContactStats, getSuperAdminContacts } from '../../api/adminContactApi';
import { DocError, DocNoData } from '../more/docUi';
import { MoreLink, MorePage, MoreRow, MoreRowsSkeleton, moreStyles } from '../more/moreLook';
import { NotificationTabs } from '../notification/notificationLook';

/**
 * The panel's Contact Admin — the school's messages to the Super Admin —
 * drawn as Notifications are: a row per message with a line between them, its
 * topic, the message, and where it stands (pending or replied), when and who
 * sent it. The last 7, 15 or 30 days and pending or
 * replied, with their counts, as the panel filters them; newest first. The
 * + in the header writes a new message; a row opens it.
 */

const TITLE = 'Contact Super Admin';

type DaysKey = 'all' | '7' | '15' | '30';
const DAYS: { key: DaysKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: '7', label: '7 Days' },
  { key: '15', label: '15 Days' },
  { key: '30', label: '30 Days' },
];

type StatusKey = 'all' | 'pending' | 'replied';

// "Today" or "3d ago", as on a student's Queries.
const ago = (iso?: string | null) => {
  if (!iso) return '';
  const n = moment().startOf('day').diff(moment(iso).startOf('day'), 'days');
  return n <= 0 ? 'Today' : `${n}d ago`;
};

const AdminContactAdminScreen = ({ navigation }: any) => {
  const [items, setItems] = useState<SuperAdminContact[]>([]);
  const [stats, setStats] = useState<SuperAdminContactStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState<DaysKey>('all');
  const [status, setStatus] = useState<StatusKey>('all');
  const loadedOnce = useRef(false);

  // The list again — with the skeleton on the first load and a filter change.
  const load = useCallback(
    async (showSkeleton = !loadedOnce.current) => {
      if (showSkeleton) setLoading(true);
      setError(null);
      try {
        const res = await getSuperAdminContacts({
          days: days === 'all' ? undefined : Number(days),
          status: status === 'all' ? undefined : status,
        });
        setItems(res.contacts);
        setStats(res.stats);
        loadedOnce.current = true;
      } catch (e) {
        setError(apiErr(e, 'Could not load your messages.'));
      } finally {
        setLoading(false);
      }
    },
    [days, status],
  );

  useEffect(() => {
    load(true);
  }, [load]);
  // Back from a new message, an edit or a delete: the list as it now is, in place.
  const firstFocus = useRef(true);
  useFocusLoad(() => {
    if (firstFocus.current) {
      firstFocus.current = false;
      return;
    }
    load(false);
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await load(false);
    setRefreshing(false);
  };

  const newMessage = () => navigation.navigate('AdminContactAdminForm');
  const narrowed = days !== 'all' || status !== 'all';

  const withCount = (label: string, n?: number) => (n ? `${label} ${n}` : label);

  return (
    <MorePage
      title={TITLE}
      onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('PanelHome'))}
      right={{ icon: 'add', size: 22, label: 'New message', onPress: newMessage }}
    >
      {/* The period, then pending or replied — with the panel's counts */}
      <NotificationTabs tabs={DAYS} active={days} onChange={setDays} />
      <NotificationTabs<StatusKey>
        tabs={[
          { key: 'all', label: withCount('All', stats?.total) },
          { key: 'pending', label: withCount('Pending', stats?.pending) },
          { key: 'replied', label: withCount('Replied', stats?.replied) },
        ]}
        active={status}
        onChange={setStatus}
      />

      {loading ? (
        <MoreRowsSkeleton meta />
      ) : error ? (
        <DocError message={error} onRetry={() => load(true)} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={c => String(c.id)}
          contentContainerStyle={[moreStyles.list, moreStyles.rows]}
          showsVerticalScrollIndicator={false}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View>
              <DocNoData
                icon="chatbubbles-outline"
                title="No messages found"
                subtitle={narrowed ? 'No message matches these filters.' : 'Messages sent to Super Admin will appear here.'}
              />
              {!narrowed && (
                <View style={moreStyles.emptyLink}>
                  <MoreLink icon="add" label="Send a message" onPress={newMessage} />
                </View>
              )}
            </View>
          }
          renderItem={({ item, index }) => (
            <MoreRow
              icon="chatbubble-ellipses-outline"
              title={item.topic || 'No topic'}
              body={item.admin_query || '—'}
              bodyLines={2}
              meta={[item.replied ? 'Replied' : 'Pending', ago(item.created_at), item.user_name].filter(Boolean).join(' · ')}
              tone={item.replied ? 'teal' : 'amber'}
              attachment={!!item.image_url}
              isLast={index === items.length - 1}
              onPress={() => navigation.navigate('AdminContactAdminDetail', { item })}
            />
          )}
        />
      )}
    </MorePage>
  );
};

export default AdminContactAdminScreen;
