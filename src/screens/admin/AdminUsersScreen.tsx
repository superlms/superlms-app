import React, { useCallback, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useRefresh } from '../../hooks/useRefresh';
import { apiErr } from '../../utils/filePickers';
import { AdminUserRow, AdminUserStats, getAdminUsers } from '../../api/adminMoreApi';
import { AppAlert } from '../../components/AppDialog';
import { DocNoData } from '../more/docUi';
import { MoreFigures, MorePage, MoreRow, MoreRowsSkeleton, MoreSearch, moreStyles } from '../more/moreLook';

/**
 * The school's users as rows with a line between them: the totals, a search,
 * then each one's photo, name, email and role. A row opens the user.
 */

export const roleLabel = (r: string) =>
  r === 'sub-admin' ? 'Sub-admin' : r ? r.charAt(0).toUpperCase() + r.slice(1) : '';

const AdminUsersScreen = ({ navigation }: any) => {
  const [rows, setRows] = useState<AdminUserRow[]>([]);
  const [stats, setStats] = useState<AdminUserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  // Each letter typed asks again; only the last answer counts.
  const lastLoad = useRef(0);

  const load = useCallback(async () => {
    const mine = ++lastLoad.current;
    setLoading(true);
    try {
      const res = await getAdminUsers({ search: search.trim() || undefined });
      if (mine !== lastLoad.current) return;
      setRows(res.users);
      setStats(res.stats);
    } catch (e) {
      if (mine === lastLoad.current) AppAlert.alert('Error', apiErr(e, 'Could not load users.'));
    } finally {
      if (mine === lastLoad.current) setLoading(false);
    }
  }, [search]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  const { refreshing, onRefresh } = useRefresh(load);

  return (
    <MorePage
      title="Users"
      onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('PanelHome'))}
    >
      <MoreFigures
        items={[
          { label: 'Total', value: stats?.total },
          { label: 'Admins', value: stats?.admins },
          { label: 'Active', value: stats?.active },
        ]}
      />
      <MoreSearch value={search} onChangeText={setSearch} onSubmit={load} placeholder="Search name, email, mobile" />

      {loading && !refreshing ? (
        <MoreRowsSkeleton meta />
      ) : (
        <ScrollView
          contentContainerStyle={moreStyles.list}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {rows.length === 0 && (
            <DocNoData
              icon="people-outline"
              title="No users found"
              subtitle={search.trim() ? `No user matches “${search.trim()}”.` : undefined}
            />
          )}
          <View style={moreStyles.rows}>
            {rows.map((u, i) => (
              <MoreRow
                key={u.id}
                image={u.image}
                letter={u.name || '?'}
                title={u.name}
                body={u.email || u.mobile || '—'}
                meta={`${roleLabel(u.role)} · ${u.is_active ? 'Active' : 'Inactive'}`}
                tone={u.is_active ? 'teal' : 'rose'}
                isLast={i === rows.length - 1}
                onPress={() => navigation.navigate('AdminUserDetail', { user: u })}
              />
            ))}
          </View>
        </ScrollView>
      )}
    </MorePage>
  );
};

export default AdminUsersScreen;
