import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import moment from 'moment';
import AppRefreshControl from '../../components/AppRefreshControl';
import { BarSpace } from '../../components/FloatingBar';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { apiErr } from '../../utils/filePickers';
import { AdminEvent, CalendarStats, getAdminCalendarMonth } from '../../api/adminContentApi';
import { AttendanceHeader } from '../attendance/attendanceLook';
import {
  EventsHead,
  EventsSkeleton,
  MonthDays,
  MonthFigures,
  NoEvents,
  PeriodHead,
  calendarStyles as look,
} from '../calendar/calendarLook';
import MonthYearPicker from '../calendar/MonthYearPicker';
import { SITE, SitePage } from '../more/siteLook';
import { NotificationRow, NotificationTabs } from '../notification/notificationLook';
import { SubjectsError } from '../subjects/SubjectsScreen';
import { EVENT_TYPES, rowTiming, typeIcon, typeLabel } from './adminCalendarUi';

/**
 * The school's calendar, drawn as a student's Calendar is — the month in one
 * white card with a dot under each day that has events, the chosen day's events
 * as rows under tabs for their kind — with what the admin panel's School
 * Calendar adds: its counts (today, this week, the month in view, this year) at
 * the foot of the card, the month's upcoming and completed events under the
 * day, the year at a glance from the header, and + to add an event on the
 * chosen day. A row opens the event, to edit or delete.
 */

const TITLE = 'Calendar';

type TabKey = 'all' | string;

const TABS: { key: TabKey; label: string }[] = [
  { key: 'all', label: 'All' },
  ...EVENT_TYPES.map(t => ({ key: t.key as TabKey, label: t.label })),
];

const AdminCalendarScreen = ({ navigation, route }: any) => {
  const today = moment().format('YYYY-MM-DD');
  const [month, setMonth] = useState(moment().startOf('month'));
  const [selectedDate, setSelectedDate] = useState(today);
  const [tab, setTab] = useState<TabKey>('all');
  const [pickerVisible, setPickerVisible] = useState(false);

  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [stats, setStats] = useState<CalendarStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const monthKey = month.format('YYYY-MM');

  // A month at a time, with the panel's counts. Only the latest request lands,
  // so paging quickly never shows an older month's answer; a quiet refresh that
  // fails leaves what is already on the page.
  const requestRef = useRef(0);
  const loadedMonth = useRef('');
  const load = useCallback(
    async (showSkeleton = true) => {
      const request = ++requestRef.current;
      if (showSkeleton) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await getAdminCalendarMonth(monthKey);
        if (request !== requestRef.current) return;
        loadedMonth.current = monthKey;
        setEvents(res.events);
        setStats(res.stats ?? null);
        setError(null);
      } catch (e) {
        if (request !== requestRef.current) return;
        if (showSkeleton || loadedMonth.current !== monthKey) setError(apiErr(e, 'Could not load the calendar.'));
      } finally {
        if (request === requestRef.current) setLoading(false);
      }
    },
    [monthKey],
  );

  // A month loads with the skeleton: on opening, and whenever it changes.
  useEffect(() => {
    load(true);
  }, [load]);

  // Coming back (from an event or the form) refreshes quietly; the first
  // focus is the mount, already loading above.
  const focusedOnce = useRef(false);
  useFocusLoad(() => {
    if (!focusedOnce.current) {
      focusedOnce.current = true;
      return;
    }
    load(false);
  });

  const { refreshing, onRefresh } = useRefresh(() => load(true));

  // A day with events selects that day's tab from All again.
  const selectDate = (date: string) => {
    setSelectedDate(date);
    setTab('all');
  };

  // Moving to a month selects today when it is this month, else its first day.
  const goToMonth = useCallback(
    (m: moment.Moment) => {
      const start = m.clone().startOf('month');
      setMonth(start);
      setSelectedDate(start.isSame(moment(), 'month') ? today : start.format('YYYY-MM-DD'));
      setTab('all');
    },
    [today],
  );

  // A month picked on the year's page opens here.
  const pickedMonth: string | undefined = route?.params?.month;
  useEffect(() => {
    if (pickedMonth) {
      goToMonth(moment(pickedMonth, 'YYYY-MM'));
      navigation.setParams({ month: undefined });
    }
  }, [pickedMonth, goToMonth, navigation]);

  const eventsByDate = useMemo(() => {
    const grouped: Record<string, AdminEvent[]> = {};
    events.forEach(e => {
      if (!grouped[e.date]) grouped[e.date] = [];
      grouped[e.date].push(e);
    });
    return grouped;
  }, [events]);

  const marked = useMemo(() => {
    const map: Record<string, boolean> = {};
    Object.keys(eventsByDate).forEach(d => {
      map[d] = true;
    });
    return map;
  }, [eventsByDate]);

  const dayEvents = eventsByDate[selectedDate] ?? [];
  const shown = tab === 'all' ? dayEvents : dayEvents.filter(e => e.event_type === tab);

  // The month's events from today on, and those whose day has passed — newest first.
  const upcoming = useMemo(() => events.filter(e => e.date >= today), [events, today]);
  const completed = useMemo(
    () =>
      events
        .filter(e => e.date < today)
        .sort((a, b) => (a.date === b.date ? (b.start_time ?? '').localeCompare(a.start_time ?? '') : b.date.localeCompare(a.date))),
    [events, today],
  );

  const open = (e: AdminEvent) => navigation.navigate('AdminCalendarDetail', { item: e });
  const addOn = (date: string) => navigation.navigate('AdminCalendarForm', { date });

  const monthName = month.format('MMMM');

  // The day is on each row of the month's lists, but not under the day's own heading.
  const rows = (list: AdminEvent[], withDay: boolean) =>
    list.map((e, i) => (
      <NotificationRow
        key={e.id}
        icon={typeIcon(e.event_type)}
        tinted
        title={e.title}
        body={e.description ?? undefined}
        kind={[typeLabel(e.event_type), withDay && moment(e.date).format('ddd, D MMM')].filter(Boolean).join(' · ')}
        time={rowTiming(e)}
        attachment={!!e.attachment}
        unread={false}
        opens
        first={i === 0}
        onPress={() => open(e)}
      />
    ));

  return (
    <SitePage>
      <AttendanceHeader
        title={TITLE}
        onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('PanelHome'))}
        right={{
          icon: 'grid-outline',
          size: 17,
          label: 'The whole year',
          onPress: () => navigation.navigate('AdminCalendarYear', { year: month.year() }),
        }}
        also={{ icon: 'add', size: 22, label: 'Add an event', onPress: () => addOn(selectedDate) }}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={look.scroll}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={look.card}>
          <PeriodHead
            label={month.format('MMMM YYYY')}
            unit="month"
            onPick={() => setPickerVisible(true)}
            onShift={delta => goToMonth(month.clone().add(delta, 'month'))}
          />
          <MonthDays month={monthKey} selected={selectedDate} marked={marked} onSelect={selectDate} />
          {/* The panel's counts */}
          {(loading || !!stats) && (
            <MonthFigures
              items={[
                { label: 'Today', value: stats?.today },
                { label: 'This week', value: stats?.this_week },
                { label: 'This month', value: stats?.current_month },
                { label: 'This year', value: stats?.this_year },
              ]}
            />
          )}
        </View>

        {!loading && error ? (
          <SubjectsError message={error} onRetry={() => load(true)} />
        ) : (
          <>
            {/* The chosen day */}
            <EventsHead
              title={moment(selectedDate).format('dddd, D MMMM')}
              count={loading ? undefined : shown.length}
            />
            {loading ? (
              <EventsSkeleton />
            ) : dayEvents.length === 0 ? (
              <NoEvents text="No event" action="Add event" onAction={() => addOn(selectedDate)} />
            ) : (
              <>
                <NotificationTabs tabs={TABS} active={tab} onChange={setTab} />
                {shown.length === 0 ? (
                  <View style={look.noneOfKind}>
                    <NoEvents text={`No ${typeLabel(tab).toLowerCase()} on this date`} />
                  </View>
                ) : (
                  rows(shown, false)
                )}
              </>
            )}

            {/* The month's upcoming events, then those already done */}
            {!loading && (
              <>
                <EventsHead title={`Upcoming in ${monthName}`} count={upcoming.length} />
                {upcoming.length === 0 ? (
                  <NoEvents text="No upcoming events scheduled this month" />
                ) : (
                  rows(upcoming, true)
                )}
                {completed.length > 0 && (
                  <>
                    <EventsHead title={`Completed in ${monthName}`} count={completed.length} />
                    {rows(completed, true)}
                  </>
                )}
              </>
            )}
          </>
        )}
        <BarSpace />
      </ScrollView>

      <MonthYearPicker
        visible={pickerVisible}
        current={month}
        accent={SITE.teal}
        onClose={() => setPickerVisible(false)}
        onSelect={goToMonth}
      />
    </SitePage>
  );
};

export default AdminCalendarScreen;
