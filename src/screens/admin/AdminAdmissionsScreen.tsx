import React, { useCallback, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useRefresh } from '../../hooks/useRefresh';
import { apiErr } from '../../utils/filePickers';
import { AdmissionRow, AdmissionStats, getAdmissions } from '../../api/adminMoreApi';
import { AppAlert } from '../../components/AppDialog';
import { DocNoData } from '../more/docUi';
import {
  MoreFigures,
  MorePage,
  MoreRow,
  MoreRowsSkeleton,
  MoreSearch,
  moreStyles,
  type Tone,
} from '../more/moreLook';
import { NotificationTabs } from '../notification/notificationLook';

/**
 * Admission enquiries as rows with a line between them: the totals, a search
 * and where they stand, then each applicant. A row opens the enquiry.
 */

const TONES: Record<string, Tone> = { pending: 'amber', updated: 'teal', admitted: 'teal' };
export const admissionTone = (status: string) => TONES[status];
export const admissionStatus = (status?: string) =>
  status ? status.charAt(0).toUpperCase() + status.slice(1) : '';

type StatusKey = 'all' | 'pending' | 'updated' | 'admitted';
const FILTERS: { key: StatusKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'updated', label: 'Updated' },
  { key: 'admitted', label: 'Admitted' },
];

const AdminAdmissionsScreen = ({ navigation }: any) => {
  const [rows, setRows] = useState<AdmissionRow[]>([]);
  const [stats, setStats] = useState<AdmissionStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusKey>('all');
  // Each letter typed asks again; only the last answer counts.
  const lastLoad = useRef(0);

  const load = useCallback(async () => {
    const mine = ++lastLoad.current;
    setLoading(true);
    try {
      const res = await getAdmissions({
        search: search.trim() || undefined,
        status: status === 'all' ? undefined : status,
      });
      if (mine !== lastLoad.current) return;
      setRows(res.admissions);
      setStats(res.stats);
    } catch (e) {
      if (mine === lastLoad.current) AppAlert.alert('Error', apiErr(e, 'Could not load admissions.'));
    } finally {
      if (mine === lastLoad.current) setLoading(false);
    }
  }, [search, status]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  const { refreshing, onRefresh } = useRefresh(load);

  return (
    <MorePage
      title="Admissions"
      onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('PanelHome'))}
    >
      <MoreFigures
        items={[
          { label: 'Total', value: stats?.total },
          { label: 'Pending', value: stats?.pending },
          { label: 'Admitted', value: stats?.admitted },
        ]}
      />
      <MoreSearch value={search} onChangeText={setSearch} onSubmit={load} placeholder="Search name, mobile, email" />
      <NotificationTabs tabs={FILTERS} active={status} onChange={setStatus} />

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
              icon="person-add-outline"
              title="No admission enquiries"
              subtitle={search.trim() || status !== 'all' ? 'No enquiry matches these filters.' : undefined}
            />
          )}
          <View style={moreStyles.rows}>
            {rows.map((r, i) => (
              <MoreRow
                key={r.id}
                letter={r.student_name || '?'}
                title={r.student_name}
                body={[r.class ?? '—', r.stream, r.guardian_name].filter(Boolean).join(' · ')}
                meta={[admissionStatus(r.status), r.mobile || r.email].filter(Boolean).join(' · ')}
                tone={admissionTone(r.status)}
                isLast={i === rows.length - 1}
                onPress={() => navigation.navigate('AdminAdmissionDetail', { admission: r })}
              />
            ))}
          </View>
        </ScrollView>
      )}
    </MorePage>
  );
};

export default AdminAdmissionsScreen;
