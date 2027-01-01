import React from 'react';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { SitePage } from '../more/siteLook';
import { MarksExamList } from '../teacherUpload/marksLook';
import { sortExams } from './examUi';
import { useExamList } from './useExamList';

/**
 * Exam Syllabus, for students and teachers: the exams as on the Exams screen.
 * An exam opens onto its subjects (ExamSyllabusSubjects), and a subject onto the
 * chapters the exam covers (ExamSyllabusChapters) — a student's class, or the
 * teacher's own classes and subjects.
 *
 * Route params:
 *   teacher – true when a teacher opens it from their Exams
 */

const ExamSyllabusScreen = ({ navigation, route }: any) => {
  const teacher = !!route?.params?.teacher;
  const { exams, loading, error, onRefresh, onRetry, drawn } = useExamList(teacher ? 'syllabus:teacher' : 'syllabus');

  return (
    <SitePage>
      <AttendanceHeader title="Exam Syllabus" onBack={() => navigation.goBack()} />
      <MarksExamList
        exams={exams}
        loading={loading}
        error={error}
        onRefresh={onRefresh}
        onRetry={onRetry}
        drawn={drawn}
        order={sortExams}
        onPressExam={exam => navigation.navigate('ExamSyllabusSubjects', { exam, teacher })}
        emptySubtitle={
          teacher
            ? 'Exams set for the classes and subjects you teach will appear here.'
            : 'Exams the school schedules for your class will appear here.'
        }
      />
    </SitePage>
  );
};

export default ExamSyllabusScreen;
