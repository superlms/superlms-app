import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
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
import { quietCaps } from '../../utils/quietCaps';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { SITE, SitePage } from '../more/siteLook';
import { getTeacherClassesSubjects, marksErrorMessage, type ClassSubject } from '../../api/marksApi';
import {
  createHomework,
  updateHomework,
  homeworkErrorMessage,
  type HomeworkItem,
} from '../../api/homeworkApi';
import { FieldName, FormField, HomeworkNote, formStyles } from './homeworkLook';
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

// "Mathematics · 10th A"
const tripleLabel = (t: ClassSubject) => {
  const cls = [t.standard_name, t.section_name].filter(Boolean).join(' ');
  return t.subject_name ? [quietCaps(t.subject_name), cls].filter(Boolean).join(' · ') : t.label;
};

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
        <Text style={s.fieldText} numberOfLines={1}>
          {editing ? tripleLabel(ownTriple(editing)) : 'Choose a class and subject'}
        </Text>
      </FieldSkeleton>
      <FieldSkeleton style={formStyles.field} radius={27}>
        <Text style={s.fieldText}>{editing?.title?.replace(/\n/g, ' ') || 'e.g. Chapter 3 Exercise'}</Text>
      </FieldSkeleton>
      <FieldSkeleton style={[formStyles.field, formStyles.tall]} radius={24}>
        <Text style={[s.fieldText, s.tallText]}>{editing?.description || 'What should the class do?'}</Text>
      </FieldSkeleton>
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

  const [selected, setSelected] = useState<ClassSubject | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  // Where the class field sits in the form's card, so its menu can open over it.
  const [cardY, setCardY] = useState(0);
  const [pickerY, setPickerY] = useState(0);
  const [pickerFieldY, setPickerFieldY] = useState(0);
  const [title, setTitle] = useState(editing?.title ?? '');
  const [desc, setDesc] = useState(editing?.description ?? '');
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
      const list = await getTeacherClassesSubjects();
      if (!editing) {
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
          <View style={s.card} onLayout={e => setCardY(e.nativeEvent.layout.y)}>
            {/* Class and subject */}
            <View style={formStyles.wrap} onLayout={e => setPickerY(e.nativeEvent.layout.y)}>
              <TouchableOpacity
                style={[formStyles.field, s.picker, (!!selected || pickerOpen) && formStyles.fieldOn]}
                activeOpacity={0.7}
                onLayout={e => setPickerFieldY(e.nativeEvent.layout.y)}
                onPress={() => setPickerOpen(true)}
                accessibilityRole="button"
              >
                <Text style={[s.pickerText, !selected && s.placeholder]} numberOfLines={1}>
                  {selected ? tripleLabel(selected) : 'Choose a class and subject'}
                </Text>
                <VectorIcon iconSet="Ionicons" iconName="chevron-down" size={16} color={selected ? SITE.teal700 : SITE.hint} />
              </TouchableOpacity>
              <FieldName label="Class and subject" on={!!selected} />
            </View>

            {/* Title — the box grows a line at a time as the title wraps */}
            <FormField
              label="Title"
              value={title}
              // Still one line of text, however it is pasted.
              onChangeText={t => setTitle(t.replace(/\n/g, ' '))}
              placeholder="e.g. Chapter 3 Exercise"
              submitBehavior="submit"
              returnKeyType="next"
              onSubmitEditing={() => descRef.current?.focus()}
            />

            {/* Description — grows with the text too */}
            <FormField
              ref={descRef}
              label="Description"
              tall
              value={desc}
              onChangeText={setDesc}
              placeholder="What should the class do?"
            />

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

          {/* Class menu: opens over the field, starting at its top line. It
              lives at the form level (not inside the field's box) so Android
              still takes taps on the part that hangs below the field. */}
          {pickerOpen && (
            <>
              <Pressable style={s.backdrop} onPress={() => setPickerOpen(false)} />
              <View style={[s.menu, { top: cardY + pickerY + pickerFieldY }]}>
                <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                  {triples.map((t, i) => {
                    const active = sameTriple(selected, t);
                    return (
                      <TouchableOpacity
                        key={`${t.standard_id}:${t.section_id}:${t.subject_id}`}
                        style={[s.option, i < triples.length - 1 && s.optionDivider]}
                        activeOpacity={0.6}
                        onPress={() => {
                          setSelected(t);
                          setPickerOpen(false);
                        }}
                      >
                        <Text style={[s.optionText, active && s.optionTextActive]}>{tripleLabel(t)}</Text>
                        {active && (
                          <VectorIcon iconSet="Ionicons" iconName="checkmark" size={16} color={SITE.teal} />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            </>
          )}
        </ScrollView>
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

  // Form — grows to the full height so the class menu's backdrop covers it.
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

  // Class picker
  picker: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pickerText: { flex: 1, fontSize: 15, color: SITE.ink },
  placeholder: { color: SITE.hint },

  // Class menu, over the field
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  menu: {
    position: 'absolute',
    // Over the field: the page's side, the card's edge and its padding.
    left: 31,
    right: 31,
    maxHeight: 320,
    paddingHorizontal: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
    boxShadow: '0 18px 40px -14px rgba(12,38,32,0.35)',
  },
  option: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 },
  optionDivider: { borderBottomWidth: 1, borderBottomColor: '#edf2f0' },
  optionText: { flex: 1, fontSize: 15, color: SITE.ink },
  optionTextActive: { color: SITE.teal700, fontWeight: '600' },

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
