import React from 'react';
import { plural } from '../subjects/subjectsUi';
import type { SubjectWithChapters } from '../subjects/subjectLists';
import { StudentSubjectList, SAMPLE_STUDENT_SUBJECTS } from '../subjects/subjectPages';
import { hasMaterial } from './contentUi';

// Kept on the phone, so the list draws itself from its own subjects while it loads.
const KEEP = { name: 'content:subjects:student', sample: SAMPLE_STUDENT_SUBJECTS };

// "3 of 10 topics with material" — how much of the subject there is to read.
const materialOf = (chapters: SubjectWithChapters['chapters']) => {
  const topics = chapters.flatMap(c => c.topics);
  if (topics.length === 0) return chapters.length > 0 ? 'No topics yet' : 'No chapters yet';
  const ready = topics.filter(hasMaterial).length;
  return ready > 0 ? `${ready} of ${plural(topics.length, 'topic')} with material` : 'No material yet';
};

// The subjects first, the same as Subjects; each opens onto its study material.
const StudentContentScreen = ({ navigation }: any) => (
  <StudentSubjectList
    navigation={navigation}
    title="Study Content"
    metaFor={sub => materialOf(sub.chapters)}
    totalFor={subjects => materialOf(subjects.flatMap(sub => sub.chapters))}
    keep={KEEP}
    onOpen={sub =>
      navigation.navigate('ContentDetail', {
        subjectId: sub.id,
        subjectName: sub.name,
        subjectImage: sub.image,
      })
    }
  />
);

export default StudentContentScreen;
