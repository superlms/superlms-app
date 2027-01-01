import React, { useCallback, useMemo, useRef, useState } from 'react';
import { SectionList, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import moment from 'moment';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useFocusLoad, useRefresh } from '../../hooks/useRefresh';
import { DocNoData } from '../more/docUi';
import { MoreLink, MorePage, moreStyles } from '../more/moreLook';
import { groupByDay, timeLabel } from '../notification/inboxUi';
import {
  NotificationDay,
  NotificationRow,
  NotificationSkeleton,
  notificationStyles as look,
} from '../notification/notificationLook';
import { SubjectsError } from '../subjects/SubjectsScreen';
import { STATUS_COLOR, type Query } from './queryTypes';
import { fetchQueries, queryErrorMessage } from './queryData';

/**
 * The student's and teacher's queries to the school, drawn exactly as
 * Announcements are: each day's rows with a line between them, and at a row's
 * foot where the query stands. The + in the header writes a new one.
 */

// When it was raised, as epoch ms (0 when the server sent no date).
const raisedAt = (q: Query) => (q.created_at ? moment(q.created_at).valueOf() : 0);

const PastQueriesScreen = () => {
  const navigation = useNavigation<any>();

  const [queries, setQueries] = useState<Query[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadedOnce = useRef(false);

  // The skeleton shows on the first load, on a pull to refresh and on "Try
  // again"; coming back to the screen updates the list in place.
  const load = useCallback(async (showSkeleton = !loadedOnce.current) => {
    if (showSkeleton) {
      setLoading(true);
      setError(null);
    }
    try {
      const role = (await AsyncStorage.getItem('user_role').catch(() => null)) || 'student';
      setQueries(await fetchQueries(role));
      setError(null);
      loadedOnce.current = true;
    } catch (err: any) {
      console.log('[PastQueriesScreen] Fetch error:', err?.message);
      // Coming back to the list with no connection leaves what is already on it.
      if (showSkeleton || !loadedOnce.current) setError(queryErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const { refreshing, onRefresh } = useRefresh(() => load(true));
  useFocusLoad(() => load());

  const sections = useMemo(() => groupByDay(queries, raisedAt), [queries]);

  const newQuery = () => navigation.navigate('NewQuery');

  return (
    <MorePage
      title="Queries"
      onBack={() => navigation.goBack()}
      right={{ icon: 'add', size: 22, label: 'New query', onPress: newQuery }}
    >
      {loading ? (
        <NotificationSkeleton />
      ) : error ? (
        <SubjectsError message={error} onRetry={() => load(true)} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={q => String(q.id)}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={look.list}
          showsVerticalScrollIndicator={false}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View>
              <DocNoData
                icon="chatbubbles-outline"
                title="No queries yet"
                subtitle="Raise a query and the school's reply will show up here."
              />
              <View style={moreStyles.emptyLink}>
                <MoreLink icon="add" label="Raise a query" onPress={newQuery} />
              </View>
            </View>
          }
          renderSectionHeader={({ section }) => <NotificationDay title={section.title} />}
          renderItem={({ item, index }) => {
            const at = raisedAt(item);
            return (
              <NotificationRow
                icon="chatbubble-ellipses"
                title={item.subject}
                body={item.message}
                kind={item.status}
                kindColor={STATUS_COLOR[item.status]}
                time={at ? timeLabel(at) : undefined}
                unread={false}
                tinted
                opens
                attachment={!!(item.attachmentUrl || item.pdfUrl)}
                first={index === 0}
                onPress={() => navigation.navigate('ViewQuery', { item })}
              />
            );
          }}
        />
      )}
    </MorePage>
  );
};

export default PastQueriesScreen;
