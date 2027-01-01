import React, { useCallback, useRef, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated from 'react-native-reanimated';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { AppAlert } from '../../components/AppDialog';
import SavingButton from '../../components/SavingButton';
import { useFocusLoad } from '../../hooks/useRefresh';
import { useKeyboardLiftStyle } from '../../hooks/useKeyboardLift';
import { apiErr } from '../../utils/filePickers';
import {
  CustomSection,
  ManagementMember,
  SchoolDocument,
  SchoolInfoData,
  deleteDocument,
  deleteMember,
  getAdminProfile,
  updateSchoolInfo,
} from '../../api/adminProfileApi';
import { MoreLink, MorePage, MoreRow, MoreSection, moreStyles } from '../more/moreLook';
import { SITE } from '../more/siteLook';
import { OutlinedField as Field } from '../teacherStudents/outlinedFormUi';
import { confirmDestructive } from './adminFormUi';
import { schoolInfoErrors, useRevealFocused } from './adminProfileUi';

/**
 * Edit School Details — the panel's School Info form, drawn as Add Student is:
 * a line and a heading over each block, then its fields, no card. It holds what the panel's form holds, in its order: About,
 * Vision, Mission, Values and Goals; the school's own sections (Add Section,
 * and a section taken off asks first); the contact (email, mobile, website,
 * address, website description); the management team and the documents.
 * Save All Changes checks what the panel checks and saves the text; a member
 * or a document is saved as soon as it is added, changed or removed (its own
 * page), and the lists here follow without the typing being lost.
 */

const TEXT_KEYS: (keyof SchoolInfoData)[] = [
  'about_school',
  'website_info',
  'website_url',
  'school_email',
  'school_mobile',
  'school_address',
  'school_document_text',
  'usm_vision',
  'usm_mission',
  'usm_values',
  'usm_goals',
];

const AdminSchoolInfoFormScreen = ({ navigation }: any) => {
  const [info, setInfo] = useState<SchoolInfoData>({ custom_sections: [] });
  const [team, setTeam] = useState<ManagementMember[]>([]);
  const [docs, setDocs] = useState<SchoolDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const textLoaded = useRef(false);

  const lift = useKeyboardLiftStyle();
  const { ref: scrollRef, scrollProps } = useRevealFocused();

  // The text once, when the page opens; the team and the documents each time
  // it comes back into view (from a member's or a document's page), so what
  // has been typed stays.
  const load = useCallback(async () => {
    try {
      const p = await getAdminProfile();
      if (!textLoaded.current) {
        const next: SchoolInfoData = { custom_sections: p.school_info?.custom_sections ?? [] };
        TEXT_KEYS.forEach(k => {
          (next as any)[k] = (p.school_info as any)?.[k] ?? '';
        });
        setInfo(next);
        textLoaded.current = true;
      }
      setTeam(p.management_team ?? []);
      setDocs(p.documents ?? []);
    } catch (e) {
      if (!textLoaded.current) {
        AppAlert.alert('Error', apiErr(e, 'Could not load school info.'));
        navigation.goBack();
      }
    } finally {
      setLoading(false);
    }
  }, [navigation]);

  useFocusLoad(load);

  const setField = (k: keyof SchoolInfoData, v: string) => {
    setInfo(prev => ({ ...prev, [k]: v }));
    setError('');
  };

  // ── The school's own sections ──
  const sections = info.custom_sections ?? [];
  const addSection = () =>
    setInfo(prev => ({ ...prev, custom_sections: [...(prev.custom_sections ?? []), { title: '', description: '' }] }));
  const setSection = (i: number, k: keyof CustomSection, v: string) => {
    setInfo(prev => {
      const list = [...(prev.custom_sections ?? [])];
      list[i] = { ...list[i], [k]: v };
      return { ...prev, custom_sections: list };
    });
    setError('');
  };
  const removeSection = (i: number) => {
    const title = sections[i]?.title?.trim();
    confirmDestructive(
      'Remove section?',
      title
        ? `Remove ${title}? Tap "Save All Changes" afterwards to make it permanent.`
        : 'Remove this section? Tap "Save All Changes" afterwards to make it permanent.',
      'Remove',
      () => setInfo(prev => ({ ...prev, custom_sections: (prev.custom_sections ?? []).filter((_, idx) => idx !== i) })),
    );
  };

  // ── Team and documents, saved on their own ──
  const removeMember = (m: ManagementMember) =>
    confirmDestructive('Remove member?', `Remove ${m.name || 'this member'}? Their photo will be deleted.`, 'Remove', async () => {
      setBusyId(`m${m.id}`);
      try {
        await deleteMember(m.id);
        setTeam(prev => prev.filter(x => x.id !== m.id));
      } catch (e) {
        AppAlert.alert('Error', apiErr(e, 'Could not remove member.'));
      } finally {
        setBusyId(null);
      }
    });

  const removeDocument = (d: SchoolDocument) =>
    confirmDestructive('Delete document?', 'The PDF will be permanently removed from the school records.', 'Delete', async () => {
      setBusyId(`d${d.id}`);
      try {
        await deleteDocument(d.id);
        setDocs(prev => prev.filter(x => x.id !== d.id));
      } catch (e) {
        AppAlert.alert('Error', apiErr(e, 'Could not delete document.'));
      } finally {
        setBusyId(null);
      }
    });

  // ── Save All Changes ──
  const save = async () => {
    const errors = schoolInfoErrors(info);
    if (errors.length > 0) {
      setError(errors.join('\n'));
      return;
    }
    setSaving(true);
    try {
      const payload: SchoolInfoData = { custom_sections: [] };
      TEXT_KEYS.forEach(k => {
        (payload as any)[k] = (info as any)[k] ?? '';
      });
      // Sections left wholly empty aren't kept, as on the panel.
      payload.custom_sections = sections.filter(sec => (sec.title ?? '').trim() !== '' || (sec.description ?? '').trim() !== '');
      await updateSchoolInfo(payload);
      navigation.goBack();
    } catch (e) {
      setError(apiErr(e, 'Could not save.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <MorePage title="Edit School Details" onBack={() => navigation.goBack()}>
      {loading ? (
        <View style={s.skeleton}>
          {[0, 1, 2, 3, 4, 5].map(i => (
            <Skeleton key={i} width="100%" height={i < 2 ? 96 : 54} radius={24} />
          ))}
        </View>
      ) : (
        <Animated.View style={[moreStyles.fill, lift]}>
          <ScrollView ref={scrollRef} contentContainerStyle={moreStyles.form} showsVerticalScrollIndicator={false} {...scrollProps}>
            <MoreSection title="About & Values" first>
              <Field label="About School" value={info.about_school ?? ''} onChangeText={(t: string) => setField('about_school', t)} placeholder="Describe your school…" multiline />
              <Field label="Vision" value={info.usm_vision ?? ''} onChangeText={(t: string) => setField('usm_vision', t)} placeholder="Long-term vision for your school…" multiline />
              <Field label="Mission" value={info.usm_mission ?? ''} onChangeText={(t: string) => setField('usm_mission', t)} placeholder="Mission statement…" multiline />
              <Field label="Values" value={info.usm_values ?? ''} onChangeText={(t: string) => setField('usm_values', t)} placeholder="Core values your school upholds…" multiline />
              <Field label="Goals" value={info.usm_goals ?? ''} onChangeText={(t: string) => setField('usm_goals', t)} placeholder="Key goals and objectives…" multiline />

            </MoreSection>

            <MoreSection title="Custom Sections">
              {sections.map((sec, i) => (
                <View key={i} style={s.section}>
                  <View style={s.sectionHead}>
                    <Text style={s.sectionName} numberOfLines={1}>
                      {sec.title?.trim() || 'Custom Section'}
                    </Text>
                    <TouchableOpacity onPress={() => removeSection(i)} hitSlop={10} activeOpacity={0.6} accessibilityLabel="Remove section">
                      <VectorIcon iconSet="Ionicons" iconName="trash-outline" size={17} color={SITE.red} />
                    </TouchableOpacity>
                  </View>
                  <Field label="Section Title" value={sec.title ?? ''} onChangeText={(t: string) => setSection(i, 'title', t)} placeholder="e.g. Our History" maxLength={255} />
                  <Field label="Description" value={sec.description ?? ''} onChangeText={(t: string) => setSection(i, 'description', t)} placeholder="Write the paragraph content for this section…" multiline />
                </View>
              ))}
              <MoreLink icon="add" label="Add Section" onPress={addSection} />
            </MoreSection>

            <MoreSection title="Contact Information">
              <Field label="School Email" value={info.school_email ?? ''} onChangeText={(t: string) => setField('school_email', t.trim())} placeholder="contact@school.edu" keyboardType="email-address" autoCapitalize="none" />
              <Field label="Mobile Number" value={info.school_mobile ?? ''} onChangeText={(t: string) => setField('school_mobile', t.replace(/\s/g, ''))} placeholder="9876543210" keyboardType="number-pad" maxLength={15} />
              <Field label="Website URL" value={info.website_url ?? ''} onChangeText={(t: string) => setField('website_url', t.trim())} placeholder="https://www.yourschool.edu" keyboardType="url" autoCapitalize="none" />
              <Field label="School Address" value={info.school_address ?? ''} onChangeText={(t: string) => setField('school_address', t)} placeholder="Full address with city, state, pin code…" multiline maxLength={255} />
              <Field label="Website Description" value={info.website_info ?? ''} onChangeText={(t: string) => setField('website_info', t)} placeholder="Brief description of your website…" multiline />
            </MoreSection>

            <MoreSection title={`Management Team · ${team.length}`}>
              <Text style={moreStyles.hint}>A member is saved as soon as they are added, changed or removed.</Text>
              {team.map((m, i) => (
                <MoreRow
                  key={m.id}
                  image={m.photo_path}
                  letter={m.name || '?'}
                  title={m.name}
                  body={busyId === `m${m.id}` ? 'Removing…' : m.designation}
                  isLast={i === team.length - 1}
                  onPress={() => navigation.navigate('AdminSchoolMemberForm', { member: m })}
                  action={{
                    icon: 'trash-outline',
                    label: 'Remove member',
                    disabled: busyId === `m${m.id}`,
                    onPress: () => removeMember(m),
                  }}
                />
              ))}
              <MoreLink
                icon="person-add-outline"
                label="Add Member"
                onPress={() => navigation.navigate('AdminSchoolMemberForm')}
              />
            </MoreSection>

            <MoreSection title={`School Documents · ${docs.length}`}>
              <Text style={moreStyles.hint}>
                PDF only, up to 2 MB. A document is saved as soon as it is added or deleted.
              </Text>
              {docs.map((d, i) => (
                <MoreRow
                  key={d.id}
                  icon="document-text-outline"
                  title={d.title}
                  body={busyId === `d${d.id}` ? 'Deleting…' : d.file_type ? String(d.file_type).toUpperCase() : 'PDF'}
                  isLast={i === docs.length - 1}
                  onPress={() => Linking.openURL(d.file_path).catch(() => {})}
                  action={{
                    icon: 'trash-outline',
                    label: 'Delete document',
                    disabled: busyId === `d${d.id}`,
                    onPress: () => removeDocument(d),
                  }}
                />
              ))}
              <MoreLink
                icon="cloud-upload-outline"
                label="Add Document"
                onPress={() => navigation.navigate('AdminSchoolDocumentForm')}
              />
            </MoreSection>

            {!!error && <Text style={moreStyles.error}>{error}</Text>}
            <SavingButton
              busy={saving}
              label="Save All Changes"
              onPress={save}
              style={moreStyles.button}
              textStyle={moreStyles.buttonText}
            />
          </ScrollView>
        </Animated.View>
      )}
    </MorePage>
  );
};

export default AdminSchoolInfoFormScreen;

const s = StyleSheet.create({
  skeleton: { paddingHorizontal: 20, paddingTop: 20, gap: 14 },

  // A custom section: its name and the bin, then its two fields
  section: { marginTop: 6, marginBottom: 12 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sectionName: { flex: 1, fontSize: 13, lineHeight: 19, fontWeight: '600', color: SITE.muted },
});
