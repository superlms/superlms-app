import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import SavingButton from '../../components/SavingButton';
import { AppAlert, AppDialog } from '../../components/AppDialog';
import { apiErr, pickPdf } from '../../utils/filePickers';
import { PickedFile } from '../../api/adminProfileApi';
import { AdminRules, RuleFile, removeAdminRulesFile, saveAdminRules } from '../../api/adminRulesApi';
import { FormField } from '../homework/homeworkLook';
import { MoreLink, MorePage, MoreRow, MoreSection, moreStyles } from '../more/moreLook';
import { SITE } from '../more/siteLook';
import { confirmDestructive } from './adminFormUi';

/**
 * Rules & Regulations, edited as the web panel's editor has them: the
 * sections (a heading of up to 255 characters and its description; one at
 * least), additional information (a key and a value), and PDFs of up to 2 MB
 * with a title each. With nothing saved yet it opens on the standard school
 * rules, as the panel does. A saved PDF comes off straight away with its
 * cross, as on the panel; everything else waits for Save, which keeps the
 * saved PDFs and adds the new ones.
 *
 * Route params: rules – as the page loaded them.
 */

const TWO_MB = 2 * 1024 * 1024;

// Each row keeps its id, so taking one off leaves the others' boxes as they are.
let nextId = 1;
const rowId = () => nextId++;

type Section = { id: number; head: string; desc: string };
type Info = { id: number; key: string; value: string };
type NewFile = { id: number; title: string; file: PickedFile };

// "PDF · 0.4 MB"
const fileSub = (type?: string | null, size?: number | null) =>
  [(type || 'pdf').toUpperCase(), size ? `${(size / 1048576).toFixed(1)} MB` : null].filter(Boolean).join(' · ');

const AdminRulesFormScreen = ({ navigation, route }: any) => {
  const rules: AdminRules | undefined = route?.params?.rules;
  const usingDefaults = !!rules?.using_defaults;
  const isCreate = !rules?.exists;

  const [sections, setSections] = useState<Section[]>(() => {
    const list = (rules?.sections ?? []).map(sec => ({ id: rowId(), head: sec.head ?? '', desc: sec.desc ?? '' }));
    return list.length ? list : [{ id: rowId(), head: '', desc: '' }];
  });
  const [info, setInfo] = useState<Info[]>(() =>
    (rules?.additional_info ?? []).map(a => ({ id: rowId(), key: a.key ?? '', value: a.value ?? '' })),
  );
  const [savedFiles, setSavedFiles] = useState<RuleFile[]>(rules?.exists ? rules.files ?? [] : []);
  const [newFiles, setNewFiles] = useState<NewFile[]>([]);
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const setSection = (i: number, patch: Partial<Section>) => {
    setSections(prev => prev.map((sec, j) => (j === i ? { ...sec, ...patch } : sec)));
    setError('');
  };
  // The panel keeps at least one section.
  const removeSection = (i: number) => setSections(prev => (prev.length > 1 ? prev.filter((_, j) => j !== i) : prev));

  const setInfoRow = (i: number, patch: Partial<Info>) => {
    setInfo(prev => prev.map((a, j) => (j === i ? { ...a, ...patch } : a)));
    setError('');
  };

  const addDocument = async () => {
    const f = await pickPdf();
    if (!f) return;
    if (f.size && f.size > TWO_MB) {
      AppAlert.alert('File too large', 'Each document must be 2 MB or smaller.');
      return;
    }
    const title = (f.name || '').replace(/\.pdf$/i, '');
    setNewFiles(prev => [...prev, { id: rowId(), title, file: f }]);
    setError('');
  };

  const setNewTitle = (i: number, title: string) => {
    setNewFiles(prev => prev.map((n, j) => (j === i ? { ...n, title } : n)));
    setError('');
  };

  // A saved PDF comes off at once, as on the panel.
  const removeSaved = (file: RuleFile) =>
    confirmDestructive(
      'Remove document?',
      `"${file.title || 'Document'}" will be deleted straight away.`,
      'Remove',
      async () => {
        setRemoving(file.file_path);
        try {
          const res = await removeAdminRulesFile(file.file_path);
          setSavedFiles(res?.files ?? savedFiles.filter(f => f.file_path !== file.file_path));
        } catch (e) {
          AppAlert.alert('Could not remove', apiErr(e, 'Please try again.'));
        } finally {
          setRemoving(null);
        }
      },
    );

  const save = async () => {
    for (let i = 0; i < sections.length; i++) {
      if (!sections[i].head.trim()) return setError(`Section ${i + 1} needs a heading.`);
      if (!sections[i].desc.trim()) return setError(`Section ${i + 1} needs a description.`);
    }
    for (let i = 0; i < newFiles.length; i++) {
      if (!newFiles[i].title.trim()) return setError('Every new document needs a title.');
    }

    setError('');
    setSaving(true);
    try {
      const res = await saveAdminRules({
        sections: sections.map(sec => ({ head: sec.head.trim(), desc: sec.desc.trim() })),
        // Rows left empty are dropped.
        additional_info: info
          .map(a => ({ key: a.key.trim(), value: a.value.trim() }))
          .filter(a => a.key || a.value),
        newFiles: newFiles.map(n => ({ title: n.title.trim(), file: n.file })),
      });
      setSuccessMsg(
        res.message ||
          (isCreate ? 'Rules & Regulations created successfully!' : 'Rules & Regulations updated successfully!'),
      );
    } catch (e) {
      setError(apiErr(e, 'Could not save the rules.'));
    } finally {
      setSaving(false);
    }
  };

  const closeSuccess = () => {
    setSuccessMsg('');
    navigation.goBack();
  };

  return (
    <MorePage title={isCreate ? 'Create Rules' : 'Edit Rules'} onBack={() => navigation.goBack()}>
      <KeyboardAvoidingView style={moreStyles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={moreStyles.form}
          keyboardShouldPersistTaps="handled"
        >
          {usingDefaults && (
            <Text style={[moreStyles.hint, s.note]}>
              These are the standard school rules, loaded for you to start from. Edit or remove whichever you like
              and press Save to publish them as your school's rules.
            </Text>
          )}

          <MoreSection title={`Sections · ${sections.length}`} first>
            {sections.map((sec, i) => (
              <View key={sec.id} style={s.entry}>
                <EntryHead
                  label={`Section ${i + 1}`}
                  onRemove={sections.length > 1 ? () => removeSection(i) : undefined}
                />
                <FormField
                  label="Heading"
                  value={sec.head}
                  onChangeText={v => setSection(i, { head: v })}
                  placeholder="e.g., Attendance Rules"
                  maxLength={255}
                />
                <FormField
                  label="Description"
                  tall
                  value={sec.desc}
                  onChangeText={v => setSection(i, { desc: v })}
                  placeholder="Detailed description of the rule..."
                />
              </View>
            ))}
            <MoreLink
              icon="add"
              label="Add section"
              onPress={() => setSections(prev => [...prev, { id: rowId(), head: '', desc: '' }])}
            />
          </MoreSection>

          <MoreSection title="Additional Information">
            {info.length === 0 && (
              <Text style={moreStyles.hint}>Optional: fees, contact and anything else students should know.</Text>
            )}
            {info.map((a, i) => (
              <View key={a.id} style={s.entry}>
                <EntryHead
                  label={`Information ${i + 1}`}
                  onRemove={() => setInfo(prev => prev.filter((_, j) => j !== i))}
                />
                <FormField
                  label="Key"
                  value={a.key}
                  onChangeText={v => setInfoRow(i, { key: v })}
                  placeholder="e.g., Fees, Contact"
                  maxLength={255}
                />
                <FormField
                  label="Value"
                  value={a.value}
                  onChangeText={v => setInfoRow(i, { value: v })}
                  placeholder="Detailed information..."
                />
              </View>
            ))}
            <MoreLink
              icon="add"
              label="Add information"
              onPress={() => setInfo(prev => [...prev, { id: rowId(), key: '', value: '' }])}
            />
          </MoreSection>

          {/* The saved documents, then the new ones */}
          <MoreSection title="Documents">
            <Text style={moreStyles.hint}>PDF only · max 2 MB each.</Text>
            {savedFiles.map((file, i) => (
              <MoreRow
                key={file.file_path}
                icon="document-text-outline"
                title={file.title || 'Document'}
                body={removing === file.file_path ? 'Removing…' : fileSub(file.file_type, file.file_size)}
                isLast={i === savedFiles.length - 1}
                onPress={() => Linking.openURL(file.file_path)}
                action={{
                  icon: 'close',
                  label: `Remove ${file.title || 'document'}`,
                  disabled: !!removing,
                  onPress: () => removeSaved(file),
                }}
              />
            ))}
            {newFiles.map((n, i) => (
              <View key={n.id} style={s.entry}>
                <EntryHead label="New PDF" onRemove={() => setNewFiles(prev => prev.filter((_, j) => j !== i))} />
                <FormField
                  label="Document Title"
                  value={n.title}
                  onChangeText={v => setNewTitle(i, v)}
                  placeholder="e.g., Fee Structure PDF"
                  maxLength={255}
                />
              </View>
            ))}
            <MoreLink icon="add" label="Add document" onPress={addDocument} />
          </MoreSection>

          {!!error && <Text style={moreStyles.error}>{error}</Text>}
          <SavingButton
            busy={saving}
            label="Save Rules & Regulations"
            onPress={save}
            style={moreStyles.button}
            textStyle={moreStyles.buttonText}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Saved */}
      <AppDialog
        visible={!!successMsg}
        title="Rules saved"
        message={successMsg}
        actions={[{ text: 'Done', onPress: closeSuccess }]}
        onRequestClose={closeSuccess}
      />
    </MorePage>
  );
};

export default AdminRulesFormScreen;

/** Which entry the fields under it are, and the cross that takes it off. */
const EntryHead = ({ label, onRemove }: { label: string; onRemove?: () => void }) => (
  <View style={s.entryHead}>
    <Text style={s.entryLabel}>{label}</Text>
    {onRemove && (
      <TouchableOpacity
        onPress={onRemove}
        hitSlop={10}
        activeOpacity={0.6}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${label}`}
      >
        <VectorIcon iconSet="Ionicons" iconName="close" size={19} color={SITE.muted} />
      </TouchableOpacity>
    )}
  </View>
);

const s = StyleSheet.create({
  note: { marginTop: 12 },
  entry: { gap: 9, marginTop: 6, marginBottom: 12 },
  entryHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  entryLabel: { fontSize: 13, lineHeight: 19, fontWeight: '600', color: SITE.muted },
});
