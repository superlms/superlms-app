import React from 'react';
import { useExamList } from '../exam/useExamList';
import { MorePage } from '../more/moreLook';
import { MarksExamList } from './marksLook';

/**
 * Upload Copy, step one: the exams as Marks lists them, but straight on the
 * page with a line between them, as More's other pages are. An exam opens onto
 * the classes the teacher teaches (CopyClasses), and a class onto its
 * students' copies (CopySheet).
 */

const UploadCopyScreen = ({ navigation }: any) => {
  const { exams, loading, error, onRefresh, onRetry, drawn } = useExamList('upload-copies');

  return (
    <MorePage title="Upload Copy" onBack={() => navigation.goBack()}>
      <MarksExamList
        plain
        exams={exams}
        loading={loading}
        error={error}
        onRefresh={onRefresh}
        onRetry={onRetry}
        drawn={drawn}
        onPressExam={exam => navigation.navigate('CopyClasses', { exam })}
      />
    </MorePage>
  );
};

export default UploadCopyScreen;
