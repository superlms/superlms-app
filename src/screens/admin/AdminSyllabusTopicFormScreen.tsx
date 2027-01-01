import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { AppDialog } from '../../components/AppDialog';
import SavingButton from '../../components/SavingButton';
import { quietCaps } from '../../utils/quietCaps';
import { apiErr } from '../../utils/filePickers';
import { OutlineTopic, saveTopicSet, updateTopic } from '../../api/adminSyllabusApi';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { contentForm as form } from '../content/contentUi';
import { examStyles } from '../exam/examLook';
import { SitePage } from '../more/siteLook';
import { subjectStyles as look } from '../subjects/SubjectsScreen';
import { OutlinedField } from '../teacherStudents/outlinedFormUi';
import { FormErrorLine, SetRows } from './curriculumLook';

interface Row {
  id: number | null;
  name: string;
  order: string;
}

const toOrder = (v: string) => {
  const n = parseInt(v.trim(), 10);
  return Number.isFinite(n) ? n : undefined;
};

/**
 * A chapter's topics, two ways in, as the admin panel has them:
 *   • `chapterId` (+ `topics`) — Topics on an open chapter: the panel's topic
 *     manager. The chapter's topics come up as rows in their order to rename
 *     or reorder (one blank row when it has none), more can be added and any
 *     taken off, and Save puts the whole set through at once.
 *   • `topic` — the pencil on a topic: rename that one topic.
 */
const AdminSyllabusTopicFormScreen = ({ navigation, route }: any) => {
  const editing: { id: number; name: string } | undefined = route.params?.topic;
  const chapterId: number | undefined = route.params?.chapterId;
  const chapterName: string = route.params?.chapterName ?? '';
  const existing: OutlineTopic[] = route.params?.topics ?? [];
  const isEdit = !!editing;

  const [rows, setRows] = useState<Row[]>(() => {
    if (isEdit) return [{ id: editing!.id, name: editing!.name, order: '' }];
    // The panel's order: by their order, then as added; an unset order is its place.
    const saved = [...existing]
      .sort((a, b) => (a.order || 0) - (b.order || 0) || a.id - b.id)
      .map((t, i) => ({ id: t.id, name: t.name, order: String(t.order || i + 1) }));
    return saved.length ? saved : [{ id: null, name: '', order: '1' }];
  });
  const [removed, setRemoved] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const hasSaved = rows.some(r => r.id) || removed.length > 0;

  const setRow = (i: number, patch: Partial<Row>) => {
    setRows(rs => rs.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
    setError('');
  };

  const addRow = () =>
    setRows(rs => [...rs, { id: null, name: '', order: String(rs.reduce((m, r) => Math.max(m, toOrder(r.order) ?? 0), 0) + 1) }]);

  const removeRow = (i: number) => {
    const row = rows[i];
    if (row?.id) setRemoved(ids => [...ids, row.id!]);
    setRows(rs => rs.filter((_, x) => x !== i));
    setError('');
  };

  const save = async () => {
    const clean = rows.map(r => ({ ...r, name: r.name.trim() }));
    const blank = clean.findIndex(r => !r.name);
    if (isEdit && blank >= 0) return setError('Topic name is required.');
    if (!isEdit) {
      if (clean.length === 0 && removed.length === 0) return setError('Please add at least one topic.');
      if (blank >= 0) return setError(`Topic ${blank + 1}: Name is required.`);
    }

    setSaving(true);
    try {
      if (isEdit) {
        await updateTopic(editing!.id, clean[0].name);
        navigation.goBack();
      } else {
        setSavedMsg(
          await saveTopicSet({
            chapter_id: chapterId!,
            rows: clean.map(r => ({ id: r.id, name: r.name, order: toOrder(r.order) ?? 1 })),
            deleted_ids: removed,
          }),
        );
      }
    } catch (e) {
      setError(apiErr(e, 'Could not save topics.'));
    } finally {
      setSaving(false);
    }
  };

  const closeSaved = () => {
    setSavedMsg('');
    navigation.goBack();
  };

  const title = isEdit ? 'Edit Topic' : hasSaved ? 'Manage Topics' : 'Add Topics';

  return (
    <SitePage>
      <KeyboardAvoidingView style={form.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <AttendanceHeader title={title} onBack={() => navigation.goBack()} />
        <ScrollView
          style={form.fill}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={form.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {isEdit ? (
            <View style={[form.card, form.tight]}>
              <OutlinedField
                label="Topic name"
                value={rows[0].name}
                onChangeText={(v: string) => setRow(0, { name: v })}
                placeholder="e.g. Newton's Laws of Motion"
                maxLength={255}
              />
            </View>
          ) : (
            <>
              <View style={[look.card, look.summary]}>
                {!!chapterName && <Text style={look.kicker}>{quietCaps(chapterName).toUpperCase()}</Text>}
                <Text style={examStyles.title}>{`${rows.length} ${rows.length === 1 ? 'topic' : 'topics'}`}</Text>
              </View>
              {rows.length === 0 && (
                <Text style={form.note}>
                  No topics in this chapter — add one below, or save to remove the ones taken off.
                </Text>
              )}
              <SetRows what="Topic" rows={rows} onChange={setRow} onRemove={removeRow} onAdd={addRow} />
            </>
          )}

          <FormErrorLine>{error}</FormErrorLine>
          <SavingButton
            label={isEdit ? 'Save changes' : 'Save topics'}
            busy={saving}
            onPress={save}
            style={form.save}
            textStyle={form.saveText}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <AppDialog
        visible={!!savedMsg}
        title="Topics saved"
        message={savedMsg.replace(/^Topics saved!\s*/, '')}
        actions={[{ text: 'Done', onPress: closeSaved }]}
        onRequestClose={closeSaved}
      />
    </SitePage>
  );
};

export default AdminSyllabusTopicFormScreen;
