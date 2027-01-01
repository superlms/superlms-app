import React from 'react';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { useExamList } from '../exam/useExamList';
import { SitePage } from '../more/siteLook';
import { MarksExamList } from './marksLook';

/**
 * Marks, step one: the exams, in the website's look. An exam opens onto the
 * classes the teacher teaches (MarksClasses), and a class onto its students'
 * marks (MarksSheet).
 */

const UploadMarksScreen = ({ navigation }: any) => {
  const { exams, loading, error, onRefresh, onRetry, drawn } = useExamList('upload-marks');

  return (
    <SitePage>
      <AttendanceHeader title="Marks" onBack={() => navigation.goBack()} />
      <MarksExamList
        exams={exams}
        loading={loading}
        error={error}
        onRefresh={onRefresh}
        onRetry={onRetry}
        drawn={drawn}
        onPressExam={exam => navigation.navigate('MarksClasses', { exam })}
      />
    </SitePage>
  );
};

export default UploadMarksScreen;
