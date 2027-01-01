import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { AppDialog } from '../../components/AppDialog';
import SavingButton from '../../components/SavingButton';
import { apiErr } from '../../utils/filePickers';
import { SyllabusChapter, saveChapterSet, updateChapter } from '../../api/adminSyllabusApi';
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
  description: string;
  order: string;
}

const toRow = (c: SyllabusChapter): Row => ({
  id: c.id,
  name: c.name,
  description: c.description ?? '',
  order: c.order == null ? '' : String(c.order),
});

const blankRow = (order: number): Row => ({ id: null, name: '', description: '', order: String(order) });

const toOrder = (v: string) => {
  const n = parseInt(v.trim(), 10);
  return Number.isFinite(n) ? n : undefined;
};

/**
 * A subject's chapters, two ways in, as the admin panel has them:
 *   • `sel` + `chapters` — the + on Syllabus: the panel's chapter manager. The
 *     subject's chapters come up as rows to rename or reorder, more can be
 *     added under them and any taken off, and Save puts the whole set through
 *     at once — a removed chapter's topics go with it.
 *   • `chapter` — Edit chapter on an open chapter: that one chapter, its
 *     description and all.
 */
const AdminSyllabusChapterFormScreen = ({ navigation, route }: any) => {
  const editing: SyllabusChapter | undefined = route.params?.chapter;
  const sel = route.params?.sel ?? {};
  const existing: SyllabusChapter[] = route.params?.chapters ?? [];
  const isEdit = !!editing;

  const [rows, setRows] = useState<Row[]>(() =>
    isEdit ? [toRow(editing!)] : existing.length ? existing.map(toRow) : [blankRow(1)],
  );
  const [removed, setRemoved] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const subjectLine = useMemo(
    () => [sel.standardName, sel.sectionName ? `Section ${sel.sectionName}` : null, sel.subjectName].filter(Boolean).join(' · '),
    [sel.standardName, sel.sectionName, sel.subjectName],
  );
  const hasSaved = rows.some(r => r.id) || removed.length > 0;

  const setRow = (i: number, patch: Partial<Row>) => {
    setRows(rs => rs.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
    setError('');
  };

  const addRow = () =>
    setRows(rs => [...rs, blankRow(rs.reduce((m, r) => Math.max(m, toOrder(r.order) ?? 0), 0) + 1)]);

  // A saved chapter is only staged for removal here — it goes when Save does.
  const removeRow = (i: number) => {
    const row = rows[i];
    if (row?.id) setRemoved(ids => [...ids, row.id!]);
    setRows(rs => rs.filter((_, x) => x !== i));
    setError('');
  };

  const save = async () => {
    const clean = rows.map(r => ({ ...r, name: r.name.trim() }));
    const blank = clean.findIndex(r => !r.name);
    if (blank >= 0) return setError(isEdit ? 'Chapter name is required.' : `Chapter ${blank + 1}: Name is required.`);
    if (!isEdit && clean.length === 0 && removed.length === 0) return setError('Please add at least one chapter.');

    setSaving(true);
    try {
      if (isEdit) {
        await updateChapter(editing!.id, {
          name: clean[0].name,
          description: clean[0].description.trim(),
          order: toOrder(clean[0].order) ?? editing!.order,
        });
        navigation.goBack();
      } else {
        setSavedMsg(
          await saveChapterSet({
            standard_id: sel.standardId,
            section_id: sel.sectionId,
            subject_id: sel.subjectId,
            rows: clean.map(r => ({ id: r.id, name: r.name, order: toOrder(r.order) ?? 1 })),
            deleted_ids: removed,
          }),
        );
      }
    } catch (e) {
      setError(apiErr(e, 'Could not save chapters.'));
    } finally {
      setSaving(false);
    }
  };

  const closeSaved = () => {
    setSavedMsg('');
    navigation.goBack();
  };

  const title = isEdit ? 'Edit Chapter' : hasSaved ? 'Manage Chapters' : 'Add Chapters';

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
                label="Chapter name"
                value={rows[0].name}
                onChangeText={(v: string) => setRow(0, { name: v })}
                placeholder="e.g. Thermodynamics"
                maxLength={255}
              />
              <OutlinedField
                label="Description"
                value={rows[0].description}
                onChangeText={(v: string) => setRow(0, { description: v })}
                placeholder="Optional"
                multiline
              />
              <OutlinedField
                label="Order"
                value={rows[0].order}
                onChangeText={(v: string) => setRow(0, { order: v.replace(/\D/g, '') })}
                keyboardType="number-pad"
                maxLength={4}
              />
            </View>
          ) : (
            <>
              <View style={[look.card, look.summary]}>
                {!!subjectLine && <Text style={look.kicker}>{subjectLine.toUpperCase()}</Text>}
                <Text style={examStyles.title}>{`${rows.length} ${rows.length === 1 ? 'chapter' : 'chapters'}`}</Text>
              </View>
              {rows.length === 0 && (
                <Text style={form.note}>
                  No chapters for this subject — add one below, or save to remove the ones taken off.
                </Text>
              )}
              <SetRows what="Chapter" rows={rows} onChange={setRow} onRemove={removeRow} onAdd={addRow} />
              {hasSaved && <Text style={form.note}>Removing a saved chapter also deletes its topics when you save.</Text>}
            </>
          )}

          <FormErrorLine>{error}</FormErrorLine>
          <SavingButton
            label={isEdit ? 'Save changes' : 'Save chapters'}
            busy={saving}
            onPress={save}
            style={form.save}
            textStyle={form.saveText}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <AppDialog
        visible={!!savedMsg}
        title="Chapters saved"
        message={savedMsg.replace(/^Chapters saved!\s*/, '')}
        actions={[{ text: 'Done', onPress: closeSaved }]}
        onRequestClose={closeSaved}
      />
    </SitePage>
  );
};

export default AdminSyllabusChapterFormScreen;
