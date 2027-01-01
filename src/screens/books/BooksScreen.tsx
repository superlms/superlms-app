import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Skeleton } from '../../components/Skeleton';
import AppRefreshControl from '../../components/AppRefreshControl';
import { BarSpace } from '../../components/FloatingBar';
import { AnalyticsTabs } from '../analytics/analyticsLook';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { DocNoData } from '../more/docUi';
import { SitePage } from '../more/siteLook';
import { SubjectsError, subjectStyles as look, useCardsInRow, useCardWidth } from '../subjects/SubjectsScreen';
import { plural } from '../subjects/subjectsUi';
import BookCard, { BookCardSkeleton } from './BookCard';
import { resolveFileUrl } from './bookData';
import { getAllBooks, type ApiBook } from '../../api/booksApi';
import { getStoredRole } from '../../api/authApi';
import { AppAlert } from '../../components/AppDialog';

/**
 * A student's and a teacher's books, in the website's look as Subjects is: how
 * many there are in one card, then a card per book, two in a row, and for a teacher of more than one subject a row of subjects
 * over them.
 */

const TITLE = 'Books';
// Not a name a subject can have.
const ALL_KEY = '';

// How many books there are, and under it in how many subjects — for a teacher
// the classes too. With a subject's tab open it counts that subject's alone.
const CountCard = ({ books, showClass }: { books: ApiBook[]; showClass: boolean }) => {
  const subjects = new Set(books.map(b => b.subject?.name).filter(Boolean)).size;
  // By class alone: a book for the whole class has no section.
  const classes = new Set(books.map(b => b.standard?.id).filter(Boolean)).size;
  const line = [
    subjects > 0 && plural(subjects, 'subject'),
    showClass && classes > 0 && (classes === 1 ? '1 class' : `${classes} classes`),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={[look.card, look.summary]}>
      <Text style={look.kicker}>BOOKS ADDED</Text>
      <View style={[look.pctRow, s.totalRow]}>
        <Text style={look.total}>{books.length}</Text>
        <View style={look.fill}>
          <Text style={look.summaryTitle}>{books.length === 1 ? 'book' : 'books'}</Text>
          {!!line && <Text style={look.meta}>in {line}</Text>}
        </View>
      </View>
    </View>
  );
};

const CountCardSkeleton = () => (
  <View style={[look.card, look.summary, s.skCount]}>
    <Skeleton width={96} height={11} />
    <View style={[look.pctRow, s.totalRow]}>
      <Skeleton width={48} height={40} />
      <View style={look.skLines}>
        <Skeleton width={60} height={14} />
        <Skeleton width={110} height={12} />
      </View>
    </View>
  </View>
);

const BooksScreen = ({ navigation, route }: any) => {
  // Prefer role from navigation params, fall back to AsyncStorage. The API
  // already auto-scopes from the bearer token — role only drives UI variations
  // (teachers see class · section on each row).
  const paramRole: 'student' | 'teacher' | undefined = route?.params?.userRole;
  const [role, setRole] = useState<'student' | 'teacher'>(paramRole ?? 'student');

  const [books, setBooks] = useState<ApiBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string>('');
  const [activeSubject, setActiveSubject] = useState<string>(ALL_KEY);

  // The tabs are built from the books we actually got back — every subject the
  // caller is entitled to see, named as the school saved it, with how many
  // books each holds.
  const subjects = useMemo(() => {
    const counts = new Map<string, number>();
    books.forEach(b => {
      const name = b.subject?.name;
      if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
    });
    return Array.from(counts, ([name, count]) => ({ name, count })).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [books]);

  // A teacher's books can be filtered by subject once there is more than one; a
  // student's show as one list, as a teacher's do without tabs.
  const showTabs = role === 'teacher' && subjects.length > 1;

  // A refresh can take away the subject being looked at; fall back to All.
  const current =
    showTabs && subjects.some(sub => sub.name === activeSubject) ? activeSubject : ALL_KEY;

  const filtered = useMemo(
    () => (current === ALL_KEY ? books : books.filter(b => b.subject?.name === current)),
    [current, books],
  );

  const fetchBooks = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setLoading(true);
      setError('');
      try {
        // Resolve role lazily if it wasn't passed via nav params.
        if (!paramRole) {
          const stored = await getStoredRole();
          if (stored === 'teacher' || stored === 'student') setRole(stored);
        }
        setBooks(await getAllBooks());
      } catch (e: any) {
        console.log('[BooksScreen] ❌', e?.response?.data ?? e?.message);
        const message = e?.response?.data?.message ?? 'Failed to load books.';
        // A refresh that fails leaves the books already on the page.
        if (opts?.silent) AppAlert.alert(message);
        else setError(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [paramRole],
  );

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchBooks({ silent: true });
  }, [fetchBooks]);

  // Open the book in the in-app PDF reader (with go-to-page support); a book
  // with no PDF only says so.
  const openBook = useCallback(
    (book: ApiBook) => {
      if (!book.pdf_url) {
        AppAlert.alert('No PDF added yet');
        return;
      }
      navigation.navigate('BookReader', {
        url: resolveFileUrl(book.pdf_url),
        title: book.title,
      });
    },
    [navigation],
  );

  const isTeacher = role === 'teacher';
  const inRow = useCardsInRow();
  const cardWidth = useCardWidth();

  const content = () => {
    if (loading) {
      return (
        <>
          {isTeacher && (
            <View style={s.skTabs}>
              {[52, 84, 76].map(w => (
                <Skeleton key={w} width={w} height={36} radius={18} />
              ))}
            </View>
          )}
          <View style={[s.list, look.grid]}>
            <CountCardSkeleton />
            {[0, 1, 2, 3, 4, 5].map(i => (
              <BookCardSkeleton key={i} width={cardWidth} showClass={isTeacher} />
            ))}
          </View>
        </>
      );
    }

    if (error) {
      return <SubjectsError message={error} onRetry={() => fetchBooks()} />;
    }

    return (
      <>
        {showTabs && (
          <AnalyticsTabs
            tabs={[
              { key: ALL_KEY, label: `All  ${books.length}` },
              ...subjects.map(sub => ({ key: sub.name, label: `${sub.name}  ${sub.count}` })),
            ]}
            active={current}
            onChange={setActiveSubject}
          />
        )}

        <FlatList
          // The number in a row cannot change on a list already drawn.
          key={inRow}
          numColumns={inRow}
          columnWrapperStyle={s.row}
          data={filtered}
          keyExtractor={item => String(item.id)}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[s.list, filtered.length === 0 && look.scrollEmpty]}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => (
            <BookCard item={item} width={cardWidth} showClass={isTeacher} onViewPress={openBook} />
          )}
          ListHeaderComponent={
            filtered.length > 0 ? <CountCard books={filtered} showClass={isTeacher} /> : null
          }
          ListEmptyComponent={
            <DocNoData
              icon="book-outline"
              title="No books found"
              subtitle={
                isTeacher
                  ? 'No books for the classes and subjects you teach.'
                  : 'No books have been added for your class yet.'
              }
            />
          }
          ListFooterComponent={<BarSpace />}
        />
      </>
    );
  };

  return (
    <SitePage>
      <AttendanceHeader title={TITLE} onBack={() => navigation.goBack()} />
      {content()}
    </SitePage>
  );
};

export default BooksScreen;

const s = StyleSheet.create({
  list: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 32, gap: 12 },
  row: { gap: 12 },
  // Nothing under the count, as the student's bar is on Subjects.
  totalRow: { marginBottom: 0 },
  skCount: { width: '100%' },
  skTabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 2 },
});
