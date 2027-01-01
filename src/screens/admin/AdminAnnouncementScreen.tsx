import React, { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import moment from 'moment';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import AppRefreshControl from '../../components/AppRefreshControl';
import { BarSpace } from '../../components/FloatingBar';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { FONT_HEADING } from '../../utils/appFont';
import { apiErr } from '../../utils/filePickers';
import {
  AdminAnnouncement,
  AnnouncementStats,
  AnnouncementType,
  ClassOption,
  getAdminAnnouncements,
} from '../../api/adminContentApi';
import { AnalyticsTabs } from '../analytics/analyticsLook';
import {
  AnnouncementRow,
  AnnouncementDay,
  AnnouncementListSkeleton,
  announcementStyles as look,
} from '../announcement/announcementLook';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { DocNoData } from '../more/docUi';
import { SITE, SitePage } from '../more/siteLook';
import { groupByDay, timeLabel } from '../notification/inboxUi';
import { SubjectsError } from '../subjects/SubjectsScreen';
import { DateSheet } from './adminFormUi';

/**
 * The school's announcements in the website's look, as a student's list is —
 * a card per day with its announcements in it — with the admin panel's filters over
 * it: the period (all, or the last 7 to 60 days), the audience, and one day
 * picked from the calendar beside it. The panel's totals come first. A tap
 * opens the announcement, to edit or delete; + posts a new one. Announcements
 * go after 60 days, as on the panel.
 */

const TITLE = 'Announcement';

type PeriodKey = 'all' | '7' | '15' | '30' | '60';

const PERIODS: { key: PeriodKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: '7', label: '7 Days' },
  { key: '15', label: '15 Days' },
  { key: '30', label: '30 Days' },
  { key: '60', label: '60 Days' },
];

type AudienceKey = 'all' | 'user' | 'teacher';

const AUDIENCES: { key: AudienceKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'user', label: 'Students' },
  { key: 'teacher', label: 'Teachers' },
];

/** Who it went to: "Everyone", "Teachers", "Students · Class 5". */
export const audienceLabel = (a: Pick<AdminAnnouncement, 'type' | 'standard_name'>) => {
  if (a.type === 'teacher') return 'Teachers';
  if (a.type === 'user') return a.standard_name ? `Students · ${a.standard_name}` : 'Students · All classes';
  return 'Everyone';
};

const postedAt = (a: AdminAnnouncement) => (a.created_at ? moment(a.created_at).valueOf() : 0);

// The school's classes, kept from the last load for the form's class picker.
let knownClasses: ClassOption[] = [];
export const lastKnownClasses = () => knownClasses;

/** The panel's totals, in one card. */
const Totals = ({ stats }: { stats: AnnouncementStats | null }) => (
  <View style={s.totals}>
    {[
      { label: 'Total', value: stats?.total },
      { label: 'This month', value: stats?.this_month },
      { label: 'Last month', value: stats?.last_month ?? 0 },
    ].map((f, i) => (
      <View key={f.label} style={[s.total, i > 0 && s.totalLine]}>
        {stats ? <Text style={s.totalValue}>{f.value}</Text> : <Skeleton width={30} height={26} />}
        <Text style={s.totalLabel}>{f.label}</Text>
      </View>
    ))}
  </View>
);

const AdminAnnouncementScreen = ({ navigation }: any) => {
  const [items, setItems] = useState<AdminAnnouncement[]>([]);
  const [stats, setStats] = useState<AnnouncementStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<PeriodKey>('all');
  const [date, setDate] = useState<string | null>(null);
  const [audience, setAudience] = useState<AudienceKey>('all');
  const [dateOpen, setDateOpen] = useState(false);
  const loadedOnce = useRef(false);
  // The filters stay in reach while the list loads; only the last choice's answer counts.
  const lastLoad = useRef(0);

  // The skeleton shows on the first load, a filter change, a pull to refresh
  // and Try again; coming back from an announcement updates the list in place.
  const load = useCallback(
    async (showSkeleton = !loadedOnce.current) => {
      const mine = ++lastLoad.current;
      if (showSkeleton) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await getAdminAnnouncements({
          type: audience === 'all' ? undefined : (audience as AnnouncementType),
          days: period === 'all' ? undefined : Number(period),
          date: date ?? undefined,
        });
        if (mine !== lastLoad.current) return;
        setItems(res.announcements);
        setStats(res.stats);
        setError(null);
        knownClasses = res.standards;
        loadedOnce.current = true;
      } catch (e) {
        if (mine !== lastLoad.current) return;
        // Coming back to the list with no connection leaves what is already on it.
        if (showSkeleton || !loadedOnce.current) setError(apiErr(e, 'Could not load announcements.'));
      } finally {
        if (mine === lastLoad.current) setLoading(false);
      }
    },
    [audience, period, date],
  );

  const firstRun = useRef(true);
  useFocusLoad(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    load(false);
  });
  // Opening the screen and every filter change load with the skeleton.
  React.useEffect(() => {
    load(true);
  }, [load]);

  const { refreshing, onRefresh } = useRefresh(() => load(true));

  const sections = useMemo(() => groupByDay(items, postedAt), [items]);

  const pickPeriod = (k: PeriodKey) => {
    setDate(null);
    setPeriod(k);
  };

  const header = (
    <>
      <Totals stats={stats} />
      {!!date && (
        <TouchableOpacity
          style={s.picked}
          activeOpacity={0.75}
          onPress={() => setDate(null)}
          accessibilityRole="button"
          accessibilityLabel="Clear the chosen day"
        >
          <Text style={s.pickedText}>{`Posted on ${moment(date).format('D MMM YYYY')}`}</Text>
          <VectorIcon iconSet="Ionicons" iconName="close" size={15} color={SITE.teal700} />
        </TouchableOpacity>
      )}
    </>
  );

  return (
    <SitePage>
      <AttendanceHeader
        title={TITLE}
        onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('PanelHome'))}
        right={{
          icon: 'add',
          size: 22,
          label: 'New announcement',
          onPress: () => navigation.navigate('AdminAnnouncementForm'),
        }}
      />

      {/* A picked day stands in for the period, as on the panel. */}
      <AnalyticsTabs<PeriodKey | 'date'>
        tabs={PERIODS}
        active={date ? 'date' : period}
        onChange={k => k !== 'date' && pickPeriod(k)}
      />
      <View style={s.audience}>
        <View style={s.fill}>
          <AnalyticsTabs tabs={AUDIENCES} active={audience} onChange={setAudience} />
        </View>
        <TouchableOpacity
          style={[s.calendar, !!date && s.calendarOn]}
          activeOpacity={0.8}
          hitSlop={6}
          onPress={() => setDateOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Announcements of a day"
        >
          <VectorIcon
            iconSet="Ionicons"
            iconName="calendar-outline"
            size={17}
            color={date ? SITE.white : SITE.teal700}
          />
        </TouchableOpacity>
      </View>

      {loading ? (
        <>
          <View style={s.loadingHead}>{header}</View>
          <AnnouncementListSkeleton />
        </>
      ) : error ? (
        <SubjectsError message={error} onRetry={() => load(true)} />
      ) : (
        <FlatList
          data={sections}
          keyExtractor={day => day.title}
          contentContainerStyle={look.list}
          showsVerticalScrollIndicator={false}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <DocNoData
              icon="megaphone-outline"
              title="No announcements"
              subtitle={
                date
                  ? 'Nothing was posted on this day.'
                  : 'Nothing posted for this audience and period. Announcements go after 60 days.'
              }
            />
          }
          ListFooterComponent={<BarSpace />}
          renderItem={({ item: day }) => (
            <AnnouncementDay title={day.title}>
              {day.data.map((item, i) => {
                const at = postedAt(item);
                return (
                  <AnnouncementRow
                    key={item.id}
                    first={i === 0}
                    title={item.announcement_name}
                    body={item.announcement_content}
                    kind={audienceLabel(item)}
                    time={at ? timeLabel(at) : undefined}
                    attachment={!!(item.image_url || item.pdf_url)}
                    onPress={() => navigation.navigate('AdminAnnouncementDetail', { item })}
                  />
                );
              })}
            </AnnouncementDay>
          )}
        />
      )}

      <DateSheet
        visible={dateOpen}
        value={date}
        title="Announcements of a day"
        maxDate={moment().format('YYYY-MM-DD')}
        onPick={d => setDate(d)}
        onClose={() => setDateOpen(false)}
      />
    </SitePage>
  );
};

export default AdminAnnouncementScreen;

const s = StyleSheet.create({
  fill: { flex: 1 },

  // Audience, with the calendar at its end
  audience: { flexDirection: 'row', alignItems: 'flex-end', paddingRight: 16 },
  calendar: {
    width: 38,
    height: 38,
    marginBottom: 2,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: SITE.edge,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.white,
  },
  calendarOn: { borderColor: SITE.teal, backgroundColor: SITE.teal },

  // Totals
  loadingHead: { paddingHorizontal: 16 },
  totals: {
    flexDirection: 'row',
    marginTop: 14,
    paddingVertical: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },
  total: { flex: 1, alignItems: 'center', gap: 2 },
  totalLine: { borderLeftWidth: 1, borderLeftColor: '#edf2f0' },
  totalValue: {
    fontFamily: FONT_HEADING,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: SITE.ink,
  },
  totalLabel: { fontSize: 12, lineHeight: 17, color: SITE.muted },

  // The day picked
  picked: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 12,
    paddingLeft: 14,
    paddingRight: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: SITE.teal50,
  },
  pickedText: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: SITE.teal700 },
});
