import React from 'react';
import { ScrollView } from 'react-native';
import { AdminUserRow } from '../../api/adminMoreApi';
import { DocNoData } from '../more/docUi';
import { MoreFact, MoreHead, MorePage, MoreSection, moreStyles } from '../more/moreLook';
import { roleLabel } from './AdminUsersScreen';

/** One user of the school: who they are, then their details under a line. */
const AdminUserDetailScreen = ({ navigation, route }: any) => {
  const u: AdminUserRow | undefined = route.params?.user;

  return (
    <MorePage title="User" onBack={() => navigation.goBack()}>
      {!u ? (
        <DocNoData icon="person-outline" title="Not found" />
      ) : (
        <ScrollView contentContainerStyle={moreStyles.page} showsVerticalScrollIndicator={false}>
          <MoreHead
            image={u.image}
            letter={u.name || '?'}
            title={u.name}
            line={`${roleLabel(u.role)} · ${u.is_active ? 'Active' : 'Inactive'}`}
            tone={u.is_active ? 'teal' : 'rose'}
          />
          {!!(u.email || u.mobile || u.gender || u.date_of_joining) && (
            <MoreSection title="Details">
              <MoreFact label="Email" value={u.email} />
              <MoreFact label="Mobile" value={u.mobile} />
              <MoreFact label="Gender" value={u.gender} />
              <MoreFact label="Joined" value={u.date_of_joining} />
            </MoreSection>
          )}
        </ScrollView>
      )}
    </MorePage>
  );
};

export default AdminUserDetailScreen;
