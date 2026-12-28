import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AppRefreshControl from '../../components/AppRefreshControl';
import { AppAlert } from '../../components/AppDialog';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { FONT_HEADING } from '../../utils/appFont';
import { dashboardErrorMessage } from '../../api/dashboardApi';
import {
  assignPanelArrangement,
  getPanelAnalytics,
  type PanelAnalytics as Data,
  type PanelAnalyticsFilters as Filters,
  type PanelBars,
  type PanelRanker,
} from '../../api/adminPanelApi';
import { Note, StatTiles } from '../analytics/analyticsLook';
import { AttendanceHeader } from '../attendance/attendanceLook';
import {
  BarRow,
  CLASS,
  Caption,
  DateLine,
  Figures,
  GraphKey,
  GroupTitle,
  HomeCard,
  HomeError,
  HomeSkeleton,
  KpiCards,
  LOW_INK,
  Letter,
  RING,
  RingChart,
  Row,
  Tag,
  homeScroll,
} from '../home/homeLook';
import { SITE, SitePage } from '../more/siteLook';
import { BarChart, HBarChart, inrAxis, inrFull } from './panelCharts';
import { Filter } from './panelUi';
import { useAdminLinks } from './adminDashUi';

const num = (n: number) => Number(n || 0).toLocaleString('en-IN');
const money = (n: number) => inrFull(Math.round(Number(n) || 0));

// The graphs' colours: the website's teal for what is good, rose for what is not.
const G = { teal: SITE.teal, rose: RING.bad, rest: CLASS };
const FEE_KEY = [
  { label: 'Collected', color: G.teal },
  { label: 'Remaining', color: G.rest },
];

type Tone = 'teal' | 'red' | 'grey';

// The WhatsApp kinds' colours, and how far a message got.
const WA_COLORS: Record<string, string> = {
  absent_alert: RING.bad,
  fee_received: SITE.teal,
  credentials: SITE.olive,
  welcome: CLASS,
};
const WA_STATUS: Record<string, { label: string; tone: Tone }> = {
  read: { label: 'Read', tone: 'teal' },
  delivered: { label: 'Delivered', tone: 'teal' },
  sent: { label: 'Sent', tone: 'grey' },
  failed: { label: 'Not delivered', tone: 'red' },
};
const ENQUIRY_TAG: Record<string, Tone> = { Responded: 'teal', Pending: 'red', New: 'grey' };

/**
 * The school's Analytics: the web panel's page, figure for figure and in its
 * order, in the dashboards' look and with no line graphs — Key Metrics; Attendance (the 30-day rate trend,
 * today's student split, each month's volume and the class ranking); Student
 * Performance (the top and bottom ten by exam marks, by class and section);
 * Admissions & Enquiries; Fee (by class, recovery, and transport by class and
 * route); WhatsApp; and Operations (today's absent teachers' periods, to cover).
 */
const AdminAnalyticsScreen = ({ navigation }: any) => {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const filters = useRef<Filters>({});
  const links = useAdminLinks(navigation);

  // Operations: the teacher picked for each period, and the one just saved.
  const [chosen, setChosen] = useState<Record<number, number>>({});
  const [saving, setSaving] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await getPanelAnalytics(filters.current));
    } catch (e: any) {
      console.log('[getPanelAnalytics] Error:', e?.response?.status, e?.message);
      setError(dashboardErrorMessage(e));
    }
  }, []);

  const { refreshing, onRefresh } = useRefresh(load);
  useFocusLoad(load);

  // A filter changed: read the page again with it.
  const refilter = async (next: Filters) => {
    filters.current = { ...filters.current, ...next };
    setBusy(true);
    try {
      await load();
    } finally {
      setBusy(false);
    }
  };

  const assign = async (id: number) => {
    const teacher = chosen[id];
    if (!teacher) return;
    setSaving(id);
    try {
      await assignPanelArrangement(id, teacher);
      setSaved(true);
      await load();
    } catch (e: any) {
      AppAlert.alert('Arrangement', e?.response?.data?.message || 'Could not save. Please try again.');
    } finally {
      setSaving(null);
    }
  };

  return (
    <SitePage>
      <AttendanceHeader
        title="Analytics"
        onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('PanelHome'))}
        busy={busy}
      />
      {!data ? (
        error ? (
          <HomeError message={error} onRetry={load} />
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} scrollEnabled={false}>
            <HomeSkeleton />
          </ScrollView>
        )
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={s.scroll}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <DateLine text={data.date} />

          <HomeCard icon="school-outline" title="At a glance">
            <Figures
              items={[
                { value: num(data.stats.totalStudents), label: 'Students' },
                { value: `${data.kpis.student_rate}%`, label: 'Attendance' },
                { value: `${data.kpis.collect_rate}%`, label: 'Collected' },
              ]}
            />
          </HomeCard>

          <KeyMetrics data={data} />
          <Attendance data={data} />
          <Performance data={data} onFilter={refilter} />
          <Admissions data={data} onFilter={refilter} navigation={navigation} canEnquiries={links.can('enquiries')} />
          <Fee data={data} />
          <WhatsApp data={data} onFilter={refilter} />
          <Operations
            data={data}
            chosen={chosen}
            onChoose={(id, t) => setChosen(c => ({ ...c, [id]: t }))}
            saving={saving}
            saved={saved}
            onAssign={assign}
          />
        </ScrollView>
      )}
    </SitePage>
  );
};

export default AdminAnalyticsScreen;

// ── Key Metrics ──────────────────────────────────────────────────────────────
// Eight tiles: Fee Collection is the share of the whole fee (academic +
// transport + Last Year Dues) that has come in; the three after it are what
// that whole fee is made of.
const KeyMetrics = ({ data }: { data: Data }) => {
  const k = data.kpis;
  const d = k.student_delta;
  return (
    <>
      <GroupTitle title="Key Metrics" />
      <KpiCards
        items={[
          {
            icon: 'people-outline',
            label: 'Students Present',
            value: `${k.student_rate}%`,
            bar: k.student_rate,
            note: !k.student_marked ? 'Not marked yet today' : d === 0 ? '0% vs yesterday' : null,
            delta: k.student_marked && d !== 0 ? { text: `${d > 0 ? '▲' : '▼'} ${Math.abs(d)}% vs yesterday`, good: d > 0 } : null,
          },
          { icon: 'school-outline', label: 'Teachers Present', value: `${k.teacher_rate}%`, bar: k.teacher_rate, note: 'Today' },
          { icon: 'wallet-outline', label: 'Fee Collection', value: `${k.collect_rate}%`, bar: k.collect_rate, note: `of ${money(data.fee.stats.totalFee)} total fee` },
          { icon: 'book-outline', label: 'Academic Fee', value: money(k.academic_fee), note: 'total' },
          { icon: 'bus-outline', label: 'Transport Fee', value: money(k.transport_fee), note: 'total' },
          { icon: 'time-outline', label: 'Last Year Dues', value: money(k.last_year_dues), note: 'total' },
          { icon: 'alert-circle-outline', label: 'Unpaid Students', value: num(k.unpaid_students), note: 'no payment yet', low: k.unpaid_students > 0 },
          { icon: 'person-add-outline', label: 'New Admissions', value: num(k.new_admissions), note: 'last 30 days' },
        ]}
      />
    </>
  );
};

// ── Attendance ───────────────────────────────────────────────────────────────
// A bar a day; a tap on one says how many were present and absent.
const RateBars = ({
  labels,
  rate,
  present,
  absent,
}: {
  labels: string[];
  rate: (number | null)[];
  present: (number | null)[];
  absent: (number | null)[];
}) => (
  <BarChart
    labels={labels}
    sets={[{ label: 'Attendance', data: rate, color: G.teal }]}
    height={110}
    max={100}
    step={50}
    yFormat={v => `${v}%`}
    tip={i => ({
      title: labels[i],
      lines:
        rate[i] == null
          ? [{ text: 'Nobody marked' }]
          : [{ text: `${rate[i]}% · Present ${num(present[i] ?? 0)} · Absent ${num(absent[i] ?? 0)}`, color: G.teal }],
    })}
  />
);

const Attendance = ({ data }: { data: Data }) => {
  const a = data.attendance;
  const t = a.daily_trend;
  const split = a.split;
  const marked = split.present + split.absent;
  const m = a.monthly;

  return (
    <>
      <GroupTitle title="Attendance" />

      <HomeCard icon="trending-up-outline" title="Attendance Rate Trend" sub="Daily % · last 30 days">
        <Caption text="Students" />
        <RateBars labels={t.labels} rate={t.student} present={t.studentPresent} absent={t.studentAbsent} />
        <Caption text="Teachers" />
        <RateBars labels={t.labels} rate={t.teacher} present={t.teacherPresent} absent={t.teacherAbsent} />
      </HomeCard>

      {/* Student split: today's students, present against absent */}
      <HomeCard icon="pie-chart-outline" title="Student Split" sub={`Today · ${data.today_label}`}>
        {marked > 0 ? (
          <RingChart
            center={`${split.presentPct}%`}
            caption="present"
            parts={[
              { label: 'Present', count: split.present, color: G.teal },
              { label: 'Absent', count: split.absent, color: G.rose },
            ]}
          />
        ) : (
          <Note>Student attendance is not marked yet today.</Note>
        )}
      </HomeCard>

      {/* Volume: each month's average attendance %, from 1 April of the session */}
      {(
        [
          ['Student Attendance Volume', m.student],
          ['Teacher Attendance Volume', m.teacher],
        ] as const
      ).map(([title, series]) => (
        <HomeCard key={title} icon="bar-chart-outline" title={title} sub={`Average of the days' % per month · from ${m.from}`}>
          <BarChart
            labels={m.labels}
            sets={[{ label: 'Attendance', data: series as (number | null)[], color: G.teal }]}
            max={100}
            yFormat={v => `${v}%`}
            tip={i => (series[i] == null ? null : { lines: [{ text: `${series[i]}%` }] })}
          />
        </HomeCard>
      ))}

      {/* Class-wise ranking */}
      <HomeCard icon="podium-outline" title="Class-wise Attendance Ranking" sub="Average of each day's attendance % · overall">
        {a.class_rank.length > 0 ? (
          a.class_rank.map((r, i) => (
            <BarRow
              key={`${r.name}-${i}`}
              label={`${i + 1}. ${r.name}`}
              pct={r.pct}
              low={r.pct < 70}
              isLast={i === a.class_rank.length - 1}
            />
          ))
        ) : (
          <Note>No attendance recorded yet.</Note>
        )}
      </HomeCard>
    </>
  );
};

// A student's photo, or the first letter of the name.
const Face = ({ uri, name }: { uri?: string | null; name: string }) =>
  uri ? <Image source={{ uri }} style={s.face} /> : <Letter text={name} />;

// ── Student Performance ──────────────────────────────────────────────────────
const RankerRows = ({ list, low }: { list: PanelRanker[]; low?: boolean }) => (
  <>
    {list.map((st, i) => (
      <View key={`${st.rank}-${i}`} style={[s.ranker, i < list.length - 1 && s.rowLine]}>
        <Text style={s.rankerNo} numberOfLines={1} adjustsFontSizeToFit>{st.rank}</Text>
        <Face uri={st.photo} name={st.name} />
        <View style={s.rankerBody}>
          <Text style={s.rankerName} numberOfLines={1}>
            {st.name}
          </Text>
          <Text style={s.rankerMeta} numberOfLines={1}>
            {st.class} · {st.section}
          </Text>
        </View>
        <View style={s.rankerScore}>
          <Text style={[s.rankerPct, low && s.low]}>{st.score}%</Text>
          <Text style={s.rankerMarks}>
            {Number(st.obtained)} / {Number(st.max)}
          </Text>
        </View>
      </View>
    ))}
  </>
);

const Performance = ({ data, onFilter }: { data: Data; onFilter: (f: Filters) => void }) => {
  const p = data.performance;
  return (
    <>
      <GroupTitle title="Student Performance" />
      <View style={s.filters}>
        <Filter
          title="Class"
          value={p.class ?? ''}
          options={[{ label: 'All Classes', value: '' }, ...p.standards.map(c => ({ label: c.name, value: c.id }))]}
          onChange={v => onFilter({ class: v === '' ? null : Number(v), section: null })}
        />
        {p.sections.length > 0 && (
          <Filter
            title="Section"
            value={p.section ?? ''}
            options={[{ label: 'All Sections', value: '' }, ...p.sections.map(c => ({ label: c.name, value: c.id }))]}
            onChange={v => onFilter({ section: v === '' ? null : Number(v) })}
          />
        )}
      </View>

      {/* Ranked on exam marks: the first ten and the last ten */}
      {(
        [
          ['Top 10 Rankers', p.top, false, 'trophy-outline'],
          ['Bottom 10 Rankers', p.bottom, true, 'trending-down-outline'],
        ] as const
      ).map(([title, list, low, icon]) => (
        <HomeCard key={title} icon={icon} title={title}>
          {list.length > 0 ? (
            <RankerRows list={list as PanelRanker[]} low={low} />
          ) : (
            <Note>{p.top.length ? 'Everyone with exam marks is in the top 10.' : 'No exam marks for the selected filters.'}</Note>
          )}
        </HomeCard>
      ))}
    </>
  );
};

// ── Admissions & Enquiries ───────────────────────────────────────────────────
const Admissions = ({
  data,
  onFilter,
  navigation,
  canEnquiries,
}: {
  data: Data;
  onFilter: (f: Filters) => void;
  navigation: any;
  canEnquiries: boolean;
}) => {
  const ad = data.admissions;
  const tr = ad.trend;
  const e = data.enquiries.stats;
  const shownDates = tr.labels.length;

  return (
    <>
      <GroupTitle title="Admissions & Enquiries" />

      <HomeCard
        icon="person-add-outline"
        title="Admissions Trend"
        sub={`${num(ad.total)} admission${ad.total === 1 ? '' : 's'} · ${
          tr.dates > shownDates ? `the last ${shownDates} admission dates` : 'counted on admission date'
        }`}
      >
        <View style={s.filters}>
          <Filter
            title="School year"
            value={ad.year}
            options={ad.years.map(y => ({ label: `Apr ${y} – Mar ${y + 1}`, value: y }))}
            onChange={v => onFilter({ admission_year: Number(v) })}
          />
        </View>
        {/* One bar for each date students were admitted on, its number over it */}
        <BarChart
          labels={tr.labels}
          sets={[{ label: 'Admissions', data: tr.data, color: G.teal }]}
          maxBar={30}
          integer
          rotate={tr.labels.length > 4}
          values={v => num(v)}
          tip={i => ({ title: tr.labels[i], lines: [{ text: `Admissions: ${tr.data[i]}`, color: G.teal }] })}
        />
        {ad.total === 0 && (
          <Note>
            Nothing recorded for this school year — try an earlier one. Students with no admission date are counted on the
            day their record was created.
          </Note>
        )}
      </HomeCard>

      {/* Enquiry funnel + the latest */}
      <HomeCard icon="funnel-outline" title="Enquiry Funnel">
        <Figures
          items={[
            { value: String(e.total), label: 'Total' },
            { value: String(e.responded), label: 'Responded' },
            { value: String(e.pending), label: 'Pending', low: e.pending > 0 },
          ]}
        />
        <Text style={s.centerNote}>
          {e.student} student · {e.teacher} teacher · {e.website} website
        </Text>
        <BarRow label="Response rate" pct={e.rate} isLast />
        <Caption text="Latest enquiries" />
        {data.enquiries.latest.length > 0 ? (
          data.enquiries.latest.map((q, i) => {
            const tag = ENQUIRY_TAG[q.status] ?? ENQUIRY_TAG.New;
            return (
              <Row
                key={`${q.name}-${i}`}
                lead={<Letter text={q.name} />}
                title={q.name}
                meta={`${q.source} · ${q.time}`}
                trailing={<Tag text={q.status} tone={tag} />}
                onPress={
                  canEnquiries
                    ? () => navigation.navigate('AdminEnquiries', { screen: 'AdminEnquiriesHome', params: { tab: q.tab } })
                    : undefined
                }
                isLast={i === data.enquiries.latest.length - 1}
              />
            );
          })
        ) : (
          <Note>No enquiries yet.</Note>
        )}
      </HomeCard>
    </>
  );
};

// ── Fee ──────────────────────────────────────────────────────────────────────
const ClassBars = ({ bars }: { bars: PanelBars }) => (
  <BarChart
    labels={bars.labels}
    sets={[
      { label: 'Collected', data: bars.collected, color: G.teal },
      { label: 'Remaining', data: bars.remaining, color: G.rest },
    ]}
    yFormat={inrAxis}
    tip={i => ({
      title: bars.labels[i],
      lines: [
        { text: `Collected: ${inrFull(bars.collected[i])}`, color: G.teal },
        { text: `Remaining: ${inrFull(bars.remaining[i])}`, color: G.rest },
      ],
    })}
  />
);

const Fee = ({ data }: { data: Data }) => {
  const f = data.fee;
  const tf = f.transport;
  return (
    <>
      <GroupTitle title="Fee" />
      <HomeCard icon="cash-outline" title="Fee so far">
        <StatTiles
          items={[
            { label: 'Total Fee', value: money(f.stats.totalFee) },
            { label: 'Collected', value: money(f.stats.collected) },
            { label: 'Remaining', value: money(f.stats.remaining), low: f.stats.remaining > 0 },
            { label: 'Transport Fee', value: money(f.stats.transportFee) },
          ]}
        />
      </HomeCard>

      <HomeCard icon="bar-chart-outline" title="Fee Collection by Class" sub="Collected vs remaining">
        <GraphKey items={FEE_KEY} />
        <ClassBars bars={f.by_class} />
      </HomeCard>

      <HomeCard icon="speedometer-outline" title="Recovery Rate by Class">
        {f.rate_by_class.length > 0 ? (
          f.rate_by_class.map((r, i) => (
            <BarRow key={`${r.name}-${i}`} label={r.name} pct={r.pct} low={r.pct < 50} isLast={i === f.rate_by_class.length - 1} />
          ))
        ) : (
          <Note>No fee data available.</Note>
        )}
      </HomeCard>

      {/* Transport: billed off the route's monthly fee, so a pair of its own */}
      <HomeCard icon="bus-outline" title="Transport Fee" sub={`${tf.rate}% recovered · ${tf.riders} riders`}>
        <RingChart
          center={`${tf.rate}%`}
          caption="recovered"
          parts={[
            { label: 'Collected', count: tf.collected, text: money(tf.collected), color: G.teal },
            { label: 'Remaining', count: tf.remaining, text: money(tf.remaining), color: RING.rest },
          ]}
        />
        <Figures items={[{ label: 'Expected', value: money(tf.expected) }]} />
      </HomeCard>

      <HomeCard icon="bar-chart-outline" title="Transport Fee by Class" sub="Collected vs remaining">
        <GraphKey items={FEE_KEY} />
        {f.transport_class.labels.length > 0 ? (
          <ClassBars bars={f.transport_class} />
        ) : (
          <Note>No transport riders assigned yet.</Note>
        )}
      </HomeCard>

      <HomeCard icon="git-branch-outline" title="Transport Fee by Route" sub="Collected vs remaining · fare × each student's months">
        <GraphKey items={FEE_KEY} />
        {f.transport_route.labels.length > 0 ? (
          <HBarChart
            labels={f.transport_route.labels}
            sets={[
              { label: 'Collected', data: f.transport_route.collected, color: G.teal },
              { label: 'Remaining', data: f.transport_route.remaining, color: G.rest },
            ]}
            format={inrAxis}
            tip={i => ({
              title: f.transport_route.labels[i],
              lines: [
                { text: `Collected: ${inrFull(f.transport_route.collected[i])}`, color: G.teal },
                { text: `Remaining: ${inrFull(f.transport_route.remaining[i])}`, color: G.rest },
              ],
            })}
          />
        ) : (
          <Note>No transport routes yet.</Note>
        )}
      </HomeCard>
    </>
  );
};

// ── WhatsApp ─────────────────────────────────────────────────────────────────
// The school's messages, to read: the last 30 days or a month — each kind day
// by day, what the charged ones came to, delivery and the messages themselves.
const WhatsApp = ({ data, onFilter }: { data: Data; onFilter: (f: Filters) => void }) => {
  const wa = data.whatsapp;
  if (!wa) return null;
  const list = wa.messages;
  const filtered = wa.feature !== '' || wa.status !== '';

  return (
    <>
      <GroupTitle title="WhatsApp" />

      <HomeCard icon="logo-whatsapp" title="Messages sent">
        <Text style={s.waLine}>
          {wa.switches.map((sw, i) => (
            <Text key={sw.key}>
              {sw.label}: <Text style={[s.waOn, { color: sw.on ? SITE.teal700 : SITE.hint }]}>{sw.on ? 'On' : 'Off'}</Text>
              {i < wa.switches.length - 1 ? <Text style={s.waDot}> · </Text> : null}
            </Text>
          ))}
        </Text>
        <Text style={s.waRate}>{wa.rate} a message · not charged when it is not delivered</Text>
        <View style={s.filtersInCard}>
          <Filter
            title="Period"
            value={wa.period}
            options={wa.periods.map(p => ({ label: p.label, value: p.value }))}
            onChange={v => onFilter({ wa_period: String(v), wa_shown: 25 })}
          />
        </View>
        <StatTiles items={wa.tiles} />
      </HomeCard>

      <HomeCard icon="chatbubble-ellipses-outline" title="Messages a Day" sub={`${wa.label} · ${wa.daily.avg} a day on average`}>
        <GraphKey items={wa.daily.kinds.map(k => ({ label: k.label, color: WA_COLORS[k.key] ?? CLASS }))} />
        <BarChart
          labels={wa.daily.labels}
          stacked
          integer
          maxBar={22}
          sets={wa.daily.kinds.map(k => ({ label: k.label, data: k.data, color: WA_COLORS[k.key] ?? CLASS }))}
          tip={i => ({
            title: wa.daily.labels[i],
            lines: wa.daily.kinds
              .filter(k => (k.data[i] ?? 0) > 0)
              .map(k => ({ text: `${k.label}: ${k.data[i]}`, color: WA_COLORS[k.key] ?? CLASS })),
            footer: `Total: ${wa.daily.kinds.reduce((sum, k) => sum + (k.data[i] ?? 0), 0)}`,
          })}
        />
      </HomeCard>

      <HomeCard icon="checkmark-done-outline" title="Delivery">
        {wa.delivery.map(d => (
          <BarRow
            key={d.key}
            label={d.label}
            pct={d.share}
            value={`${num(d.count)} (${d.share}%)`}
            low={d.key === 'failed' && d.count > 0}
          />
        ))}
        <View style={s.busiest}>
          <Caption text="Busiest day" right={wa.busiest ? `${wa.busiest.label} · ${num(wa.busiest.count)}` : '—'} />
        </View>
      </HomeCard>

      <HomeCard icon="list-outline" title={`Messages · ${wa.label}`} sub={num(list.count)}>
        <View style={s.filtersInCard}>
          <Filter
            title="Kind"
            value={wa.feature}
            options={[{ label: 'All kinds', value: '' }, ...wa.daily.kinds.map(k => ({ label: k.label, value: k.key }))]}
            onChange={v => onFilter({ wa_feature: String(v), wa_shown: 25 })}
          />
          <Filter
            title="Status"
            value={wa.status}
            options={[
              { label: 'All statuses', value: '' },
              ...Object.entries(WA_STATUS).map(([key, st]) => ({ label: st.label, value: key })),
            ]}
            onChange={v => onFilter({ wa_status: String(v), wa_shown: 25 })}
          />
        </View>
        {list.count === 0 ? (
          <Note>
            No messages in {wa.period === '' ? 'the last 30 days' : wa.label}
            {filtered ? ' for this filter' : ''}.
          </Note>
        ) : (
          <>
            {list.rows.map((m, i) => {
              const st = WA_STATUS[m.status] ?? { label: m.status, tone: 'grey' as Tone };
              return (
                <View key={m.id} style={[s.msg, i < list.rows.length - 1 && s.rowLine]}>
                  <Text style={s.msgNo}>{i + 1}</Text>
                  <View style={s.msgBody}>
                    <View style={s.msgLine}>
                      <View style={[s.msgDot, { backgroundColor: WA_COLORS[m.feature] ?? CLASS }]} />
                      <Text style={s.msgKind} numberOfLines={1}>
                        {m.label}
                      </Text>
                      <Text style={[s.msgCharge, m.charged && s.msgCharged]}>{m.charge}</Text>
                    </View>
                    <Text style={s.msgMeta} numberOfLines={1}>
                      {[m.name || '—', m.phone].join(' · ')}
                    </Text>
                    <View style={s.msgLine}>
                      <Text style={[s.msgMeta, s.msgWhen]}>
                        {m.date} · {m.time}
                      </Text>
                      <Tag text={st.label} tone={st.tone} />
                    </View>
                    {m.status === 'failed' && !!m.error && (
                      <Text style={s.msgError} numberOfLines={2}>
                        {m.error}
                      </Text>
                    )}
                  </View>
                </View>
              );
            })}
            {list.count > list.rows.length && (
              <TouchableOpacity style={s.more} activeOpacity={0.6} onPress={() => onFilter({ wa_shown: wa.shown + 50 })}>
                <Text style={s.moreText}>Show more ({num(list.count - list.rows.length)} more)</Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </HomeCard>
    </>
  );
};

// ── Operations ───────────────────────────────────────────────────────────────
const Operations = ({
  data,
  chosen,
  onChoose,
  saving,
  saved,
  onAssign,
}: {
  data: Data;
  chosen: Record<number, number>;
  onChoose: (id: number, teacher: number) => void;
  saving: number | null;
  saved: boolean;
  onAssign: (id: number) => void;
}) => {
  const { arrangements, available_teachers: teachers } = data.operations;
  const options = teachers.map(t => ({ label: t.name || `Teacher #${t.id}`, value: t.id }));
  return (
    <>
      <GroupTitle title="Operations" />
      <HomeCard icon="swap-horizontal-outline" title="Absent Teachers Today" sub={saved ? 'Arrangement · Saved' : 'Arrangement'}>
        {arrangements.length > 0 ? (
          arrangements.map((a, i) => (
            <View key={a.id} style={[s.arr, i < arrangements.length - 1 && s.rowLine]}>
              <View style={s.arrHead}>
                <Text style={s.arrClass} numberOfLines={1}>
                  {a.class} · {a.section}
                </Text>
                <Tag text={a.status === 'assigned' ? 'Assigned' : 'Pending'} tone={a.status === 'assigned' ? 'teal' : 'red'} />
              </View>
              <Text style={s.arrMeta} numberOfLines={1}>
                <Text style={s.arrAbsent}>{a.absent_teacher}</Text> · {a.time}
              </Text>
              <View style={s.arrPick}>
                <Filter title="Select Teacher" value={chosen[a.id] ?? ''} options={options} onChange={v => onChoose(a.id, Number(v))} />
                <TouchableOpacity
                  style={[s.assign, !chosen[a.id] && s.assignOff]}
                  activeOpacity={0.8}
                  disabled={!chosen[a.id] || saving === a.id}
                  onPress={() => onAssign(a.id)}
                >
                  {saving === a.id ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Text style={s.assignText}>Assign</Text>}
                </TouchableOpacity>
              </View>
            </View>
          ))
        ) : (
          <Note>All teachers are present today — no arrangements needed.</Note>
        )}
      </HomeCard>
    </>
  );
};

const LINE = '#edf2f0';

const s = StyleSheet.create({
  scroll: homeScroll,
  low: { color: LOW_INK },
  rowLine: { borderBottomWidth: 1, borderBottomColor: LINE },

  // A Select brings its own space on top.
  filters: { flexDirection: 'row', gap: 10, marginTop: -14 },
  filtersInCard: { flexDirection: 'row', gap: 10, marginTop: -4, marginBottom: 8 },

  // Rankers
  face: { width: 38, height: 38, borderRadius: 13, backgroundColor: SITE.teal50 },
  ranker: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 11 },
  rankerNo: { width: 26, fontSize: 12.5, fontWeight: '600', color: SITE.muted },
  rankerBody: { flex: 1, minWidth: 0 },
  rankerName: { fontSize: 14.5, lineHeight: 20, fontWeight: '600', color: SITE.ink },
  rankerMeta: { marginTop: 1, fontSize: 12.5, color: SITE.muted },
  rankerScore: { alignItems: 'flex-end' },
  rankerPct: { fontFamily: FONT_HEADING, fontSize: 15, fontWeight: '700', color: SITE.teal700 },
  rankerMarks: { marginTop: 1, fontSize: 11, color: SITE.muted },

  // Enquiries
  centerNote: { fontSize: 12, textAlign: 'center', color: SITE.muted },

  // WhatsApp
  waLine: { fontSize: 13, lineHeight: 20, color: SITE.text },
  waOn: { fontWeight: '700' },
  busiest: { paddingBottom: 8 },
  waRate: { marginTop: 2, fontSize: 12.5, lineHeight: 17, color: SITE.muted },
  waDot: { color: SITE.hint },
  msg: { flexDirection: 'row', gap: 10, paddingVertical: 11 },
  msgNo: { width: 20, paddingTop: 1, fontSize: 12.5, color: SITE.muted },
  msgBody: { flex: 1, gap: 3, minWidth: 0 },
  msgLine: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  msgDot: { width: 9, height: 9, borderRadius: 5 },
  msgKind: { flex: 1, fontSize: 14.5, fontWeight: '600', color: SITE.ink },
  msgCharge: { fontSize: 13, color: SITE.muted },
  msgCharged: { fontWeight: '700', color: SITE.ink },
  msgMeta: { fontSize: 12.5, color: SITE.muted },
  msgWhen: { flex: 1 },
  msgError: { fontSize: 11.5, color: LOW_INK },
  more: { alignItems: 'center', marginTop: 8, marginBottom: 8, paddingVertical: 11, borderRadius: 999, backgroundColor: SITE.teal50 },
  moreText: { fontSize: 13, fontWeight: '600', color: SITE.teal700 },

  // Operations
  arr: { paddingVertical: 11, gap: 3 },
  arrHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  arrClass: { flex: 1, fontSize: 14.5, fontWeight: '600', color: SITE.ink },
  arrMeta: { fontSize: 12.5, color: SITE.muted },
  arrAbsent: { fontWeight: '600', color: LOW_INK },
  arrPick: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  assign: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal,
  },
  assignOff: { opacity: 0.4 },
  assignText: { fontSize: 13, fontWeight: '700', color: SITE.white },
});
