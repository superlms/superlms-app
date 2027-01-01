import React from 'react';
import { TeacherSubjectList, SAMPLE_TEACHER_SUBJECTS } from '../subjects/subjectPages';

// Kept on the phone, so the list draws itself from its own subjects while it loads.
const KEEP = { name: 'syllabus:subjects:teacher', sample: SAMPLE_TEACHER_SUBJECTS };

// The classes and subjects taught first; each opens onto its syllabus, where
// the edit button leads on to managing it.
const TeacherSyllabusScreen = ({ navigation }: any) => (
  <TeacherSubjectList
    navigation={navigation}
    title="Syllabus"
    keep={KEEP}
    onOpen={combo => navigation.navigate('SyllabusDetail', { combo })}
  />
);

export default TeacherSyllabusScreen;
