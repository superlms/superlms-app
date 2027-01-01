import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { ROW_LINE } from '../fees/feesLook';
import { SITE } from '../more/siteLook';
import { SubjectIcon } from '../subjects/subjectIcon';
import { subjectStyles as look } from '../subjects/SubjectsScreen';
import type { ApiBook } from '../../api/booksApi';

interface Props {
  item: ApiBook;
  isLast: boolean;
  showClass?: boolean; // a teacher's rows say the class and section
  onViewPress: (book: ApiBook) => void;
}

/**
 * One book as a class is on the teacher's Marks, a row of the one card they are
 * all in (BookList): its subject's icon in front, then the subject's name exactly
 * as the school saved it and, for a teacher, the class. The book's title is not
 * shown (user's ask of 2027-01-01) but where it has no subject. Every row opens: the book's PDF, or a popup saying none has been added yet.
 */
const BookRow = ({ item, isLast, showClass, onViewPress }: Props) => {
  const name = item.subject?.name || item.title;
  const classLine =
    showClass && item.standard?.name
      ? [item.standard.name, item.section?.name].filter(Boolean).join(' · ')
      : null;

  return (
    <TouchableOpacity
      style={[s.row, !isLast && s.rowLine]}
      onPress={() => onViewPress(item)}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={[name, classLine].filter(Boolean).join(', ')}
    >
      <SubjectIcon image={item.subject?.image} size={42} />
      <View style={s.body}>
        <Text style={look.name} numberOfLines={2}>
          {name}
        </Text>
        {!!classLine && (
          <Text style={s.cls} numberOfLines={1}>
            {classLine}
          </Text>
        )}
      </View>
      <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={16} color={SITE.hint} />
    </TouchableOpacity>
  );
};

/** The books in one white card, with a line between them. */
export const BookList = ({
  books,
  showClass,
  onViewPress,
}: {
  books: ApiBook[];
  showClass?: boolean;
  onViewPress: (book: ApiBook) => void;
}) => (
  <View style={[look.card, s.list]}>
    {books.map((book, i) => (
      <BookRow
        key={book.id}
        item={book}
        isLast={i === books.length - 1}
        showClass={showClass}
        onViewPress={onViewPress}
      />
    ))}
  </View>
);

/** The card while the books load. */
export const BookListSkeleton = ({ rows, showClass }: { rows: number; showClass?: boolean }) => (
  <View style={[look.card, s.list]}>
    {Array.from({ length: rows }, (_, i) => (
      <View key={i} style={[s.row, i < rows - 1 && s.rowLine]}>
        <Skeleton width={42} height={42} radius={9} />
        <View style={[s.body, s.skBody]}>
          <Skeleton width="55%" height={16} />
          {showClass && <Skeleton width="28%" height={13} />}
        </View>
      </View>
    ))}
  </View>
);

const s = StyleSheet.create({
  list: { paddingHorizontal: 16, paddingVertical: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: ROW_LINE },
  body: { flex: 1, gap: 2 },
  skBody: { gap: 8 },
  cls: { fontSize: 13.5, lineHeight: 18, fontWeight: '500', color: SITE.text },
});
