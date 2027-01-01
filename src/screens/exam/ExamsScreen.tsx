import React from 'react';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { SitePage } from '../more/siteLook';
import { MarksExamList } from '../teacherUpload/marksLook';
import { sortExams } from './examUi';
import { useExamList } from './useExamList';

/**
 * Exams, for students and teachers, in the website's look as Marks is: a card
 * per exam — under way first, then the soonest — each opening onto what it is
 * (ExamDetail).
 *
 * Route params:
 *   teacher – true when a teacher opens it from their Exams
 */

const ExamsScreen = ({ navigation, route }: any) => {
  const teacher = !!route?.params?.teacher;
  const { exams, loading, error, onRefresh, onRetry, drawn } = useExamList(teacher ? 'exams:teacher' : 'exams');

  return (
    <SitePage>
      <AttendanceHeader title="Exams" onBack={() => navigation.goBack()} />
      <MarksExamList
        exams={exams}
        loading={loading}
        error={error}
        onRefresh={onRefresh}
        onRetry={onRetry}
        drawn={drawn}
        order={sortExams}
        onPressExam={exam => navigation.navigate('ExamDetail', { examId: exam.id, exam, teacher })}
        emptySubtitle={
          teacher
            ? 'Exams set for the classes and subjects you teach will appear here.'
            : 'Exams the school schedules for your class will appear here.'
        }
      />
    </SitePage>
  );
};

export default ExamsScreen;
