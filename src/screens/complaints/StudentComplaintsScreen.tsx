import React, { useCallback, useState } from 'react';
import { Image, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Header from '../../components/Header';
import AppRefreshControl from '../../components/AppRefreshControl';
import VectorIcon from '../../components/VectorIcon';
import { theme, onThemeChange } from '../../utils/theme';
import { apiErr } from '../../utils/filePickers';
import { useFocusLoad } from '../../hooks/useRefresh';
import { StudentComplaint, getStudentComplaints } from '../../api/studentComplaintApi';
import { DocNoData } from '../more/docUi';
import { ErrorBox } from '../admin/adminTransportUi';
import { GroupsSkeleton } from '../admin/feeSetupUi';

/**
 * Complaints (student): what the school has recorded about the student in
 * Admin → More → Complaints, newest first and read only — each one's title,
 * the day it was made, what it says and the file attached (a photo shows
 * small and opens full; any other file opens by its name).
 */
const StudentComplaintsScreen = () => {
  const navigation = useNavigation<any>();
  const [list, setList] = useState<StudentComplaint[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setList(await getStudentComplaints());
    } catch (e) {
      setError(apiErr(e, 'Could not load complaints.'));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusLoad(load);

  const body = () => {
    if (error && !list) return <ErrorBox message={error} onRetry={load} />;
    if (!list) return <GroupsSkeleton groups={2} lines={3} />;
    if (list.length === 0) {
      return (
        <DocNoData
          icon="chatbox-ellipses-outline"
          title="No complaints"
          subtitle="Nothing has been recorded about you by the school."
        />
      );
    }
    return list.map((c, i) => (
      <View key={c.id} style={[s.item, i === list.length - 1 && s.itemLast]}>
        <View style={s.head}>
          <Text style={s.title} numberOfLines={2}>
            {c.title}
          </Text>
          {!!c.date && <Text style={s.date}>{c.date}</Text>}
        </View>
        <Text style={s.description}>{c.description}</Text>
        {!!c.file_url &&
          (c.is_image ? (
            <TouchableOpacity activeOpacity={0.8} onPress={() => Linking.openURL(c.file_url!)}>
              <Image source={{ uri: c.file_url }} style={s.photo} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={s.file} activeOpacity={0.7} onPress={() => Linking.openURL(c.file_url!)}>
              <VectorIcon iconSet="Ionicons" iconName="document-attach-outline" size={18} color={theme.colors.primary} />
              <Text style={s.fileName} numberOfLines={1}>
                {c.file_name || 'Attachment'}
              </Text>
            </TouchableOpacity>
          ))}
      </View>
    ));
  };

  return (
    <View style={s.root}>
      <Header title="Complaints" onBackPress={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <AppRefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
      >
        {body()}
      </ScrollView>
    </View>
  );
};

export default StudentComplaintsScreen;

const __mk_s = () =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.colors.card },
    scroll: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 40 },
    item: {
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
      gap: 8,
    },
    itemLast: { borderBottomWidth: 0 },
    head: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    title: { flex: 1, fontSize: 15, fontWeight: '700', color: theme.colors.textPrimary },
    date: { fontSize: 12, color: theme.colors.textMuted, marginTop: 2 },
    description: { fontSize: 14, lineHeight: 21, color: theme.colors.textSecondary },
    photo: { width: 140, height: 100, borderRadius: 10, backgroundColor: theme.colors.background },
    file: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      alignSelf: 'flex-start',
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 999,
      backgroundColor: theme.colors.background,
    },
    fileName: { maxWidth: 240, fontSize: 13, fontWeight: '500', color: theme.colors.primary },
  });

// Themed stylesheets — rebuilt on light/dark toggle.
let s = __mk_s();
onThemeChange(() => {
  s = __mk_s();
});
