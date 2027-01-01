import React from 'react';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { SitePage } from '../more/siteLook';
import { MarksExamList } from '../teacherUpload/marksLook';
import { sortExams } from './examUi';
import { useExamList } from './useExamList';

/**
 * Date Sheet, for students and teachers: the exams as on the Exams screen, each
 * opening onto its papers day by day (ExamDateSheet) — for a teacher, those of
 * their own subjects.
 *
 * Route params:
 *   teacher – true when a teacher opens it from their Exams
 */

const DateSheetScreen = ({ navigation, route }: any) => {
  const teacher = !!route?.params?.teacher;
  const { exams, loading, error, onRefresh, onRetry, drawn } = useExamList(teacher ? 'datesheet:teacher' : 'datesheet');

  return (
    <SitePage>
      <AttendanceHeader title="Date Sheet" onBack={() => navigation.goBack()} />
      <MarksExamList
        exams={exams}
        loading={loading}
        error={error}
        onRefresh={onRefresh}
        onRetry={onRetry}
        drawn={drawn}
        order={sortExams}
        onPressExam={exam => navigation.navigate('ExamDateSheet', { exam, teacher })}
        emptySubtitle={
          teacher
            ? 'Exams set for the classes and subjects you teach will appear here.'
            : 'Exams the school schedules for your class will appear here.'
        }
      />
    </SitePage>
  );
};

export default DateSheetScreen;
