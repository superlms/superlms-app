import React, { useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Linking, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { AppAlert, AppDialog } from '../../components/AppDialog';
import SavingButton from '../../components/SavingButton';
import { apiErr, pickImage, pickPdf } from '../../utils/filePickers';
import { PickedFile } from '../../api/adminProfileApi';
import { SuperAdminContact, sendSuperAdminContact, updateSuperAdminContact } from '../../api/adminContactApi';
import { FormField } from '../homework/homeworkLook';
import { MoreLink, MorePage, MoreRow, MoreSection, moreStyles } from '../more/moreLook';
import { OptionSheet, isPdfFile } from './adminFormUi';

/**
 * A new message to the Super Admin, or one being edited, as the panel's
 * Contact Admin form has it: the topic (up to 255 characters), the message,
 * and an optional JPG, PNG or PDF of up to 2 MB.
 * On an edit the file already on it shows as a row; a new one replaces it.
 *
 * Route params: item – the message being edited.
 */

const TWO_MB = 2 * 1024 * 1024;

// A photo is scaled to this longest side, so a camera shot fits the 2 MB.
const PHOTO_SIDE = 1600;

/** The panel's limits: JPG, PNG or PDF, 2 MB. */
const acceptable = (f: PickedFile) => {
  const type = (f.type || '').toLowerCase();
  const name = (f.name || '').toLowerCase();
  const ok = isPdfFile(f) || /image\/(jpe?g|png)/.test(type) || /\.(jpe?g|png)$/.test(name);
  if (!ok) {
    AppAlert.alert('File not supported', 'The attachment must be a JPG, PNG or PDF.');
    return false;
  }
  if (f.size && f.size > TWO_MB) {
    AppAlert.alert('File too large', 'The attachment must be 2 MB or smaller.');
    return false;
  }
  return true;
};

const AdminContactAdminFormScreen = ({ navigation, route }: any) => {
  const item: SuperAdminContact | undefined = route?.params?.item;
  const isEdit = !!item;

  const [topic, setTopic] = useState(item?.topic ?? '');
  const [message, setMessage] = useState(item?.admin_query ?? '');
  const [file, setFile] = useState<PickedFile | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<SuperAdminContact | null>(null);
  const [successMsg, setSuccessMsg] = useState('');

  const messageRef = useRef<TextInput>(null);

  // The file already on the message stays until a new one replaces it.
  const keptFile = !file && item?.image_url ? item.image_url : null;

  const attach = async (kind: 'image' | 'pdf') => {
    setPickerOpen(false);
    const f = kind === 'image' ? await pickImage({ maxSide: PHOTO_SIDE }) : await pickPdf();
    if (f && acceptable(f)) {
      setFile(f);
      setError('');
    }
  };

  const save = async () => {
    if (!topic.trim()) {
      setError('Enter a topic.');
      return;
    }
    if (!message.trim()) {
      setError('Write your message.');
      return;
    }

    setError('');
    setSaving(true);
    try {
      const payload = { topic: topic.trim(), admin_query: message.trim(), file };
      const done = isEdit ? await updateSuperAdminContact(item!.id, payload) : await sendSuperAdminContact(payload);
      setSaved(done ?? null);
      // The panel's own words
      setSuccessMsg(isEdit ? 'Message updated successfully!' : 'Message sent to Super Admin successfully!');
    } catch (e) {
      setError(apiErr(e, 'Could not save your message.'));
    } finally {
      setSaving(false);
    }
  };

  // A new message goes back to the list; an edit, to the message as saved.
  const closeSuccess = () => {
    setSuccessMsg('');
    if (isEdit) navigation.popTo('AdminContactAdminDetail', { item: saved ?? item });
    else navigation.goBack();
  };

  return (
    <MorePage title={isEdit ? 'Edit Message' : 'New Message'} onBack={() => navigation.goBack()}>
      <KeyboardAvoidingView style={moreStyles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={moreStyles.form}
          keyboardShouldPersistTaps="handled"
        >
          <MoreSection title="Message" first>
            <View style={moreStyles.fields}>
              <FormField
                label="Topic"
                value={topic}
                onChangeText={t => {
                  setTopic(t);
                  setError('');
                }}
                placeholder="What is this about?"
                maxLength={255}
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => messageRef.current?.focus()}
              />
              <FormField
                ref={messageRef}
                label="Your Message"
                tall
                value={message}
                onChangeText={t => {
                  setMessage(t);
                  setError('');
                }}
                placeholder="Describe your query in detail..."
              />
            </View>
          </MoreSection>

          {/* The attachment: the new file, or the one already on it */}
          <MoreSection title="Attachment">
            <Text style={moreStyles.hint}>Optional: a JPG, PNG or PDF, max 2 MB.</Text>
            {!!keptFile && (
              <MoreRow
                icon={item?.image_is_pdf ? 'document-text-outline' : 'image-outline'}
                title={item?.image_is_pdf ? 'PDF' : 'Image'}
                body="Tap to view"
                isLast
                onPress={() => Linking.openURL(keptFile)}
              />
            )}
            {!!file && (
              <MoreRow
                icon={isPdfFile(file) ? 'document-text-outline' : 'image-outline'}
                title={isPdfFile(file) ? 'PDF' : 'Image'}
                body="New file"
                isLast
                action={{ icon: 'close', label: 'Remove file', onPress: () => setFile(null) }}
              />
            )}
            <MoreLink
              icon="attach-outline"
              label={file || keptFile ? 'Replace the file' : 'Attach a file'}
              onPress={() => {
                Keyboard.dismiss();
                setPickerOpen(true);
              }}
            />
          </MoreSection>

          {!!error && <Text style={moreStyles.error}>{error}</Text>}
          <SavingButton
            busy={saving}
            label={isEdit ? 'Update' : 'Send Message'}
            onPress={save}
            style={moreStyles.button}
            textStyle={moreStyles.buttonText}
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

      {/* Saved */}
      <AppDialog
        visible={!!successMsg}
        title={isEdit ? 'Message updated' : 'Message sent'}
        message={successMsg}
        actions={[{ text: 'Done', onPress: closeSuccess }]}
        onRequestClose={closeSuccess}
      />
    </MorePage>
  );
};

export default AdminContactAdminFormScreen;
