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
  width: number;
  showClass?: boolean; // a teacher's cards say the class and section
  onViewPress: (book: ApiBook) => void;
}

/**
 * One book as a subject's card is on Subjects: its subject's icon on top, then
 * the title, and at the foot the subject's name exactly as the school saved it —
 * for a teacher the class under it — with the arrow. Every card opens: the
 * book's PDF, or a popup saying none has been added yet.
 */
const BookCard = ({ item, width, showClass, onViewPress }: Props) => {
  const subject = item.subject?.name || null;
  const classLine =
    showClass && item.standard?.name
      ? [item.standard.name, item.section?.name].filter(Boolean).join(' · ')
      : null;

  return (
    <TouchableOpacity
      style={[look.card, look.subject, { width }]}
      onPress={() => onViewPress(item)}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={[item.title, subject, classLine].filter(Boolean).join(', ')}
    >
      <SubjectIcon image={item.subject?.image} size={42} />
      <Text style={look.name} numberOfLines={2}>
        {item.title}
      </Text>
      {/* At the bottom, so those of a row line up. */}
      <View style={look.barBox}>
        <View style={s.foot}>
          <View style={look.fill}>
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
        </View>
      </View>
    </TouchableOpacity>
  );
};

/** The card while the books load. */
export const BookCardSkeleton = ({ width, showClass }: { width: number; showClass?: boolean }) => (
  <View style={[look.card, look.subject, { width }]}>
    <Skeleton width={42} height={42} radius={9} />
    <Skeleton width="80%" height={16} />
    <View style={s.skFoot}>
      <Skeleton width="55%" height={13} />
      {showClass && <Skeleton width="35%" height={12} />}
    </View>
  </View>
);

export default BookCard;

const s = StyleSheet.create({
  foot: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  skFoot: { gap: 6 },
  subject: { fontSize: 13.5, lineHeight: 18, fontWeight: '500', color: SITE.text },
});
