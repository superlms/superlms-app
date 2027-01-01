import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { OptionLabel } from '../../components/OptionRow';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { SITE, SitePage } from '../more/siteLook';
import { getTeacherClassesSubjects, marksErrorMessage, type ClassSubject } from '../../api/marksApi';
import {
  createHomework,
  getTeacherHomework,
  updateHomework,
  homeworkErrorMessage,
  type HomeworkItem,
} from '../../api/homeworkApi';
import { OptionSheet } from '../admin/adminFormUi';
import { FieldName, FormField, HomeworkNote, formStyles } from './homeworkLook';
import { canChangeHomework } from './homeworkUi';
import { AppAlert } from '../../components/AppDialog';
import SavingButton, { afterTick, saveStateOf, useSavedFlash } from '../../components/SavingButton';

interface PickedFile {
  uri: string;
  name: string;
  type?: string;
}

// The class of homework being edited, as a picker option — used when it is no
// longer in the teacher's timetable, so the form can still show and keep it.
const ownTriple = (hw: HomeworkItem): ClassSubject => ({
  standard_id: hw.standard_id ?? 0,
  standard_name: hw.standard ?? '',
  section_id: hw.section_id ?? 0,
  section_name: hw.section ?? '',
  subject_id: hw.subject?.id ?? 0,
  subject_name: hw.subject?.name ?? '',
  label: [hw.subject?.name, hw.standard, hw.section].filter(Boolean).join(' · '),
});

// The attachment already on the homework. Its kind comes from the
// server; the name from the URL is only read for its extension.
const savedFile = (hw: HomeworkItem): PickedFile => ({
  uri: hw.file_url ?? '',
  name: hw.file_url?.split('?')[0].split('/').pop() ?? '',
  type: hw.file_type === 'image' ? 'image/*' : hw.file_type === 'pdf' ? 'application/pdf' : undefined,
});

// "Mathematics (10th A)": the subject exactly as the school wrote it, then its
// class and section, smaller and in brackets.
const tripleWords = (t: ClassSubject) =>
  t.subject_name
    ? { label: t.subject_name, note: [t.standard_name, t.section_name].filter(Boolean).join(' ') }
    : { label: t.label };

const tripleKey = (t: ClassSubject) => `${t.standard_id}:${t.section_id}:${t.subject_id}`;

const sameTriple = (a: ClassSubject | null, b: ClassSubject) =>
  !!a && a.standard_id === b.standard_id && a.section_id === b.section_id && a.subject_id === b.subject_id;

// What the attachment is called — Image, PDF, or File for anything else — and
// its icon. Never the file's name.
const fileKind = (f: PickedFile) => {
  const ext = f.name.includes('.') ? (f.name.split('.').pop() ?? '').toLowerCase() : '';
  if (f.type?.startsWith('image/') || /^(jpe?g|png|gif|webp|heic|heif|bmp)$/.test(ext)) {
    return { label: 'Image', icon: 'image' };
  }
  if (f.type === 'application/pdf' || ext === 'pdf') return { label: 'PDF', icon: 'file-text' };
  return { label: 'File', icon: 'file' };
};

// ── Loading ──────────────────────────────────────────────────────────────────
// A box as big as a field will be: what the field holds is laid out unseen in
// the field's own padding, and the box covers it.
const FieldSkeleton = ({
  style,
  radius,
  children,
}: {
  style: StyleProp<ViewStyle>;
  radius: number;
  children: React.ReactNode;
}) => (
  <View style={formStyles.wrap}>
    <View style={[style, s.unseen]}>{children}</View>
    <View style={s.skFill}>
      <Skeleton radius={radius} style={s.skBox} />
    </View>
  </View>
);

// The form while the classes load, at the size it will arrive: each field as tall
// as what it will hold — the homework being edited, or the placeholders.
const FormSkeleton = ({ editing }: { editing?: HomeworkItem }) => (
  <View
    style={s.form}
    pointerEvents="none"
    accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
  >
    <View style={s.card}>
      <FieldSkeleton style={formStyles.field} radius={27}>
        <OptionLabel
          {...(editing ? tripleWords(ownTriple(editing)) : { label: 'Choose a class and subject' })}
          style={s.fieldText}
          numberOfLines={1}
        />
      </FieldSkeleton>
      <FieldSkeleton style={[formStyles.field, s.titleField]} radius={24}>
        <Text style={[s.fieldText, s.tallText]}>{editing?.title?.replace(/\n/g, ' ') || 'e.g. Chapter 3 Exercise'}</Text>
      </FieldSkeleton>
      {!!editing?.description?.trim() && (
        <FieldSkeleton style={[formStyles.field, formStyles.tall]} radius={24}>
          <Text style={[s.fieldText, s.tallText]}>{editing.description}</Text>
        </FieldSkeleton>
      )}
      <Skeleton width="100%" height={70} radius={20} />
    </View>
    <Skeleton width="100%" height={52} radius={26} />
  </View>
);

// Opened with `{ homework }` it edits that homework; without, it adds a new one.
const AddHomeworkScreen = ({ navigation, route }: any) => {
  const editing: HomeworkItem | undefined = route?.params?.homework;

  const [triples, setTriples] = useState<ClassSubject[]>([]);
  const [loadingTriples, setLoadingTriples] = useState(true);
  const [triplesError, setTriplesError] = useState<string | null>(null);

  // What this teacher has already set today, to offer to edit it.
  const [today, setToday] = useState<HomeworkItem[]>([]);

  const [selected, setSelected] = useState<ClassSubject | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [title, setTitle] = useState(editing?.title ?? '');
  const [desc, setDesc] = useState(editing?.description ?? '');
  // New homework is its title alone; one already set with a description keeps it.
  const hasDesc = !!editing?.description?.trim();
  const descRef = useRef<TextInput>(null);
  const [file, setFile] = useState<PickedFile | null>(null);
  // The attachment the homework already has, until it is removed or replaced.
  const [keptFile, setKeptFile] = useState<PickedFile | null>(
    editing?.file_url ? savedFile(editing) : null,
  );
  const [submitting, setSubmitting] = useState(false);
  // Green with a tick for a moment once posted.
  const [saved, flashSaved] = useSavedFlash();

  const loadTriples = useCallback(async () => {
    setLoadingTriples(true);
    setTriplesError(null);
    try {
      const [list, recent] = await Promise.all([
        getTeacherClassesSubjects(),
        // Only for the "already added" question: the form works without it.
        editing ? null : getTeacherHomework(1).catch(() => null),
      ]);
      if (!editing) {
        setToday(recent?.homeworks ?? []);
        setTriples(list);
        return;
      }
      const own = ownTriple(editing);
      const match = list.find(t => sameTriple(own, t));
      setTriples(match ? list : [own, ...list]);
      setSelected(match ?? own);
    } catch (e: any) {
      setTriplesError(marksErrorMessage(e));
    } finally {
      setLoadingTriples(false);
    }
  }, [editing]);

  useEffect(() => {
    loadTriples();
  }, [loadTriples]);

  // A subject that already has today's homework: ask whether to edit that one.
  // On Cancel the choice stays, so a second homework can still be added.
  const pickTriple = (key: string) => {
    const t = triples.find(x => tripleKey(x) === key);
    if (!t) return;
    setSelected(t);
    if (editing) return;

    const added = today
      .filter(h => canChangeHomework(h) && sameTriple(ownTriple(h), t))
      .sort((a, b) => b.id - a.id)[0];
    if (!added) return;
    AppAlert.alert('Homework already added', 'Would you like to edit?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Edit', onPress: () => navigation.replace('AddHomework', { homework: added }) },
    ]);
  };

  const pickFile = () => {
    launchImageLibrary({ mediaType: 'mixed', quality: 0.8 }, res => {
      if (res.didCancel || res.errorCode) return;
      const asset = res.assets?.[0];
      if (!asset?.uri) return;
      setFile({
        uri: asset.uri,
        name: asset.fileName ?? `attachment.${(asset.type ?? 'image/jpeg').split('/')[1]}`,
        type: asset.type,
      });
    });
  };

  const handleSubmit = async () => {
    if (!selected) return AppAlert.alert('Select a class', 'Please choose a class & subject.');
    if (!title.trim()) return AppAlert.alert('Missing title', 'Please enter a homework title.');
    // The form was still open when the day ended.
    if (editing && !canChangeHomework(editing)) {
      return AppAlert.alert('Editing has closed', 'Homework can only be edited on the day it was set.');
    }

    const payload = {
      standard_id: selected.standard_id,
      section_id: selected.section_id,
      subject_id: selected.subject_id,
      title: title.trim(),
      description: desc.trim() || undefined,
    };

    setSubmitting(true);
    try {
      if (editing) {
        await updateHomework(editing.id, payload, file, !!editing.file_url && !keptFile);
        flashSaved();
        afterTick(() =>
          AppAlert.alert('Homework updated', 'Your changes were saved.', [
            { text: 'Done', onPress: () => navigation.goBack() },
          ]),
        );
      } else {
        await createHomework(payload, file);
        flashSaved();
        afterTick(() =>
          AppAlert.alert('Homework added', 'The homework was posted successfully.', [
            { text: 'Done', onPress: () => navigation.goBack() },
          ]),
        );
      }
    } catch (e: any) {
      AppAlert.alert(editing ? 'Could not save homework' : 'Could not add homework', homeworkErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  const shownFile = file ?? keptFile;

  const renderBody = () => {
    if (loadingTriples) return <FormSkeleton editing={editing} />;
    if (triplesError) {
      return (
        <View style={s.lone}>
          <HomeworkNote icon="cloud-offline-outline" title="Could not load" text={triplesError} action="Try again" onAction={loadTriples} />
        </View>
      );
    }
    if (triples.length === 0) {
      return (
        <View style={s.lone}>
          <HomeworkNote
            icon="book-outline"
            title="No subject assigned"
            text="No classes or subjects are assigned to you in the timetable yet."
          />
        </View>
      );
    }

    return (
      <>
        <ScrollView
          style={s.fill}
          contentContainerStyle={s.form}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={s.card}>
            {/* Class and subject */}
            <View style={formStyles.wrap}>
              <TouchableOpacity
                style={[formStyles.field, s.picker, (!!selected || pickerOpen) && formStyles.fieldOn]}
                activeOpacity={0.7}
                onPress={() => {
                  Keyboard.dismiss();
                  setPickerOpen(true);
                }}
                accessibilityRole="button"
              >
                <OptionLabel
                  {...(selected ? tripleWords(selected) : { label: 'Choose a class and subject' })}
                  style={[s.pickerText, !selected && s.placeholder]}
                  numberOfLines={1}
                />
                <VectorIcon iconSet="Ionicons" iconName="chevron-down" size={16} color={selected ? SITE.teal700 : SITE.hint} />
              </TouchableOpacity>
              <FieldName label="Class and subject" on={!!selected} />
            </View>

            {/* Title — the box grows a line at a time as the title wraps */}
            <FormField
              label="Title"
              value={title}
              style={s.titleField}
              maxLength={255}
              // Still one line of text, however it is pasted.
              onChangeText={t => setTitle(t.replace(/\n/g, ' '))}
              placeholder="e.g. Chapter 3 Exercise"
              submitBehavior={hasDesc ? 'submit' : 'blurAndSubmit'}
              returnKeyType={hasDesc ? 'next' : 'done'}
              onSubmitEditing={() => descRef.current?.focus()}
            />

            {/* Description — only on homework that was set with one */}
            {hasDesc && (
              <FormField
                ref={descRef}
                label="Description"
                tall
                value={desc}
                onChangeText={setDesc}
                placeholder="What should the class do?"
              />
            )}

            {/* Attachment — a new file stands in for the one the homework already has. */}
            <TouchableOpacity
              style={[s.attach, !!shownFile && s.attachOn]}
              activeOpacity={0.7}
              onPress={pickFile}
              accessibilityRole="button"
            >
              <View style={s.attachIcon}>
                <VectorIcon
                  iconSet={shownFile ? 'Feather' : 'Ionicons'}
                  iconName={shownFile ? fileKind(shownFile).icon : 'attach-outline'}
                  size={shownFile ? 18 : 20}
                  color={SITE.teal700}
                />
              </View>
              <View style={s.fill}>
                <Text style={s.attachTitle}>
                  {shownFile ? `${fileKind(shownFile).label} attached` : 'Add an attachment'}
                </Text>
                <Text style={s.attachSub}>{shownFile ? 'Tap to change it' : 'A photo or video from your gallery'}</Text>
              </View>
              {!!shownFile && (
                <TouchableOpacity
                  style={s.attachRemove}
                  onPress={() => (file ? setFile(null) : setKeptFile(null))}
                  hitSlop={8}
                  activeOpacity={0.6}
                  accessibilityRole="button"
                  accessibilityLabel="Remove attachment"
                >
                  <VectorIcon iconSet="Ionicons" iconName="close" size={17} color={SITE.muted} />
                </TouchableOpacity>
              )}
            </TouchableOpacity>

          </View>

          {/* Post — right under the form, as Submit Query is on Contact School */}
          <SavingButton
            state={saveStateOf(submitting, saved)}
            label={editing ? 'Save changes' : 'Post homework'}
            busyLabel={editing ? 'Saving changes' : 'Posting homework'}
            doneLabel={editing ? 'Saved' : 'Posted'}
            onPress={handleSubmit}
            style={s.postBtn}
            textStyle={s.postText}
          />

        </ScrollView>

        <OptionSheet
          visible={pickerOpen}
          title="Class and subject"
          options={triples.map(t => ({ key: tripleKey(t), ...tripleWords(t) }))}
          selected={selected ? [tripleKey(selected)] : []}
          onPick={pickTriple}
          onClose={() => setPickerOpen(false)}
        />
      </>
    );
  };

  return (
    <SitePage>
      <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <AttendanceHeader title={editing ? 'Edit Homework' : 'New Homework'} onBack={() => navigation.goBack()} />
        {renderBody()}
      </KeyboardAvoidingView>
    </SitePage>
  );
};

export default AddHomeworkScreen;

const s = StyleSheet.create({
  fill: { flex: 1 },

  // Form
  form: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 32, gap: 16 },
  card: {
    padding: 14,
    paddingTop: 10,
    gap: 13,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },
  lone: { paddingHorizontal: 16, paddingTop: 14 },

  // Title: room for a few lines
  titleField: { minHeight: 96, borderRadius: 24, lineHeight: 22 },

  // Class picker
  picker: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pickerText: { flex: 1, fontSize: 15, color: SITE.ink },
  placeholder: { color: SITE.hint },

  // Attachment
  attach: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: SITE.line,
    backgroundColor: SITE.white,
  },
  attachOn: { borderStyle: 'solid', borderColor: SITE.teal },
  attachIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: SITE.teal50 },
  attachTitle: { fontSize: 14, fontWeight: '600', color: SITE.ink },
  attachSub: { marginTop: 1, fontSize: 12.5, color: SITE.muted },
  attachRemove: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f4f7f6' },

  // Post — the sign-in button
  postBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: SITE.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  postText: { fontSize: 16, fontWeight: '600', color: SITE.white },

  // Loading: the fields' text as it will sit in them, unseen, under a grey box
  fieldText: { fontSize: 15 },
  tallText: { lineHeight: 22 },
  // Hidden by opacity: on Android a transparent colour draws text and borders black.
  unseen: { opacity: 0 },
  skFill: { position: 'absolute', top: 7, left: 0, right: 0, bottom: 0 },
  skBox: { width: '100%', height: '100%' },
});
