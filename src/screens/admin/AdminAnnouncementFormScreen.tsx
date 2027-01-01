import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { AppDialog } from '../../components/AppDialog';
import SavingButton, { saveStateOf } from '../../components/SavingButton';
import { apiErr, pickImage, pickPdf } from '../../utils/filePickers';
import { FONT_HEADING } from '../../utils/appFont';
import { PickedFile } from '../../api/adminProfileApi';
import {
  AdminAnnouncement,
  AnnouncementType,
  ClassOption,
  createAnnouncement,
  getAdminAnnouncements,
  updateAnnouncement,
} from '../../api/adminContentApi';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { FieldName, FormField, formStyles } from '../homework/homeworkLook';
import { SITE, SitePage } from '../more/siteLook';
import { OptionSheet, isPdfFile, withinOneMb } from './adminFormUi';
import { lastKnownClasses } from './AdminAnnouncementScreen';

/**
 * A new announcement, or one being edited, as the admin panel's form has it, in
 * the website's look: the title (up to 1000 characters) and content (up to
 * 3000), who it goes to — everyone, the teachers, or the students (all of them,
 * or one class) — and an image or PDF of up to 1 MB. On an edit the files
 * already on it show too; the cross takes one off when it is saved.
 */

const AUDIENCES: { key: AnnouncementType; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'user', label: 'Students' },
  { key: 'teacher', label: 'Teachers' },
];

const ALL_CLASSES = 'all';

/** A file on the announcement: a tap opens it where it can be, the cross takes it off. */
const FileRow = ({ pdf, line, onPress, onRemove }: { pdf: boolean; line: string; onPress?: () => void; onRemove: () => void }) => (
  <TouchableOpacity style={[s.attach, s.attachOn]} activeOpacity={0.7} disabled={!onPress} onPress={onPress}>
    <View style={s.attachIcon}>
      <VectorIcon
        iconSet="Ionicons"
        iconName={pdf ? 'document-text-outline' : 'image-outline'}
        size={19}
        color={SITE.teal700}
      />
    </View>
    <View style={s.flex}>
      <Text style={s.attachTitle}>{pdf ? 'PDF' : 'Image'}</Text>
      <Text style={s.attachSub}>{line}</Text>
    </View>
    <TouchableOpacity
      style={s.attachRemove}
      hitSlop={8}
      activeOpacity={0.6}
      onPress={onRemove}
      accessibilityRole="button"
      accessibilityLabel={`Remove ${pdf ? 'PDF' : 'image'}`}
    >
      <VectorIcon iconSet="Ionicons" iconName="close" size={17} color={SITE.muted} />
    </TouchableOpacity>
  </TouchableOpacity>
);

const AdminAnnouncementFormScreen = ({ navigation, route }: any) => {
  const item: AdminAnnouncement | undefined = route?.params?.item;
  const isEdit = !!item;

  const [name, setName] = useState(item?.announcement_name ?? '');
  const [content, setContent] = useState(item?.announcement_content ?? '');
  const [type, setType] = useState<AnnouncementType>(item?.type ?? 'all');
  const [standardId, setStandardId] = useState<number | null>(item?.standard_id ?? null);
  const [classes, setClasses] = useState<ClassOption[]>(lastKnownClasses());
  const [classOpen, setClassOpen] = useState(false);
  const [file, setFile] = useState<PickedFile | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [removePdf, setRemovePdf] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const contentRef = useRef<TextInput>(null);

  // The school's classes, for "Which students", when the list hasn't brought them.
  useEffect(() => {
    if (classes.length > 0) return;
    getAdminAnnouncements({ days: 1 })
      .then(r => setClasses(r.standards))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const className = classes.find(c => c.id === standardId)?.name ?? item?.standard_name ?? null;

  // A new file of a kind replaces the one of that kind on save.
  const newIsPdf = file ? isPdfFile(file) : false;
  const keptImage = !!item?.image_url && !removeImage && !(file && !newIsPdf);
  const keptPdf = !!item?.pdf_url && !removePdf && !(file && newIsPdf);

  const attach = async (kind: 'image' | 'pdf') => {
    setPickerOpen(false);
    const f = kind === 'image' ? await pickImage() : await pickPdf();
    if (f && withinOneMb(f)) {
      setFile(f);
      setError('');
    }
  };

  const pickType = (t: AnnouncementType) => {
    setType(t);
    // Leaving the students drops the class with them.
    if (t !== 'user') setStandardId(null);
  };

  const save = async () => {
    if (!name.trim()) {
      setError('Enter a title for the announcement.');
      return;
    }
    if (!content.trim()) {
      setError('Write the announcement content.');
      return;
    }

    setError('');
    setSaving(true);
    try {
      const payload = {
        announcement_name: name.trim(),
        announcement_content: content.trim(),
        type,
        standard_id: type === 'user' ? standardId : null,
        file,
        remove_image: isEdit && removeImage,
        remove_pdf: isEdit && removePdf,
      };
      if (isEdit) await updateAnnouncement(item!.id, payload);
      else await createAnnouncement(payload);
      setSuccessMsg(
        isEdit
          ? 'The announcement has been updated.'
          : 'The announcement has been posted to your school.',
      );
    } catch (e) {
      setError(apiErr(e, 'Could not save announcement.'));
    } finally {
      setSaving(false);
    }
  };

  const closeSuccess = () => {
    setSuccessMsg('');
    navigation.goBack();
  };

  const hasAnyFile = !!file || keptImage || keptPdf;

  return (
    <SitePage>
      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <AttendanceHeader
          title={isEdit ? 'Edit Announcement' : 'New Announcement'}
          onBack={() => navigation.goBack()}
        />

        <ScrollView
          style={s.flex}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={s.card}>
            <FormField
              label="Title"
              value={name}
              style={s.titleField}
              onChangeText={t => {
                setName(t);
                setError('');
              }}
              placeholder="What is this announcement about?"
              maxLength={1000}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => contentRef.current?.focus()}
            />

            <FormField
              ref={contentRef}
              label="Content"
              tall
              value={content}
              onChangeText={t => {
                setContent(t);
                setError('');
              }}
              placeholder="Write the announcement here..."
              maxLength={3000}
            />
          </View>

          {/* Audience, and for students which of them */}
          <View style={s.card}>
            <Text style={s.cardTitle}>Audience</Text>
            <View style={s.choices}>
              {AUDIENCES.map(a => {
                const on = a.key === type;
                return (
                  <TouchableOpacity
                    key={a.key}
                    style={[s.choice, on && s.choiceOn]}
                    activeOpacity={0.75}
                    onPress={() => pickType(a.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                  >
                    <Text style={[s.choiceText, on && s.choiceTextOn]} numberOfLines={1}>
                      {a.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {type === 'user' && (
              <View style={s.group}>
                <View style={formStyles.wrap}>
                  <TouchableOpacity
                    style={[formStyles.field, formStyles.fieldOn, s.picker]}
                    activeOpacity={0.7}
                    onPress={() => {
                      Keyboard.dismiss();
                      setClassOpen(true);
                    }}
                    accessibilityRole="button"
                  >
                    <Text style={s.pickerText} numberOfLines={1}>
                      {standardId ? className ?? 'Selected class' : 'All Classes'}
                    </Text>
                    <VectorIcon iconSet="Ionicons" iconName="chevron-down" size={16} color={SITE.teal700} />
                  </TouchableOpacity>
                  <FieldName label="Which students" on />
                </View>
                <Text style={s.hint}>
                  {standardId
                    ? `Only students of ${className ?? 'this class'} will see it.`
                    : 'Every student in the school will see it.'}
                </Text>
              </View>
            )}
          </View>

          {/* Attachments: what is already on it, the new file, and the way to add one */}
          <View style={s.card}>
            <Text style={s.cardTitle}>Attachment</Text>
            {keptImage && (
              <FileRow
                pdf={false}
                line="Tap to view"
                onPress={() => Linking.openURL(item!.image_url!)}
                onRemove={() => setRemoveImage(true)}
              />
            )}
            {keptPdf && (
              <FileRow
                pdf
                line="Tap to view"
                onPress={() => Linking.openURL(item!.pdf_url!)}
                onRemove={() => setRemovePdf(true)}
              />
            )}
            {!!file && <FileRow pdf={newIsPdf} line="New file" onRemove={() => setFile(null)} />}
            <TouchableOpacity
              style={s.attach}
              activeOpacity={0.7}
              onPress={() => {
                Keyboard.dismiss();
                setPickerOpen(true);
              }}
              accessibilityRole="button"
            >
              <View style={s.attachIcon}>
                <VectorIcon iconSet="Ionicons" iconName="attach-outline" size={20} color={SITE.teal700} />
              </View>
              <View style={s.flex}>
                <Text style={s.attachTitle}>{hasAnyFile ? 'Add or replace a file' : 'Add an attachment'}</Text>
                <Text style={s.attachSub}>An image or a PDF, up to 1 MB</Text>
              </View>
            </TouchableOpacity>
          </View>

          {!!error && <Text style={s.error}>{error}</Text>}

          <SavingButton
            state={saveStateOf(saving, false)}
            label={isEdit ? 'Update Announcement' : 'Post Announcement'}
            onPress={save}
            style={s.post}
            textStyle={s.postText}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <OptionSheet
        visible={pickerOpen}
        title="Attach a file"
        options={[
          { key: 'image', label: 'Image' },
          { key: 'pdf', label: 'PDF' },
        ]}
        selected={[]}
        onPick={k => attach(k as 'image' | 'pdf')}
        onClose={() => setPickerOpen(false)}
      />

      <OptionSheet
        visible={classOpen}
        title="Which students"
        options={[
          { key: ALL_CLASSES, label: 'All Classes' },
          ...classes.map(c => ({ key: String(c.id), label: c.name })),
        ]}
        selected={[standardId ? String(standardId) : ALL_CLASSES]}
        onPick={k => setStandardId(k === ALL_CLASSES ? null : Number(k))}
        onClose={() => setClassOpen(false)}
      />

      {/* Saved */}
      <AppDialog
        visible={!!successMsg}
        title={isEdit ? 'Announcement updated' : 'Announcement posted'}
        message={successMsg}
        actions={[{ text: 'Done', onPress: closeSuccess }]}
        onRequestClose={closeSuccess}
      />
    </SitePage>
  );
};

export default AdminAnnouncementFormScreen;

const s = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 32, gap: 14 },
  card: {
    padding: 14,
    gap: 13,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },
  cardTitle: {
    marginLeft: 4,
    fontFamily: FONT_HEADING,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: SITE.ink,
  },
  // Long titles wrap onto more lines.
  titleField: { borderRadius: 24, lineHeight: 22 },

  // Audience
  choices: { flexDirection: 'row', gap: 8 },
  choice: {
    flex: 1,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: SITE.line,
    backgroundColor: SITE.white,
  },
  choiceOn: { borderColor: SITE.teal, backgroundColor: SITE.teal },
  choiceText: { fontSize: 13.5, fontWeight: '600', color: SITE.muted },
  choiceTextOn: { color: SITE.white },
  group: { gap: 7 },
  picker: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pickerText: { flex: 1, fontSize: 15, color: SITE.ink },
  hint: { marginLeft: 6, fontSize: 12.5, lineHeight: 18, color: SITE.muted },

  // Attachment
  attach: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 20,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: SITE.line,
    backgroundColor: SITE.white,
  },
  attachOn: { borderStyle: 'solid', borderColor: SITE.teal },
  attachIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  attachTitle: { fontSize: 14, fontWeight: '600', color: SITE.ink },
  attachSub: { marginTop: 1, fontSize: 12.5, color: SITE.muted },
  attachRemove: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f4f7f6',
  },

  error: { marginLeft: 6, fontSize: 13, lineHeight: 18, color: SITE.red },

  // Post — the sign-in button
  post: {
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal,
  },
  postText: { fontSize: 16, fontWeight: '600', color: SITE.white },
});
