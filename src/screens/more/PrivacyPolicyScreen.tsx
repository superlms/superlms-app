import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { ScrollView } from 'react-native';
import { MorePage } from './moreLook';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { getPrivacyPolicy } from '../../api/authApi';
import {
  DocParts,
  DocIntro,
  DocSection,
  DocBody,
  DocNoData,
  DocSkeleton,
  DocError,
  lastUpdated,
  type DocShape,
} from './docUi';

interface Section { head: string; desc: string; }
interface PrivacyData {
  metadata:     { sections: Section[] };
  last_updated: string;
}

const TITLE = 'Privacy Policy';

// The policy's opening sections as they read — the heading's and each line's
// length in characters — so the loading page has the policy's own shape.
const SHAPE: DocShape[] = [
  // Introduction
  { head: 12, lines: [57, 24, 103, 50, 28, 0, 447, 0, 327, 0, 191, 94, 87, 131, 97, 116, 123, 138, 157, 216, 99, 0, 241, 0, 207] },
  // Applicability
  { head: 13, lines: [84, 44, 35, 19, 19, 19, 15, 30, 33, 71, 27, 27, 51] },
];

const PrivacyPolicyScreen = () => {
  const navigation = useNavigation<any>();
  const back = () => navigation.goBack();
  const [data, setData]       = useState<PrivacyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await getPrivacyPolicy());
    } catch (e: any) {
      if (e?.response?.status === 404) {
        setData({} as PrivacyData);
      } else {
        setError(e?.response?.data?.message ?? 'Failed to load privacy policy.');
      }
    } finally {
      setLoading(false);
    }
  };

  const { refreshing, onRefresh } = useRefresh(fetchData);
  useFocusLoad(fetchData);

  // "Last updated", then the policy's sections.
  if (loading) {
    return (
      <MorePage title={TITLE} onBack={back}>
        <DocSkeleton intro={{ meta: true }} shape={SHAPE} />
      </MorePage>
    );
  }
  if (error || !data) {
    return (
      <MorePage title={TITLE} onBack={back}>
        <DocError message={error || 'Something went wrong.'} onRetry={fetchData} />
      </MorePage>
    );
  }

  const sections = data.metadata?.sections ?? [];

  return (
    <MorePage title={TITLE} onBack={back}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <DocParts>
          {sections.length === 0 && (
            <DocNoData
              icon="lock-closed-outline"
              subtitle="The privacy policy hasn’t been added yet. Pull down to refresh."
            />
          )}
          {sections.length > 0 && !!data.last_updated && <DocIntro meta={lastUpdated(data.last_updated)} />}
          {sections.map((sec, i) => (
            <DocSection key={i} title={sec.head}>
              <DocBody>{sec.desc}</DocBody>
            </DocSection>
          ))}
        </DocParts>
      </ScrollView>
    </MorePage>
  );
};

export default PrivacyPolicyScreen;
