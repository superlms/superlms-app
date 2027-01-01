import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { SITE } from '../more/siteLook';
import { SubjectIcon } from '../subjects/subjectIcon';
import { subjectStyles as look } from '../subjects/SubjectsScreen';
import type { ApiBook } from '../../api/booksApi';

interface Props {
  item: ApiBook;
  showClass?: boolean; // a teacher's cards say the class and section
  onViewPress: (book: ApiBook) => void;
}

/**
 * One book in its own white card, as a subject is on Subjects: its subject's
 * icon in front, then the title, and under it the subject's name exactly as the
 * school saved it — and for a teacher the class it is for. Every card opens: the
 * book's PDF, or a popup saying none has been added yet.
 */
const BookCard = ({ item, showClass, onViewPress }: Props) => {
  const subject = item.subject?.name || null;
  const classLine =
    showClass && item.standard?.name
      ? [item.standard.name, item.section?.name].filter(Boolean).join(' · ')
      : null;

  return (
    <TouchableOpacity
      style={[look.card, s.row]}
      onPress={() => onViewPress(item)}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={[item.title, subject, classLine].filter(Boolean).join(', ')}
    >
      <SubjectIcon image={item.subject?.image} size={42} />

      <View style={s.body}>
        <Text style={look.name} numberOfLines={2}>
          {item.title}
        </Text>
        {!!subject && (
          <Text style={s.subject} numberOfLines={1}>
            {subject}
          </Text>
        )}
        {!!classLine && (
          <Text style={look.meta} numberOfLines={1}>
            {classLine}
          </Text>
        )}
      </View>

      <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={16} color={SITE.hint} />
    </TouchableOpacity>
  );
};

/** The card while the books load. */
export const BookCardSkeleton = ({ showClass }: { showClass?: boolean }) => (
  <View style={[look.card, s.row]}>
    <Skeleton width={42} height={42} radius={9} />
    <View style={[s.body, s.skBody]}>
      <Skeleton width="75%" height={16} />
      <Skeleton width="40%" height={13} />
      {showClass && <Skeleton width="30%" height={12} />}
    </View>
  </View>
);

export default BookCard;

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  body: { flex: 1, gap: 2 },
  skBody: { gap: 8 },
  subject: { fontSize: 13.5, lineHeight: 18, fontWeight: '500', color: SITE.text },
});
