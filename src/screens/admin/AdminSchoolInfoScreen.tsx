import React from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import AppRefreshControl from '../../components/AppRefreshControl';
import {
  DOC_FALLBACK_SHAPE,
  DocBody,
  DocError,
  DocNoData,
  DocList,
  DocParts,
  DocPeople,
  DocRow,
  DocSection,
  DocSkeleton,
  docStyles,
} from '../more/docUi';
import { MoreLink, MorePage, moreStyles } from '../more/moreLook';
import { site } from '../more/siteLook';
import { stampOf, useSchoolProfile } from './adminProfileUi';

/**
 * School Details — the panel's School Info tab, opened from Profile, read as
 * the student's School Info: About, Vision, Mission, Values, Goals and the
 * school's own sections as headed paragraphs, the management team, the
 * documents (a tap opens one) and when it was last saved. The pencil in the
 * header opens the form (the panel's Edit); with nothing added yet, the page
 * says so and Add School Info opens it.
 */

const TITLE = 'School Details';

const AdminSchoolInfoScreen = ({ navigation }: any) => {
  const { profile, loading, error, load, refreshing, onRefresh } = useSchoolProfile();

  const back = () => navigation.goBack();
  if (loading && !profile) {
    return (
      <MorePage title={TITLE} onBack={back}>
        <DocSkeleton shape={DOC_FALLBACK_SHAPE} />
      </MorePage>
    );
  }
  if (error && !profile) {
    return (
      <MorePage title={TITLE} onBack={back}>
        <DocError message={error} onRetry={load} />
      </MorePage>
    );
  }
  if (!profile) return null;

  const info = profile.school_info ?? {};
  const team = profile.management_team ?? [];
  const docs = profile.documents ?? [];

  // The panel's paragraph cards: About and the four values, then the school's
  // own sections — each only when it has something.
  const paragraphs = [
    { title: 'About Our School', body: info.about_school },
    { title: 'Vision', body: info.usm_vision },
    { title: 'Mission', body: info.usm_mission },
    { title: 'Values', body: info.usm_values },
    { title: 'Goals', body: info.usm_goals },
  ].filter(p => !!p.body?.trim());
  (info.custom_sections ?? []).forEach(cs => {
    if (cs?.title?.trim() || cs?.description?.trim()) paragraphs.push({ title: cs.title ?? '', body: cs.description ?? '' });
  });
  const websiteInfo = (info.website_info || '').trim();

  const hasAnyInfo = paragraphs.length > 0 || team.length > 0 || docs.length > 0 || !!websiteInfo;
  const updated = stampOf(info.updated_at);
  const openForm = () => navigation.navigate('AdminSchoolInfoForm');

  return (
    <MorePage
      title={TITLE}
      onBack={back}
      right={hasAnyInfo ? { icon: 'create-outline', size: 18, label: 'Edit school details', onPress: openForm } : undefined}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {!hasAnyInfo ? (
          // The panel's "no information" state, with its Add button.
          <View>
            <DocNoData
              icon="information-circle-outline"
              title="No School Info Yet"
              subtitle="Add your school's about, vision, management team and documents to bring this page to life."
            />
            <View style={moreStyles.emptyLink}>
              <MoreLink icon="add" label="Add School Info" onPress={openForm} />
            </View>
          </View>
        ) : (
          <DocParts>
            {paragraphs.map((p, i) => (
              <DocSection key={i} title={p.title?.trim() || undefined}>
                {!!p.body?.trim() && <DocBody>{p.body.trim()}</DocBody>}
              </DocSection>
            ))}

            {!!websiteInfo && (
              <DocSection title="Website">
                <DocBody>{websiteInfo}</DocBody>
              </DocSection>
            )}

            {team.length > 0 && (
              <DocSection title="Management Team">
                <DocList>
                  <DocPeople
                    people={team.map(m => ({ id: m.id, name: m.name, designation: m.designation, photo_url: m.photo_path ?? null }))}
                  />
                </DocList>
              </DocSection>
            )}

            {docs.length > 0 && (
              <DocSection title="School Documents">
                <DocList>
                  {docs.map((d, i) => (
                    <DocRow
                      key={d.id}
                      icon="file-text"
                      title={d.title}
                      sub={d.file_type ? String(d.file_type).toUpperCase() : undefined}
                      trailingIcon="open-outline"
                      onPress={() => Linking.openURL(d.file_path).catch(() => {})}
                      isLast={i === docs.length - 1}
                    />
                  ))}
                </DocList>
              </DocSection>
            )}

            {!!updated && <Text style={[docStyles.footnote, site.footnote]}>Last updated {updated}</Text>}
          </DocParts>
        )}
      </ScrollView>
    </MorePage>
  );
};

export default AdminSchoolInfoScreen;
