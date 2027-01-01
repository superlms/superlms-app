import React from 'react';
import { StudentSubjectList, SAMPLE_STUDENT_SUBJECTS } from '../subjects/subjectPages';

// Kept on the phone, so the list draws itself from its own subjects while it loads.
const KEEP = { name: 'syllabus:subjects:student', sample: SAMPLE_STUDENT_SUBJECTS };

// The subjects first, the same as Subjects; each opens onto its syllabus.
const StudentSyllabusScreen = ({ navigation }: any) => (
  <StudentSubjectList
    navigation={navigation}
    title="Syllabus"
    keep={KEEP}
    onOpen={sub =>
      navigation.navigate('SyllabusDetail', {
        subjectId: sub.id,
        subjectName: sub.name,
        subjectImage: sub.image,
      })
    }
  />
);

export default StudentSyllabusScreen;
