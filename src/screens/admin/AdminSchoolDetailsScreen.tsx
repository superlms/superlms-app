import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import AppRefreshControl from '../../components/AppRefreshControl';
import { Skeleton } from '../../components/Skeleton';
import { DocError } from '../more/docUi';
import { MorePage, MoreRow, MoreSection, moreStyles } from '../more/moreLook';
import { SITE } from '../more/siteLook';
import { Block, day, useSchoolProfile } from './adminProfileUi';

/**
 * School Profile — the panel's School Profile tab, opened from Profile: the
 * school's logo first, then every field the super-admin set when adding the
 * school, its bank details, and the signed-in account — for a sub-admin, their
 * own details and the screens granted to them, as the panel's sub-admin card
 * has them — each block a heading over plain lines, a dash where the school
 * has nothing. Change Password is at the foot.
 */

const TITLE = 'School Profile';

// The logo's box on its line.
const LOGO = 56;

const cap = (v?: string | null) => (v ? v.charAt(0).toUpperCase() + v.slice(1) : v);

const AdminSchoolDetailsScreen = ({ navigation }: any) => {
  const { profile, loading, error, load, refreshing, onRefresh } = useSchoolProfile();

  const back = () => navigation.goBack();
  if (loading && !profile) return <DetailsLoading onBack={back} />;
  if (error && !profile) {
    return (
      <MorePage title={TITLE} onBack={back}>
        <DocError message={error} onRetry={load} />
      </MorePage>
    );
  }
  if (!profile) return null;

  const org = profile.organization;
  const user = profile.user;
  const isSubAdmin = user?.role === 'sub-admin';
  const granted = user?.granted_access ?? [];

  return (
    <MorePage title={TITLE} onBack={back}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={moreStyles.page}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Block
          first
          title="School Details"
          lines={[
            {
              label: 'School Logo',
              node: org?.logo ? (
                <View style={s.logoBox}>
                  <Image source={{ uri: org.logo }} style={s.logo} resizeMode="contain" />
                </View>
              ) : undefined,
            },
            { label: 'School Name', value: org?.name },
            { label: 'Email', value: org?.email },
            { label: 'Mobile Number', value: org?.mobile_number },
            { label: 'State', value: org?.state },
            { label: 'Education Board', value: org?.education_board },
            { label: 'School Code', value: org?.school_code },
            { label: 'Affiliation Number', value: org?.affiliation_no },
            { label: 'UDISE Number', value: org?.udise_number },
            { label: 'Serial Number', value: org?.serial_number },
            { label: 'Address', value: org?.address },
          ]}
        />

        <Block
          title="Bank Details"
          lines={[
            { label: 'Bank Name', value: org?.bank_name },
            { label: 'Account Number', value: org?.bank_account_no },
            { label: 'IFSC Code', value: org?.bank_ifsc },
            { label: 'Branch', value: org?.bank_branch },
            { label: 'Account Holder', value: org?.bank_holder_name },
          ]}
        />

        <Block
          title="Account"
          lines={[
            { label: 'Name', value: user?.name },
            { label: 'Email', value: user?.email },
            { label: 'Role', value: isSubAdmin ? 'Sub-admin' : cap(user?.role) || 'Admin' },
            ...(isSubAdmin
              ? [
                  { label: 'Mobile', value: user?.mobile_number },
                  { label: 'Alt. Mobile', value: user?.alternative_mobile },
                  { label: 'Gender', value: cap(user?.gender) },
                  { label: 'Date of Birth', value: day(user?.dob) },
                  { label: 'Date of Joining', value: day(user?.date_of_joining) },
                ]
              : []),
          ]}
        />

        {isSubAdmin && (
          <MoreSection title="Granted Access">
            {granted.length > 0 ? (
              <View style={s.chips}>
                {granted.map(p => (
                  <View key={p} style={s.chip}>
                    <Text style={s.chipText}>{p}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={s.muted}>No functionalities granted.</Text>
            )}
          </MoreSection>
        )}

        <View style={s.passwordRow}>
          <MoreRow
            icon="lock-closed-outline"
            title="Change Password"
            body="Set a new strong password for the admin login"
            isLast
            onPress={() => navigation.navigate('AdminChangePassword')}
          />
        </View>
      </ScrollView>
    </MorePage>
  );
};

// The page as it will stand: a heading, then its lines — a label and a value.
const DetailsLoading = ({ onBack }: { onBack: () => void }) => (
  <MorePage title={TITLE} onBack={onBack}>
    <View style={moreStyles.page}>
      <View style={s.skTitle}>
        <Skeleton width={110} height={10} />
      </View>
      <View style={s.skRow}>
        <Skeleton width={90} height={12} />
        <Skeleton width={LOGO} height={LOGO} radius={10} />
      </View>
      {['58%', '44%', '36%', '30%', '50%', '26%', '40%', '34%'].map((w, i) => (
        <View key={i} style={s.skRow}>
          <Skeleton width={90} height={12} />
          <Skeleton width={w as any} height={12} />
        </View>
      ))}
    </View>
  </MorePage>
);

export default AdminSchoolDetailsScreen;

const s = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: SITE.teal50 },
  chipText: { fontSize: 12.5, lineHeight: 17, fontWeight: '600', color: SITE.teal700 },
  muted: { fontSize: 13, lineHeight: 19, color: SITE.muted },
  logoBox: {
    width: LOGO,
    height: LOGO,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logo: { width: LOGO - 8, height: LOGO - 8 },
  passwordRow: { borderTopWidth: 1, borderTopColor: SITE.edge },

  // Loading
  skTitle: { height: 20, justifyContent: 'center', marginTop: 16, marginBottom: 6 },
  skRow: {
    minHeight: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
});
