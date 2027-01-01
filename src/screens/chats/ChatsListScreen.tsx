import React, { useCallback, useRef, useState } from 'react';
import {
  BackHandler,
  FlatList,
  Platform,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  ToastAndroid,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import VectorIcon from '../../components/VectorIcon';
import AppRefreshControl from '../../components/AppRefreshControl';
import { Skeleton, SkeletonText } from '../../components/Skeleton';
import { AppAlert, AppDialog } from '../../components/AppDialog';
import { useLastLoaded } from '../../hooks/useLastLoaded';
import { AttendanceHeader, type HeaderButton } from '../attendance/attendanceLook';
import { DocNoData } from '../more/docUi';
import { MoreSearch } from '../more/moreLook';
import { SITE, SitePage } from '../more/siteLook';
import { SubjectsError } from '../subjects/SubjectsScreen';
import {
  type ChatContact,
  type ChatRole,
  blockChatUsers,
  chatErrorMessage,
  chatRoleOf,
  deleteChatConversations,
  getChatContacts,
  pinChatConversations,
  unblockChatUsers,
} from '../../api/chatApi';
import { clearChatNotifications } from '../../notifications/chatNotifications';
import { onChatPush } from './chatEvents';
import { ChatAvatar, chatStyles } from './chatUi';
import { listTimeLabel, previewLine, SAMPLE_CONTACTS } from './chatFormat';

// While the list is on screen it checks for new messages this often; a push
// brings one in straight away.
const POLL_MS = 15000;

const toast = (message: string) =>
  Platform.OS === 'android' ? ToastAndroid.show(message, ToastAndroid.SHORT) : AppAlert.alert(message);

// A line of text, or its skeleton.
const Words = ({
  skeleton,
  style,
  children,
}: {
  skeleton?: boolean;
  style: StyleProp<TextStyle>;
  children: React.ReactNode;
}) =>
  skeleton ? (
    <SkeletonText style={style} numberOfLines={1}>{children}</SkeletonText>
  ) : (
    <Text style={style} numberOfLines={1}>{children}</Text>
  );

// ── One conversation, straight on the page with a line over it ───────────────
//   [photo]  Ravi Sharma  Physics                10:42 AM
//            Please submit your assignment…             2
// A teacher's rows say the student's class where a student's say the subject,
// and an admin's the person's role; a chat pinned in Messages carries a pin.
const ChatRow = ({
  item,
  selected,
  first,
  onPress,
  onLongPress,
  skeleton,
}: {
  item: ChatContact;
  selected: boolean;
  /** The list's first has no line over it. */
  first: boolean;
  onPress: () => void;
  onLongPress: () => void;
  skeleton?: boolean;
}) => {
  const unread = item.unread > 0;
  // By the name: a teacher's subjects, or a student's class · section.
  const detail = [item.standard?.name, item.section?.name].filter(Boolean).join(' · ') || item.subtitle;

  return (
    <TouchableOpacity
      style={[chatStyles.row, selected && chatStyles.picked]}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.7}
      disabled={skeleton}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <View style={[chatStyles.item, !first && chatStyles.line]}>
        {skeleton ? (
          <Skeleton width={46} height={46} radius={23} />
        ) : (
          <ChatAvatar name={item.name} uri={item.avatar} picked={selected} />
        )}

        <View style={s.fill}>
          <View style={s.rowLine}>
            <View style={s.fill}>
              <Words skeleton={skeleton} style={[s.name, unread && !item.blocked && s.nameUnread]}>
                {item.name}
                {detail ? <Text style={s.subject}>{`  ${detail}`}</Text> : null}
              </Words>
            </View>
            {!!item.last_message && (
              <Words skeleton={skeleton} style={[s.time, unread && !item.blocked && s.timeUnread]}>
                {listTimeLabel(item.last_message.created_at)}
              </Words>
            )}
          </View>

          <View style={[s.rowLine, s.lastLine]}>
            <View style={s.fill}>
              {/* A blocked person's row says so in place of their messages */}
              <Words
                skeleton={skeleton}
                style={[s.last, unread && !item.blocked && s.lastUnread, item.blocked && s.lastBlocked]}
              >
                {item.blocked ? 'Blocked' : previewLine(item)}
              </Words>
            </View>
            {!!item.pinned && !skeleton && (
              <VectorIcon iconSet="Ionicons" iconName="pin" size={14} color={SITE.muted} />
            )}
            {unread &&
              !item.blocked &&
              (skeleton ? (
                <Skeleton width={20} height={20} radius={10} />
              ) : (
                <View style={s.unread}>
                  <Text style={s.unreadText}>{item.unread}</Text>
                </View>
              ))}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const ChatsListScreen = ({ navigation, route }: any) => {
  const userRole: ChatRole = chatRoleOf(route?.params?.userRole);
  const isStudent = userRole === 'student';
  // The admin app's Messages: the web panel's chat, where chats are pinned rather than blocked.
  const isAdmin = userRole === 'admin';

  const [contacts, setContacts] = useState<ChatContact[]>([]);
  // The skeleton shows on the first load and on a pull to refresh; while the
  // list is on screen it checks for new messages quietly.
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const loadedRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [last, rememberLast] = useLastLoaded<ChatContact[]>(`chats:${userRole}`);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmBlock, setConfirmBlock] = useState(false);

  const load = useCallback(
    async (showSkeleton = false) => {
      if (showSkeleton) setLoading(true);
      try {
        const list = await getChatContacts(userRole);
        setContacts(list);
        setError(null);
        setLoaded(true);
        loadedRef.current = true;
        rememberLast(list);
      } catch (e: any) {
        console.log('[ChatsListScreen] load failed:', e?.response?.status, e?.message);
        // A failed check keeps the list on screen; only a list never loaded says so.
        if (!loadedRef.current) setError(chatErrorMessage(e));
      } finally {
        setLoading(false);
      }
    },
    [rememberLast, userRole],
  );

  const reload = useCallback(() => load(true), [load]);

  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(() => load(), POLL_MS);
      const off = onChatPush(() => load());
      return () => {
        clearInterval(timer);
        off();
      };
    }, [load]),
  );

  // The phone's back button first lets go of the picked chats, then closes the
  // search — and only then leaves Chats.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (selectedIds.length > 0) {
          setSelectedIds([]);
          return true;
        }
        if (searchOpen) {
          setSearchOpen(false);
          setSearchText('');
          return true;
        }
        return false;
      });
      return () => sub.remove();
    }, [selectedIds.length, searchOpen]),
  );

  const selectionMode = selectedIds.length > 0;
  const selectedContacts = contacts.filter(c => selectedIds.includes(c.user_id));
  // With every picked chat blocked already, the button unblocks instead.
  const allBlocked = selectedContacts.length > 0 && selectedContacts.every(c => c.blocked);
  // In Messages, likewise: with every picked chat pinned already, the pin unpins.
  const allPinned = selectedContacts.length > 0 && selectedContacts.every(c => c.pinned);

  const pinSelected = async () => {
    const ids = selectedIds;
    const pin = !allPinned;
    setSelectedIds([]);
    setContacts(prev => prev.map(c => (ids.includes(c.user_id) ? { ...c, pinned: pin } : c)));
    try {
      await pinChatConversations(ids);
      toast(pin ? (ids.length > 1 ? 'Chats pinned' : 'Chat pinned') : ids.length > 1 ? 'Chats unpinned' : 'Chat unpinned');
    } catch (e: any) {
      AppAlert.alert(pin ? 'Could not pin' : 'Could not unpin', chatErrorMessage(e));
    }
    load();
  };

  const unblockSelected = async () => {
    const ids = selectedIds;
    setSelectedIds([]);
    setContacts(prev => prev.map(c => (ids.includes(c.user_id) ? { ...c, blocked: false } : c)));
    try {
      await unblockChatUsers(ids);
      toast(ids.length > 1 ? 'Unblocked' : `${selectedContacts[0]?.name ?? 'Chat'} unblocked`);
    } catch (e: any) {
      AppAlert.alert('Could not unblock', chatErrorMessage(e));
    }
    load();
  };

  const blockSelected = async () => {
    const ids = selectedIds;
    setConfirmBlock(false);
    setSelectedIds([]);
    setContacts(prev => prev.map(c => (ids.includes(c.user_id) ? { ...c, blocked: true } : c)));
    ids.forEach(id => clearChatNotifications(id));
    try {
      await blockChatUsers(ids);
      toast(ids.length > 1 ? 'Blocked' : `${selectedContacts[0]?.name ?? 'Chat'} blocked`);
    } catch (e: any) {
      AppAlert.alert('Could not block', chatErrorMessage(e));
    }
    load();
  };

  // Only people there has been a conversation with — + starts a new one. While
  // it loads, the list is drawn as a skeleton from the chats it shows.
  const shown = (loading ? (loaded ? contacts : Array.isArray(last) ? last : SAMPLE_CONTACTS) : contacts).filter(
    c => !!c.last_message,
  );

  const q = searchText.trim().toLowerCase();
  const filteredChats = q
    ? shown.filter(c => c.name.toLowerCase().includes(q) || (c.subtitle ?? '').toLowerCase().includes(q))
    : shown;

  const toggleSelect = (id: number) =>
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));

  const deleteSelected = async () => {
    const ids = selectedIds;
    setConfirmDelete(false);
    setSelectedIds([]);
    try {
      await deleteChatConversations(ids, userRole);
    } catch (e: any) {
      AppAlert.alert('Could not delete', chatErrorMessage(e));
    }
    load();
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchText('');
  };

  // What the header's two buttons do: with chats picked, pin or block them and delete them.
  const [firstButton, secondButton]: HeaderButton[] = selectionMode
    ? [
        isAdmin
          ? // Messages: pin the picked chats to the top — or unpin them, when every one is pinned
            {
              icon: allPinned ? 'pin' : 'pin-outline',
              size: 18,
              label: allPinned ? 'Unpin' : 'Pin',
              onPress: pinSelected,
            }
          : // Block the picked chats — or unblock them, when every one is blocked
            {
              icon: allBlocked ? 'lock-open-outline' : 'ban-outline',
              size: 18,
              label: allBlocked ? 'Unblock' : 'Block',
              onPress: () => (allBlocked ? unblockSelected() : setConfirmBlock(true)),
            },
        { icon: 'trash-outline', size: 18, label: 'Delete selected', onPress: () => setConfirmDelete(true) },
      ]
    : [
        {
          icon: searchOpen ? 'close' : 'search',
          size: 18,
          label: searchOpen ? 'Close search' : 'Search',
          onPress: () => (searchOpen ? closeSearch() : setSearchOpen(true)),
        },
        // + starts a chat: a student picks a teacher, a teacher a class and then a student,
        // an admin one of the school's admins, sub-admins or accounts team
        { icon: 'add', size: 22, label: 'New chat', onPress: () => navigation.navigate('NewChat', { userRole }) },
      ];

  return (
    <SitePage>
      <AttendanceHeader
        title={selectionMode ? `${selectedIds.length} selected` : isAdmin ? 'Messages' : 'Chats'}
        onBack={() => (selectionMode ? setSelectedIds([]) : navigation.goBack())}
        right={firstButton}
        also={secondButton}
      />

      {/* Search, only while it is asked for */}
      {searchOpen && !selectionMode && (
        <MoreSearch value={searchText} onChangeText={setSearchText} placeholder="Search chats" autoFocus />
      )}

      {error && !loaded && !loading ? (
        <SubjectsError message={error} onRetry={reload} />
      ) : (
        <FlatList
          data={filteredChats}
          keyExtractor={i => String(i.user_id)}
          contentContainerStyle={chatStyles.list}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          // The skeleton stands in for the spinner.
          refreshControl={<AppRefreshControl refreshing={false} onRefresh={reload} />}
          ListEmptyComponent={
            <DocNoData
              icon="chatbubbles-outline"
              title={q ? 'No chats found' : 'No chats yet'}
              subtitle={
                q
                  ? 'Nothing matches that search.'
                  : isAdmin
                  ? 'Tap + to message your school’s admin or accounts team.'
                  : isStudent
                  ? 'Tap + to message a teacher of your class.'
                  : 'Tap + to choose a class and message a student.'
              }
              skeleton={loading}
            />
          }
          renderItem={({ item, index }) => (
            <ChatRow
              item={item}
              skeleton={loading}
              selected={selectedIds.includes(item.user_id)}
              first={index === 0}
              onPress={() => {
                if (selectionMode) toggleSelect(item.user_id);
                else
                  navigation.navigate('UserChats', {
                    contact: {
                      user_id: item.user_id,
                      name: item.name,
                      avatar: item.avatar,
                      subtitle: item.subtitle,
                    },
                    userRole,
                  });
              }}
              // Only a chat with messages has anything to delete.
              onLongPress={() => item.conversation_id && toggleSelect(item.user_id)}
            />
          )}
        />
      )}

      {/* Block confirmation */}
      <AppDialog
        visible={confirmBlock}
        title={`Block ${selectedIds.length === 1 ? selectedContacts[0]?.name ?? 'this chat' : `${selectedIds.length} chats`}?`}
        message="They won't be able to message you, and you won't get notifications from them. You can unblock them at any time."
        actions={[
          { text: 'Cancel', style: 'cancel', onPress: () => setConfirmBlock(false) },
          { text: 'Block', style: 'destructive', onPress: blockSelected },
        ]}
        onRequestClose={() => setConfirmBlock(false)}
      />

      {/* Delete confirmation */}
      <AppDialog
        visible={confirmDelete}
        title={`Delete ${selectedIds.length === 1 ? 'chat' : `${selectedIds.length} chats`}?`}
        message="The messages will be removed for you. The other person keeps their copy."
        actions={[
          { text: 'Cancel', style: 'cancel', onPress: () => setConfirmDelete(false) },
          { text: 'Delete', style: 'destructive', onPress: deleteSelected },
        ]}
        onRequestClose={() => setConfirmDelete(false)}
      />
    </SitePage>
  );
};

export default ChatsListScreen;

const s = StyleSheet.create({
  fill: { flex: 1 },

  rowLine: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  lastLine: { minHeight: 20, marginTop: 2 },
  name: { fontSize: 15, lineHeight: 20, fontWeight: '500', color: SITE.ink },
  nameUnread: { fontWeight: '700' },
  subject: { fontSize: 12, fontWeight: '400', color: SITE.muted },
  time: { fontSize: 12, lineHeight: 17, color: SITE.muted },
  timeUnread: { color: SITE.teal700, fontWeight: '600' },
  last: { fontSize: 13, lineHeight: 19, color: SITE.muted },
  lastUnread: { color: SITE.ink, fontWeight: '500' },
  lastBlocked: { color: SITE.red },
  unread: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: SITE.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: { fontSize: 11, lineHeight: 15, fontWeight: '700', color: SITE.white },
});
