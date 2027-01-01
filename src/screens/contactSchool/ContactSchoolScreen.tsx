import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { studentContactAdmin, teacherContactAdmin } from '../../api/contactApi';
import type { PickedFile } from '../../api/adminProfileApi';
import { AppAlert, AppDialog } from '../../components/AppDialog';
import SavingButton, { afterTick, saveStateOf, useSavedFlash } from '../../components/SavingButton';
import { apiErr, pickImage } from '../../utils/filePickers';
import { FormField } from '../homework/homeworkLook';
import { MoreLink, MorePage, MoreRow, MoreSection, moreStyles } from '../more/moreLook';

/**
 * A student's or teacher's new query to the school in the website's look: the
 * subject (up to 255 characters), the message, and an optional photo.
 */

// The server takes a JPG, PNG or GIF of up to 2 MB, and nothing else. A photo
// is scaled to this longest side, so a camera shot fits.
const TWO_MB = 2 * 1024 * 1024;
const PHOTO_SIDE = 1600;

const ContactSchoolScreen = ({ navigation }: any) => {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [photo, setPhoto] = useState<PickedFile | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState<string>('student');
  const [successVisible, setSuccessVisible] = useState(false);
  // Green with a tick for a moment once it has gone.
  const [saved, flashSaved] = useSavedFlash();
  const messageRef = useRef<TextInput>(null);

  useEffect(() => {
    AsyncStorage.getItem('user_role')
      .then(r => {
        if (r) setRole(r);
      })
      .catch(() => {});
  }, []);

  const attach = async () => {
    Keyboard.dismiss();
    const f = await pickImage({ maxSide: PHOTO_SIDE });
    if (!f) return;
    if (f.size && f.size > TWO_MB) {
      AppAlert.alert('Photo too large', 'The photo must be 2 MB or smaller.');
      return;
    }
    setPhoto(f);
  };

  const submit = async () => {
    if (!subject.trim()) {
      setError('Enter a subject for your query.');
      return;
    }
    if (!message.trim()) {
      setError('Write your query.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const send = role === 'student' ? studentContactAdmin : teacherContactAdmin;
      await send({
        subject: subject.trim(),
        message: message.trim(),
        attachment: photo ? { uri: photo.uri, name: photo.name ?? 'photo.jpg', type: photo.type ?? 'image/jpeg' } : undefined,
      });
      flashSaved();
      afterTick(() => setSuccessVisible(true));
    } catch (err: any) {
      console.log('[ContactSchoolScreen] Submit error:', err?.response?.data || err?.message);
      setError(apiErr(err, 'Failed to submit query. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const closeSuccess = () => {
    setSuccessVisible(false);
    navigation.goBack();
  };

  return (
    <MorePage title="Contact School" onBack={() => navigation.goBack()}>
      <KeyboardAvoidingView style={moreStyles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={moreStyles.form}
          keyboardShouldPersistTaps="handled"
        >
          <MoreSection title="Your Query" first>
            <View style={moreStyles.fields}>
              <FormField
                label="Subject"
                value={subject}
                onChangeText={t => {
                  setSubject(t);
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
                label="Message"
                tall
                value={message}
                onChangeText={t => {
                  setMessage(t);
                  setError('');
                }}
                placeholder="Write your query here..."
              />
            </View>
          </MoreSection>

          <MoreSection title="Attachment">
            <Text style={moreStyles.hint}>Optional: a photo, max 2 MB.</Text>
            {!!photo && (
              <MoreRow
                icon="image-outline"
                title="Image"
                body="Goes with your query"
                isLast
                action={{ icon: 'close', label: 'Remove photo', onPress: () => setPhoto(null) }}
              />
            )}
            <MoreLink
              icon="attach-outline"
              label={photo ? 'Replace the photo' : 'Attach a photo'}
              onPress={attach}
            />
          </MoreSection>

          {!!error && <Text style={moreStyles.error}>{error}</Text>}
          <SavingButton
            state={saveStateOf(loading, saved)}
            label="Submit Query"
            busyLabel="Submitting query"
            doneLabel="Query submitted"
            onPress={submit}
            style={moreStyles.button}
            textStyle={moreStyles.buttonText}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Query submitted */}
      <AppDialog
        visible={successVisible}
        title="Query submitted"
        message="Your query has been submitted successfully. We will get back to you shortly."
        actions={[{ text: 'Done', onPress: closeSuccess }]}
        onRequestClose={closeSuccess}
      />
    </MorePage>
  );
};

export default ContactSchoolScreen;
