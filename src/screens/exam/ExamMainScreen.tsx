import React from 'react';
import { ScrollView } from 'react-native';
import { BarSpace } from '../../components/FloatingBar';
import { MorePage, MoreRow, moreStyles } from '../more/moreLook';

/**
 * The "Exams" hub — the way into everything exam-related, a row each as More is.
 * Students and teachers each have their own set of rows.
 */

const TITLE = 'Exams';

export interface HubEntry {
  title: string;
  sub: string;
  icon: string;
  route: string;
  params?: Record<string, any>;
}

const STUDENT_ENTRIES: HubEntry[] = [
  {
    title: 'Exams',
    sub: 'Upcoming, ongoing and completed exams',
    icon: 'calendar-outline',
    route: 'ExamsScreen',
  },
  {
    title: 'Exam Syllabus',
    sub: 'What each exam covers',
    icon: 'book-outline',
    route: 'ExamSyllabus',
  },
  {
    title: 'Date Sheet',
    sub: 'Which paper is on which day',
    icon: 'calendar-number-outline',
    route: 'DateSheet',
  },
  {
    title: 'Admit Card',
    sub: 'Download your admit card',
    icon: 'card-outline',
    route: 'AdmitCardScreen',
  },
  {
    title: 'Seating Plan',
    sub: 'Your room and seat for each paper',
    icon: 'grid-outline',
    route: 'SeatingPlanScreen',
  },
  {
    title: 'Exam Copy',
    sub: 'Your evaluated answer sheets',
    icon: 'document-text-outline',
    route: 'ExamCopyScreen',
  },
  {
    title: 'Report Card',
    sub: 'Your results and performance report',
    icon: 'stats-chart-outline',
    route: 'ReportCardScreen',
  },
];

export const ExamHub = ({ navigation, entries }: { navigation: any; entries: HubEntry[] }) => (
  <MorePage title={TITLE} onBack={() => navigation.goBack()}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={moreStyles.page}>
      {entries.map((item, i) => (
        <MoreRow
          key={item.title}
          icon={item.icon}
          title={item.title}
          body={item.sub}
          isLast={i === entries.length - 1}
          onPress={() => navigation.navigate(item.route, item.params)}
        />
      ))}
      <BarSpace />
    </ScrollView>
  </MorePage>
);

const ExamMainScreen = ({ navigation }: any) => <ExamHub navigation={navigation} entries={STUDENT_ENTRIES} />;

export default ExamMainScreen;
