import React from 'react';
import { StyleSheet, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import {
  getChapters,
  type SyllabusChapter,
  type SyllabusTopic,
  type TeacherCombo,
} from '../../api/contentApi';
import { Words } from '../exam/examUi';
import { SITE } from '../more/siteLook';
import { OutlineScreen, TopicLine } from '../subjects/chapterOutline';
import { comboChapters, comboClass } from '../subjects/outlineUi';
import { MaterialMarks, SAMPLE_CHAPTERS, hasMaterial, materialSummary } from './contentUi';

/**
 * One subject's study material, laid out like its syllabus, a line between
 * topics. A topic with material opens to be read — for a teacher (arriving with
 * a class-and-subject pair) with an edit button in the header; a teacher opens
 * an empty topic straight onto adding its material. While it loads, the page
 * draws itself as a skeleton from the chapters and topics it held last time on
 * this phone (or ordinary ones before that), under the subject's own name.
 */
const ContentDetailScreen = ({ navigation, route }: any) => {
  const combo: TeacherCombo | undefined = route?.params?.combo;
  const subjectId: number | undefined = route?.params?.subjectId;
  const subjectName: string = combo?.subjectName ?? route?.params?.subjectName ?? 'Subject';
  const teacher = !!combo;

  const openTopic = (chapter: SyllabusChapter, topic: SyllabusTopic) =>
    navigation.navigate(hasMaterial(topic) ? 'ViewContent' : 'EditTopicContent', {
      topic,
      chapterName: chapter.name,
      subjectName,
      canEdit: teacher,
    });

  return (
    <OutlineScreen
      navigation={navigation}
      headerTitle="Study Content"
      title={subjectName}
      subtitle={combo ? comboClass(combo) : null}
      image={combo ? combo.subjectImage : route?.params?.subjectImage}
      fetchChapters={() => (combo ? comboChapters(combo) : getChapters({ subject_id: subjectId }))}
      keep={{ name: `content:${combo ? combo.key : subjectId}`, sample: SAMPLE_CHAPTERS }}
      summaryExtra={materialSummary}
      emptyChapters={
        teacher
          ? {
              title: 'No chapters yet',
              subtitle: 'Add chapters and topics on the Syllabus screen, then add material to each topic here.',
            }
          : {
              title: 'No content yet',
              subtitle: `Study material for ${subjectName} will appear here once your teacher adds it.`,
            }
      }
      renderTopics={(chapter, number, skeleton = false) =>
        chapter.topics.map((topic, i) => {
          const ready = hasMaterial(topic);
          // A student has nothing to open in an empty topic, and is told so;
          // a teacher opens it to fill it.
          return (
            <TopicLine
              key={topic.id}
              label={`${number}.${i + 1}`}
              name={topic.name}
              muted={!teacher && !ready}
              first={i === 0}
              skeleton={skeleton}
              onPress={teacher || ready ? () => openTopic(chapter, topic) : undefined}
              right={
                ready ? (
                  <View style={s.right}>
                    <MaterialMarks topic={topic} skeleton={skeleton} />
                    {!skeleton && (
                      <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={15} color={SITE.hint} />
                    )}
                  </View>
                ) : (
                  <Words skeleton={skeleton} style={teacher ? s.add : s.nothing}>
                    {teacher ? 'Add' : 'Nothing yet'}
                  </Words>
                )
              }
            />
          );
        })
      }
    />
  );
};

export default ContentDetailScreen;

const s = StyleSheet.create({
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  add: { fontSize: 13, lineHeight: 20, fontWeight: '600', color: SITE.teal700 },
  nothing: { fontSize: 12.5, lineHeight: 20, color: SITE.hint },
});
