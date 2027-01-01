import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import SavingButton from '../../components/SavingButton';
import { useKeyboardLiftStyle } from '../../hooks/useKeyboardLift';
import { apiErr, pickPdf } from '../../utils/filePickers';
import { PickedFile, addDocument } from '../../api/adminProfileApi';
import { MorePage, MoreRow, moreStyles } from '../more/moreLook';
import { OutlinedField } from '../teacherStudents/outlinedFormUi';
import { isPdfFile } from './adminFormUi';
import { useRevealFocused } from './adminProfileUi';

/**
 * Add Document — the panel's document panel, drawn as the app's other forms
 * are: a Title (needed; the PDF's own name until one is typed) and the PDF
 * itself, PDF only and up to 2 MB, as the panel allows. It is uploaded at once
 * and joins the School Details' documents.
 */

const TWO_MB = 2 * 1024 * 1024;

const AdminSchoolDocumentFormScreen = ({ navigation }: any) => {
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<PickedFile | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const lift = useKeyboardLiftStyle();
  const { ref: scrollRef, scrollProps } = useRevealFocused();

  const choose = async () => {
    const f = await pickPdf();
    if (!f) return;
    if (!isPdfFile(f)) return setError('Document must be a PDF file.');
    if (f.size && f.size > TWO_MB) return setError('Document must not exceed 2 MB.');
    setFile(f);
    // The file's own name, until a title is typed.
    if (!title.trim()) setTitle((f.name ?? '').replace(/\.pdf$/i, ''));
    setError('');
  };

  const save = async () => {
    if (!title.trim()) return setError('Title is required.');
    if (!file) return setError('Choose the PDF file.');
    setSaving(true);
    try {
      await addDocument({ title: title.trim(), file });
      navigation.goBack();
    } catch (e) {
      setError(apiErr(e, 'Could not upload document.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <MorePage title="Add Document" onBack={() => navigation.goBack()}>
      <Animated.View style={[moreStyles.fill, lift]}>
        <ScrollView ref={scrollRef} contentContainerStyle={moreStyles.form} showsVerticalScrollIndicator={false} {...scrollProps}>
          <OutlinedField
            label="Title"
            value={title}
            onChangeText={(t: string) => { setTitle(t); setError(''); }}
            placeholder="e.g. Affiliation Certificate"
            maxLength={255}
          />

          <View style={s.file}>
            {file ? (
              <MoreRow
                icon="document-text-outline"
                title={file.name || 'Selected PDF'}
                body={file.size ? `${(file.size / 1024).toFixed(0)} KB` : undefined}
                isLast
                action={{ icon: 'close', label: 'Remove file', onPress: () => setFile(null) }}
              />
            ) : (
              <MoreRow
                icon="cloud-upload-outline"
                title="Tap to choose a PDF"
                body="PDF only, up to 2 MB"
                isLast
                onPress={choose}
              />
            )}
          </View>

          {!!error && <Text style={moreStyles.error}>{error}</Text>}
          <SavingButton
            busy={saving}
            label="Add Document"
            onPress={save}
            style={moreStyles.button}
            textStyle={moreStyles.buttonText}
          />
        </ScrollView>
      </Animated.View>
    </MorePage>
  );
};

export default AdminSchoolDocumentFormScreen;

const s = StyleSheet.create({
  file: { marginTop: 10, marginBottom: 14 },
});
