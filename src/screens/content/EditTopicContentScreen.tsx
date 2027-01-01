import React, { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, ScrollView, Text, View } from 'react-native';
import { quietCaps } from '../../utils/quietCaps';
import { pickImage, pickPdf } from '../../utils/filePickers';
import AttachmentPreviewModal from '../announcement/AttachmentPreviewModal';
import {
  updateTopicContent,
  contentErrorMessage,
  type SyllabusTopic,
  type ContentFile,
} from '../../api/contentApi';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { examStyles } from '../exam/examLook';
import { FormField } from '../homework/homeworkLook';
import { SITE, SitePage } from '../more/siteLook';
import { subjectStyles as look } from '../subjects/SubjectsScreen';
import { AttachRow, contentForm as form, hasMaterial } from './contentUi';
import { AppAlert } from '../../components/AppDialog';
import SavingButton, { afterTick, saveStateOf, useSavedFlash } from '../../components/SavingButton';

const TITLE = 'Topic Content';

/**
 * A topic's study material to write, in the website's look: the topic in a card
 * at the top, then the notes and the link as pill fields, an image and a PDF,
 * and Save underneath.
 *
 * Opened from a topic with no material yet, or from a topic's page with its
 * edit button. Saving shows the topic's page with what was saved; material
 * cleared to nothing goes back to the topics. Chapters and topics themselves
 * are made on the Syllabus screen.
 */
const EditTopicContentScreen = ({ navigation, route }: any) => {
  const topic: SyllabusTopic = route.params?.topic;
  const chapterName = quietCaps(route.params?.chapterName);
  const subjectName: string = route.params?.subjectName ?? '';
  const fromView: boolean = !!route.params?.fromView;

  const [content, setContent] = useState(topic?.content ?? '');
  const [link, setLink] = useState(topic?.link ?? '');
  // A newly picked file, or the one the topic has (by its link), or none.
  const [image, setImage] = useState<ContentFile | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(topic?.imageUrl ?? null);
  const [pdf, setPdf] = useState<ContentFile | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(topic?.pdfUrl ?? null);
  const [saving, setSaving] = useState(false);
  // Green with a tick for a moment once saved.
  const [savedNow, flashSaved] = useSavedFlash();
  const [preview, setPreview] = useState<string | null>(null);

  const hadMaterial = !!topic && hasMaterial(topic);
  const hasImage = !!image || !!imageUrl;
  const hasPdf = !!pdf || !!pdfUrl;

  // ── Attach ────────────────────────────────────────────────────────────────
  const attachImage = async () => {
    const f = await pickImage();
    if (!f?.uri) return;
    setImage({ uri: f.uri, name: f.name || 'topic-image.jpg', type: f.type ?? undefined });
    setImageUrl(null);
  };

  const attachPdf = async () => {
    const f = await pickPdf();
    if (!f?.uri) return;
    setPdf({ uri: f.uri, name: f.name || 'topic.pdf', type: f.type ?? 'application/pdf' });
    setPdfUrl(null);
  };

  const openPdf = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      AppAlert.alert('Error', 'Unable to open the PDF on this device.');
    }
  };

  // ── Save ──────────────────────────────────────────────────────────────────
  const save = async () => {
    if (saving || !topic) return;
    const empty = !content.trim() && !link.trim() && !hasImage && !hasPdf;
    if (empty && !hadMaterial) {
      AppAlert.alert('Nothing to save', 'Add notes, a link, an image or a PDF first.');
      return;
    }
    setSaving(true);
    try {
      const saved = await updateTopicContent(topic.id, {
        name: topic.name,
        content: content.trim(),
        link: link.trim(),
        order: topic.order,
        image,
        pdf,
        removeImage: !hasImage && !!topic.imageUrl,
        removePdf: !hasPdf && !!topic.pdfUrl,
      });
      const params = { topic: saved, chapterName: route.params?.chapterName, subjectName, canEdit: true };
      // The tick has a moment on the button, then the page moves on.
      flashSaved();
      afterTick(() => {
        if (hasMaterial(saved)) {
          // Back to the topic's page, now showing what was saved.
          if (fromView) navigation.popTo('ViewContent', params);
          else navigation.replace('ViewContent', params);
        } else {
          // Nothing left to read: back to the topics.
          navigation.pop(fromView ? 2 : 1);
        }
      });
    } catch (e: any) {
      AppAlert.alert('Error', contentErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const where = [subjectName, chapterName].filter(Boolean).join(' · ');

  return (
    <SitePage>
      <KeyboardAvoidingView style={form.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <AttendanceHeader title={TITLE} onBack={() => navigation.goBack()} />
        <ScrollView
          style={form.fill}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={form.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* Which topic this is */}
          <View style={[look.card, look.summary]}>
            {!!where && <Text style={look.kicker}>{where.toUpperCase()}</Text>}
            <Text style={examStyles.title}>{quietCaps(topic?.name)}</Text>
          </View>

          <View style={form.card}>
            <FormField
              label="Study notes"
              tall
              value={content}
              onChangeText={setContent}
              placeholder="Write the study material for this topic..."
            />
            <FormField
              label="Link"
              value={link}
              // One address, however it is pasted.
              onChangeText={t => setLink(t.replace(/\n/g, ''))}
              placeholder="https:// — a page, Drive file or video"
              keyboardType="url"
              autoCapitalize="none"
              autoCorrect={false}
              submitBehavior="blurAndSubmit"
              returnKeyType="done"
            />
          </View>

          {/* The files: a tap looks at the one there, or picks one */}
          <View style={form.card}>
            <Text style={form.cardTitle}>Attachments</Text>
            <AttachRow
              icon="image-outline"
              title={hasImage ? 'Image' : 'Add an image'}
              line={hasImage ? 'Tap to see it' : 'Optional, from your gallery'}
              on={hasImage}
              onPress={hasImage ? () => setPreview(image?.uri ?? imageUrl) : attachImage}
              onRemove={
                hasImage
                  ? () => {
                      setImage(null);
                      setImageUrl(null);
                    }
                  : undefined
              }
            />
            <AttachRow
              icon="document-text-outline"
              title={hasPdf ? 'PDF' : 'Add a PDF'}
              line={!hasPdf ? 'Optional, from your files' : pdfUrl ? 'Tap to open it' : 'New file'}
              on={hasPdf}
              onPress={!hasPdf ? attachPdf : pdfUrl ? () => openPdf(pdfUrl) : undefined}
              onRemove={
                hasPdf
                  ? () => {
                      setPdf(null);
                      setPdfUrl(null);
                    }
                  : undefined
              }
            />
          </View>

          <SavingButton
            state={saveStateOf(saving, savedNow)}
            label="Save Content"
            busyLabel="Saving content"
            doneLabel="Content saved"
            onPress={save}
            style={form.save}
            textStyle={form.saveText}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <AttachmentPreviewModal
        visible={preview !== null}
        accentColor={SITE.teal}
        imageUrl={preview || undefined}
        onClose={() => setPreview(null)}
      />
    </SitePage>
  );
};

export default EditTopicContentScreen;
