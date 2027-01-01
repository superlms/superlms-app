import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import SavingButton from '../../components/SavingButton';
import { apiErr, pickImage, pickPdf } from '../../utils/filePickers';
import { PickedFile } from '../../api/adminProfileApi';
import { ContentType, saveContent } from '../../api/adminContentLibApi';
import { AppAlert } from '../../components/AppDialog';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { AttachRow, contentForm as form } from '../content/contentUi';
import { examStyles } from '../exam/examLook';
import { FormField } from '../homework/homeworkLook';
import { SITE, SitePage } from '../more/siteLook';
import { subjectStyles as look } from '../subjects/SubjectsScreen';

/**
 * What a chapter or a topic holds to study, in the website's look: one text,
 * link, image or PDF, which takes the place of whatever it held before.
 */

const TYPES: { id: ContentType; label: string; icon: string }[] = [
  { id: 'text', label: 'Text', icon: 'text-outline' },
  { id: 'url', label: 'Link', icon: 'link-outline' },
  { id: 'image', label: 'Image', icon: 'image-outline' },
  { id: 'pdf', label: 'PDF', icon: 'document-outline' },
];

const AdminContentFormScreen = ({ navigation, route }: any) => {
  const targetType: 'chapter' | 'topic' = route.params?.targetType;
  const targetId: number = route.params?.targetId;
  const name: string = route.params?.name ?? '';
  const existing = route.params?.existing;

  const [cType, setCType] = useState<ContentType>(
    existing?.image ? 'image' : existing?.pdf ? 'pdf' : existing?.url ? 'url' : 'text',
  );
  const [text, setText] = useState<string>(existing?.text ?? '');
  const [url, setUrl] = useState<string>(existing?.url ?? '');
  const [image, setImage] = useState<PickedFile | null>(null);
  const [pdf, setPdf] = useState<PickedFile | null>(null);
  const [saving, setSaving] = useState(false);

  const choose = async (kind: 'image' | 'pdf') => {
    const f = kind === 'image' ? await pickImage() : await pickPdf();
    if (f) { if (kind === 'image') setImage(f); else setPdf(f); }
  };

  const save = async () => {
    if (cType === 'text' && !text.trim()) return AppAlert.alert('Required', 'Enter some text.');
    if (cType === 'url' && !url.trim()) return AppAlert.alert('Required', 'Enter a link.');
    if (cType === 'image' && !image) return AppAlert.alert('Required', 'Pick an image.');
    if (cType === 'pdf' && !pdf) return AppAlert.alert('Required', 'Pick a PDF.');
    setSaving(true);
    try {
      await saveContent({ target_type: targetType, target_id: targetId, content_type: cType, text, url, image, pdf });
      navigation.goBack();
    } catch (e) {
      AppAlert.alert('Error', apiErr(e, 'Could not save content.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SitePage>
      <KeyboardAvoidingView style={form.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <AttendanceHeader title="Set Content" onBack={() => navigation.goBack()} />
        <ScrollView
          style={form.fill}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={form.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {!!name && (
            <View style={[look.card, look.summary]}>
              <Text style={look.kicker}>{targetType === 'chapter' ? 'CHAPTER' : 'TOPIC'}</Text>
              <Text style={examStyles.title}>{name}</Text>
            </View>
          )}

          <View style={form.card}>
            <Text style={form.cardTitle}>Content type</Text>
            <View style={s.types}>
              {TYPES.map(t => {
                const active = cType === t.id;
                return (
                  <TouchableOpacity
                    key={t.id}
                    style={[s.type, active && s.typeOn]}
                    onPress={() => setCType(t.id)}
                    activeOpacity={0.75}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <VectorIcon iconSet="Ionicons" iconName={t.icon} size={15} color={active ? SITE.white : SITE.muted} />
                    <Text style={[s.typeText, active && s.typeTextOn]}>{t.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {cType === 'text' && (
              <FormField label="Text" tall value={text} onChangeText={setText} placeholder="Enter content text" />
            )}
            {cType === 'url' && (
              <FormField
                label="Link"
                value={url}
                // One address, however it is pasted.
                onChangeText={v => setUrl(v.replace(/\n/g, ''))}
                placeholder="https://..."
                keyboardType="url"
                autoCapitalize="none"
                autoCorrect={false}
                submitBehavior="blurAndSubmit"
                returnKeyType="done"
              />
            )}
            {cType === 'image' && (
              <AttachRow
                icon="image-outline"
                title={image ? image.name || 'Image' : 'Pick an image'}
                line={image ? 'Tap to change it' : 'From your gallery'}
                on={!!image}
                onPress={() => choose('image')}
                onRemove={image ? () => setImage(null) : undefined}
              />
            )}
            {cType === 'pdf' && (
              <AttachRow
                icon="document-text-outline"
                title={pdf ? pdf.name || 'PDF' : 'Pick a PDF'}
                line={pdf ? 'Tap to change it' : 'From your files'}
                on={!!pdf}
                onPress={() => choose('pdf')}
                onRemove={pdf ? () => setPdf(null) : undefined}
              />
            )}
            <Text style={form.note}>Saving replaces the existing content of this {targetType}.</Text>
          </View>

          <SavingButton label="Save Content" busy={saving} onPress={save} style={form.save} textStyle={form.saveText} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SitePage>
  );
};

export default AdminContentFormScreen;

const s = StyleSheet.create({
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  type: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SITE.line,
    backgroundColor: SITE.white,
  },
  typeOn: { borderColor: SITE.teal, backgroundColor: SITE.teal },
  typeText: { fontSize: 13.5, fontWeight: '600', color: SITE.muted },
  typeTextOn: { color: SITE.white },
});
