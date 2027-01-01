import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { Linking, ScrollView } from 'react-native';
import { MorePage } from './moreLook';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { getRulesRegulations } from '../../api/authApi';
import {
  DocParts,
  DocIntro,
  DocSection,
  DocList,
  DocBody,
  DocRow,
  DocNoData,
  DocSkeleton,
  DocError,
  lastUpdated,
  DOC_FALLBACK_SHAPE,
  docShapeOf,
  useDocShape,
} from './docUi';

interface Section      { head: string; desc: string; }
interface FileItem     { title: string; file_path: string; file_type: string; }
interface AdditionalInfo { key: string; value: string; }

interface RulesData {
  sections:        Section[];
  files:           FileItem[];
  additional_info: AdditionalInfo[];
  last_updated:    string;
}

const TITLE = 'Rules & Regulations';

const contactCfg = (key: string) => {
  const k = key.toLowerCase();
  if (k.includes('email') || k.includes('mail')) return { icon: 'mail', action: (v: string) => Linking.openURL(`mailto:${v}`) };
  if (k.includes('phone') || k.includes('mobile')) return { icon: 'phone', action: (v: string) => Linking.openURL(`tel:${v}`) };
  return { icon: 'info', action: undefined as undefined | ((v: string) => void) };
};

const RulesRegulationsScreen = () => {
  const navigation = useNavigation<any>();
  const back = () => navigation.goBack();
  const [data, setData]       = useState<RulesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [shape, rememberShape] = useDocShape('rules', DOC_FALLBACK_SHAPE);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getRulesRegulations();
      setData(res);
      // The next loading skeleton takes the shape of these rules.
      rememberShape(docShapeOf(res?.sections ?? []));
    } catch (e: any) {
      if (e?.response?.status === 404) {
        setData({} as RulesData);
      } else {
        setError(e?.response?.data?.message ?? 'Failed to load rules & regulations.');
      }
    } finally {
      setLoading(false);
    }
  };

  const { refreshing, onRefresh } = useRefresh(fetchData);
  useFocusLoad(fetchData);

  // "Last updated", then the school's rules line for line as they read last
  // time, down to the bottom of the screen; the documents list after them.
  if (loading) {
    return (
      <MorePage title={TITLE} onBack={back}>
        <DocSkeleton intro={{ meta: true }} shape={shape} lists={[{ rows: 2 }]} />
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

  const sections = data.sections ?? [];
  const files = data.files ?? [];
  const additional = data.additional_info ?? [];
  const isEmpty = sections.length === 0 && files.length === 0 && additional.length === 0;

  return (
    <MorePage title={TITLE} onBack={back}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <DocParts>
          {isEmpty && (
            <DocNoData
              icon="shield-checkmark-outline"
              subtitle="Nothing has been added yet. Pull down to refresh."
            />
          )}
          {!isEmpty && !!data.last_updated && <DocIntro meta={lastUpdated(data.last_updated)} />}

          {sections.map((sec, i) => (
            <DocSection key={i} title={sec.head}>
              <DocBody>{sec.desc}</DocBody>
            </DocSection>
          ))}

          {files.length > 0 && (
            <DocSection title="Documents">
              <DocList>
                {files.map((file, i) => (
                  <DocRow
                    key={i}
                    icon="file-text"
                    title={file.title}
                    sub={file.file_type?.toUpperCase()}
                    trailingIcon="download-outline"
                    onPress={() => Linking.openURL(file.file_path)}
                    isLast={i === files.length - 1}
                  />
                ))}
              </DocList>
            </DocSection>
          )}

          {additional.length > 0 && (
            <DocSection title="Contact">
              <DocList>
                {additional.map((item, i) => {
                  const cfg = contactCfg(item.key);
                  return (
                    <DocRow
                      key={i}
                      icon={cfg.icon}
                      title={item.value}
                      trailingIcon={cfg.action ? 'chevron-forward' : undefined}
                      onPress={cfg.action ? () => cfg.action!(item.value) : undefined}
                      isLast={i === additional.length - 1}
                    />
                  );
                })}
              </DocList>
            </DocSection>
          )}
        </DocParts>
      </ScrollView>
    </MorePage>
  );
};

export default RulesRegulationsScreen;
