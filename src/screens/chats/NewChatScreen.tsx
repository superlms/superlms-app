import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, FlatList } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { DocNoData } from '../more/docUi';
import { MorePage } from '../more/moreLook';
import { SubjectsError } from '../subjects/SubjectsScreen';
import { type ChatContact, type ChatRole, chatErrorMessage, chatRoleOf, getChatContacts } from '../../api/chatApi';
import { chatStyles, PeopleSkeleton, PersonRow } from './chatUi';

/**
 * Starting a chat, from the + on Chats.
 *
 *  - A student picks one of the teachers who teach their class's subjects.
 *  - A teacher picks a class, then one of its students.
 *  - An admin, in Messages, picks one of the school's admins, sub-admins or
 *    accounts team — the people of the other roles, as on the web panel.
 *
 * The conversation opens in place of this screen, so going back from it lands
 * on Chats, where it now shows once a message has been sent.
 */

interface ClassGroup {
  key: string;
  label: string;
  students: ChatContact[];
}

// "NURSERY · SECTION A"
const classLabel = (c: ChatContact) =>
  [c.standard?.name, c.section?.name].filter(Boolean).join(' · ') || c.subtitle || 'Class';

const classKey = (c: ChatContact) =>
  c.standard || c.section ? `${c.standard?.id ?? 0}-${c.section?.id ?? 0}` : `label:${c.subtitle ?? ''}`;

const NewChatScreen = ({ navigation, route }: any) => {
  const userRole: ChatRole = chatRoleOf(route?.params?.userRole);
  const isTeacher = userRole === 'teacher';
  const isAdmin = userRole === 'admin';

  const [people, setPeople] = useState<ChatContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // The class a teacher has picked, before picking one of its students.
  const [pickedKey, setPickedKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPeople(await getChatContacts(userRole));
    } catch (e: any) {
      setError(chatErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [userRole]);

  useEffect(() => {
    load();
  }, [load]);

  const classes = useMemo<ClassGroup[]>(() => {
    if (!isTeacher) return [];
    const byKey = new Map<string, ClassGroup>();
    people.forEach(p => {
      const key = classKey(p);
      const group = byKey.get(key) ?? { key, label: classLabel(p), students: [] };
      group.students.push(p);
      byKey.set(key, group);
    });
    return [...byKey.values()].sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
  }, [people, isTeacher]);

  const picked = classes.find(c => c.key === pickedKey) ?? null;

  // The phone's back button steps from a class's students back to the classes.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (!picked) return false;
        setPickedKey(null);
        return true;
      });
      return () => sub.remove();
    }, [picked]),
  );

  const open = (p: ChatContact) =>
    navigation.replace('UserChats', {
      contact: {
        user_id: p.user_id,
        name: p.name,
        avatar: p.avatar,
        subtitle: p.subtitle,
        subjects: p.subjects,
        standard: p.standard,
        section: p.section,
      },
      userRole,
    });

  const title = isTeacher ? (picked ? picked.label : 'Choose a class') : isAdmin ? 'Choose a person' : 'Choose a teacher';
  const choosingClass = isTeacher && !picked;
  const list = isTeacher ? picked?.students ?? [] : people;

  const body = () => {
    if (loading) return <PeopleSkeleton />;
    if (error) return <SubjectsError message={error} onRetry={load} />;

    if (choosingClass) {
      return (
        <FlatList
          data={classes}
          keyExtractor={c => c.key}
          contentContainerStyle={chatStyles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <DocNoData
              icon="people-outline"
              title="No classes"
              subtitle="No classes are assigned to you in the timetable yet."
            />
          }
          renderItem={({ item, index }) => (
            <PersonRow
              title={item.label}
              detail={`${item.students.length} ${item.students.length === 1 ? 'student' : 'students'}`}
              first={index === 0}
              opens
              onPress={() => setPickedKey(item.key)}
            />
          )}
        />
      );
    }

    return (
      <FlatList
        data={list}
        keyExtractor={p => String(p.user_id)}
        contentContainerStyle={chatStyles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <DocNoData
            icon="chatbubbles-outline"
            title={isTeacher ? 'No students' : isAdmin ? 'No one to message yet' : 'No teachers yet'}
            subtitle={
              isTeacher
                ? 'There are no students in this class yet.'
                : isAdmin
                ? 'Your school has no one else on its admin or accounts panels yet.'
                : 'No teachers are assigned to your class subjects yet.'
            }
          />
        }
        renderItem={({ item, index }) => (
          <PersonRow
            title={item.name}
            detail={isTeacher ? null : item.subtitle}
            person={item}
            first={index === 0}
            opens
            onPress={() => open(item)}
          />
        )}
      />
    );
  };

  return (
    <MorePage title={title} onBack={() => (picked ? setPickedKey(null) : navigation.goBack())}>
      {body()}
    </MorePage>
  );
};

export default NewChatScreen;
