import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  ToastAndroid,
  TouchableOpacity,
  View,
} from 'react-native';

import VectorIcon from '../../components/VectorIcon';
import { AppAlert } from '../../components/AppDialog';
import { HEADER_LINE } from '../../utils/theme';
import { DocNoData } from '../more/docUi';
import { MorePage, MoreSearch } from '../more/moreLook';
import { SITE } from '../more/siteLook';
import { SubjectsError } from '../subjects/SubjectsScreen';
import {
  type ChatContact,
  chatErrorMessage,
  chatRoleOf,
  forwardChatMessages,
  getChatContacts,
  sendChatMessage,
} from '../../api/chatApi';
import { fileUri, keepSentFile } from './chatFiles';
import { chatStyles, PeopleSkeleton, PersonRow } from './chatUi';

/**
 * Forward to…, for the messages picked in a conversation. Recent chats come
 * first, then everyone else this user can message; pick one or more and send.
 * Sent to one person, their conversation opens in place of this screen; sent
 * to several, it goes back to where the messages were picked.
 *
 * Files leave the server once they reach a phone, so messages with files go
 * again from this phone's copies, one after another to each person. Messages
 * (the admin app's) keeps its files on the server, which forwards them itself.
 */

// A picked message: its words, and its file on this phone.
export interface ForwardItem {
  id: number;
  body: string | null;
  file: { path: string; name: string; type: string } | null;
}

// By the name: a teacher's subjects, or a student's class · section.
const detailOf = (p: ChatContact) => [p.standard?.name, p.section?.name].filter(Boolean).join(' · ') || p.subtitle;

const ForwardScreen = ({ navigation, route }: any) => {
  const ids: number[] = route?.params?.ids ?? [];
  const items: ForwardItem[] = route?.params?.items ?? [];
  const userRole = chatRoleOf(route?.params?.userRole);
  const isAdmin = userRole === 'admin';

  const [people, setPeople] = useState<ChatContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<number[]>([]);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError(null);
    getChatContacts(userRole)
      .then(list => {
        // The server lists the latest conversation first.
        if (live) setPeople(list);
      })
      .catch(e => {
        if (live) setError(chatErrorMessage(e));
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [attempt, userRole]);

  const q = query.trim().toLowerCase();
  const list = q
    ? people.filter(p => p.name.toLowerCase().includes(q) || (detailOf(p) ?? '').toLowerCase().includes(q))
    : people;

  const toggle = (id: number) => setPicked(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));

  const send = async () => {
    if (!picked.length || sending) return;
    setSending(true);
    try {
      if (!isAdmin && items.some(item => item.file)) {
        for (const userId of picked) {
          for (const item of items) {
            const file = item.file
              ? { uri: fileUri(item.file.path), name: item.file.name, type: item.file.type }
              : null;
            const saved = await sendChatMessage(userId, {
              body: item.body ?? undefined,
              file,
              forwardedFrom: item.id,
            });
            // The copy sent keeps its own file on this phone, as anything sent does.
            if (file && saved.attachment) await keepSentFile(saved, file);
          }
        }
      } else {
        await forwardChatMessages(ids, picked, userRole);
      }
      if (Platform.OS === 'android') ToastAndroid.show('Forwarded', ToastAndroid.SHORT);
      const only = picked.length === 1 ? people.find(p => p.user_id === picked[0]) : null;
      if (only) {
        navigation.replace('UserChats', {
          contact: {
            user_id: only.user_id,
            name: only.name,
            avatar: only.avatar,
            subtitle: only.subtitle,
            subjects: only.subjects,
            standard: only.standard,
            section: only.section,
          },
          userRole,
        });
      } else {
        navigation.goBack();
      }
    } catch (e: any) {
      setSending(false);
      AppAlert.alert('Could not forward', chatErrorMessage(e));
    }
  };

  const pickedNames = picked
    .map(id => people.find(p => p.user_id === id)?.name)
    .filter(Boolean)
    .join(', ');

  return (
    <MorePage title="Forward to…" onBack={() => navigation.goBack()}>
      <MoreSearch value={query} onChangeText={setQuery} placeholder="Search" />

      {loading ? (
        <PeopleSkeleton />
      ) : error ? (
        <SubjectsError message={error} onRetry={() => setAttempt(a => a + 1)} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={p => String(p.user_id)}
          contentContainerStyle={chatStyles.list}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <DocNoData
              icon="chatbubbles-outline"
              title={q ? 'No one found' : 'No one to forward to'}
              subtitle={q ? 'Nothing matches that search.' : 'There is no one you can message yet.'}
            />
          }
          renderItem={({ item, index }) => (
            <PersonRow
              title={item.name}
              detail={detailOf(item)}
              person={item}
              first={index === 0}
              picked={picked.includes(item.user_id)}
              onPress={() => toggle(item.user_id)}
            />
          )}
        />
      )}

      {/* Who it goes to, and send */}
      {picked.length > 0 && (
        <View style={s.sendBar}>
          <Text style={s.sendNames} numberOfLines={1}>
            {pickedNames}
          </Text>
          <TouchableOpacity
            style={s.sendBtn}
            activeOpacity={0.85}
            disabled={sending}
            onPress={send}
            accessibilityRole="button"
            accessibilityLabel="Forward"
          >
            {sending ? (
              <ActivityIndicator size="small" color={SITE.white} />
            ) : (
              <VectorIcon iconSet="Ionicons" iconName="send" size={18} color={SITE.white} />
            )}
          </TouchableOpacity>
        </View>
      )}
    </MorePage>
  );
};

export default ForwardScreen;

const s = StyleSheet.create({
  // Under the list rather than over it, so the last person can still be picked
  sendBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: SITE.white,
    borderTopWidth: HEADER_LINE.borderBottomWidth,
    borderTopColor: HEADER_LINE.borderBottomColor,
  },
  sendNames: { flex: 1, fontSize: 14, lineHeight: 20, fontWeight: '500', color: SITE.ink },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: SITE.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
