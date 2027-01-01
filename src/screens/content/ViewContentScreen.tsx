import React, { useEffect, useState } from 'react';
import {
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Skeleton } from '../../components/Skeleton';
import { quietCaps } from '../../utils/quietCaps';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { ExamPart, examStyles } from '../exam/examLook';
import { DocNoData } from '../more/docUi';
import { SITE, SitePage } from '../more/siteLook';
import { subjectStyles as look } from '../subjects/SubjectsScreen';
import AttachmentPreviewModal from '../announcement/AttachmentPreviewModal';
import type { SyllabusTopic } from '../../api/contentApi';
import { ResourceRow } from './contentUi';
import { AppAlert } from '../../components/AppDialog';

const TITLE = 'Topic';

/**
 * A topic's study material in the website's look: where it sits and its name in
 * one card, then the image, the notes, and any link or PDF as rows, a card each. A teacher
 * gets an edit button in the header, which opens the topic's editor; a student
 * only reads.
 */
const ViewContentScreen = ({ navigation, route }: any) => {
  const topic: SyllabusTopic | undefined = route.params?.topic;
  const canEdit: boolean = !!route.params?.canEdit && !!topic;
  const chapterName = quietCaps(route.params?.chapterName);
  const subjectName: string = route.params?.subjectName ?? '';
  const topicName = quietCaps(topic?.name ?? route.params?.topicName);

  const content = topic?.content?.trim() ?? '';
  const imageUrl = topic?.imageUrl ?? null;
  const pdfUrl = topic?.pdfUrl ?? null;
  const link = topic?.link?.trim() ?? '';
  const hasAny = !!(content || imageUrl || pdfUrl || link);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  // The picture's place stays a skeleton until the picture has come.
  const [imageReady, setImageReady] = useState(false);
  useEffect(() => setImageReady(false), [imageUrl]);

  const openUrl = async (url: string) => {
    if (!url) return;
    try {
      await Linking.openURL(url);
    } catch {
      AppAlert.alert('Error', 'Unable to open the link on this device.');
    }
  };

  const kicker = [subjectName, chapterName].filter(Boolean).join(' · ');

  return (
    <SitePage>
      <AttendanceHeader
        title={TITLE}
        onBack={() => navigation.goBack()}
        right={
          canEdit
            ? {
                icon: 'create-outline',
                size: 18,
                label: 'Edit material',
                onPress: () =>
                  navigation.navigate('EditTopicContent', {
                    topic,
                    chapterName: route.params?.chapterName,
                    subjectName,
                    canEdit: true,
                    fromView: true,
                  }),
              }
            : undefined
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[look.scroll, !hasAny && look.scrollEmpty]}
      >
        {/* Where it sits, and what it is */}
        <View style={[look.card, look.summary]}>
          {!!kicker && <Text style={look.kicker}>{kicker.toUpperCase()}</Text>}
          <Text style={[examStyles.title, !!kicker && s.title]}>{topicName}</Text>
        </View>

        {!hasAny ? (
          <DocNoData
            icon="reader-outline"
            title="Nothing here yet"
            subtitle="Your teacher hasn't added study material for this topic yet."
          />
        ) : (
          <>
            {!!imageUrl && (
              <TouchableOpacity
                style={[look.card, s.picture]}
                activeOpacity={0.9}
                onPress={() => setPreviewUrl(imageUrl)}
                accessibilityRole="imagebutton"
                accessibilityLabel="Open the image"
              >
                <View>
                  <Image
                    source={{ uri: imageUrl }}
                    style={s.image}
                    resizeMode="cover"
                    onLoadEnd={() => setImageReady(true)}
                  />
                  {!imageReady && <Skeleton width="100%" height={200} radius={14} style={s.imageSkeleton} />}
                </View>
              </TouchableOpacity>
            )}

            {!!content && (
              <ExamPart title="Study notes" skeleton={false}>
                <Text style={s.notes} selectable>
                  {content}
                </Text>
              </ExamPart>
            )}

            {(!!link || !!pdfUrl) && (
              <ExamPart title="Resources" skeleton={false}>
                {!!link && (
                  <ResourceRow icon="link-outline" title="Open link" sub={link} onPress={() => openUrl(link)} first />
                )}
                {!!pdfUrl && (
                  <ResourceRow
                    icon="document-text-outline"
                    title="PDF document"
                    sub="Opens outside the app"
                    onPress={() => openUrl(pdfUrl)}
                    first={!link}
                  />
                )}
              </ExamPart>
            )}
          </>
        )}
      </ScrollView>

      <AttachmentPreviewModal
        visible={previewUrl !== null}
        accentColor={SITE.teal}
        imageUrl={previewUrl || undefined}
        onClose={() => setPreviewUrl(null)}
      />
    </SitePage>
  );
};

export default ViewContentScreen;

const s = StyleSheet.create({
  title: { marginTop: 4 },
  // The picture, a thin white frame of the card round it
  picture: { padding: 6 },
  image: { width: '100%', height: 200, borderRadius: 14, backgroundColor: SITE.teal50 },
  imageSkeleton: { position: 'absolute', top: 0, left: 0 },
  notes: { paddingBottom: 14, fontSize: 15, lineHeight: 24, color: SITE.text },
});
