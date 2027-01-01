import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { ScrollView, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import moment from 'moment';
import AppRefreshControl from '../../components/AppRefreshControl';
import { BarSpace } from '../../components/FloatingBar';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { SITE, SitePage } from '../more/siteLook';
import { NotificationRow, NotificationTabs } from '../notification/notificationLook';
import { SubjectsError } from '../subjects/SubjectsScreen';
import { FILTERS, TYPE_ICON } from './calendarTypes';
import type { FilterType, CalEvent } from './calendarTypes';
import MonthYearPicker from './MonthYearPicker';
import { EventsHead, EventsSkeleton, MonthDays, NoEvents, PeriodHead, calendarStyles as look } from './calendarLook';
import { getCalendarEvents, mapApiEventToCalEvent } from '../../api/calendarApi';

/**
 * The student's and teacher's calendar in the website's look: the month in one
 * white card with a dot under each day that has events, then the chosen day's
 * events as Notifications' rows, under tabs for their kind.
 */

const TITLE = 'Calendar';

const TABS = FILTERS.map(f => ({ key: f, label: f }));

// ── What a month held ────────────────────────────────────────────────────────
// Kept in memory and on the phone, so that while a month loads again its dots
// are already there and the chosen day shows as many rows as it had.

/** A month's events by date, one entry (its kind) each. */
type MonthShape = Record<string, unknown[]>;

const shapeCache: Record<string, MonthShape> = {};

const rememberMonthShape = (key: string, events: CalEvent[]) => {
  const shape: MonthShape = {};
  events.forEach(e => {
    if (!shape[e.date]) shape[e.date] = [];
    shape[e.date].push(e.type);
  });
  shapeCache[key] = shape;
  AsyncStorage.setItem(`calendar_shape:${key}`, JSON.stringify(shape)).catch(() => {});
};

// The month's shape from its last load on this phone; undefined if it never loaded.
const useMonthShape = (key: string) => {
  const [, setRead] = useState(0);
  useEffect(() => {
    if (shapeCache[key]) return;
    AsyncStorage.getItem(`calendar_shape:${key}`)
      .then(raw => {
        const saved = raw ? JSON.parse(raw) : null;
        if (saved && typeof saved === 'object' && !shapeCache[key]) {
          shapeCache[key] = saved;
          setRead(n => n + 1);
        }
      })
      .catch(() => {});
  }, [key]);
  return shapeCache[key] as MonthShape | undefined;
};

const CalendarScreen = ({ navigation }: any) => {
  const today = moment().format('YYYY-MM-DD');
  const [monthKey, setMonthKey] = useState(today.slice(0, 7));
  const [selectedDate, setSelectedDate] = useState(today);
  const [activeFilter, setActiveFilter] = useState<FilterType>('All');
  const [pickerVisible, setPickerVisible] = useState(false);

  const [allEvents, setAllEvents] = useState<CalEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currentMonth = useMemo(() => moment(monthKey, 'YYYY-MM'), [monthKey]);
  const monthShape = useMonthShape(monthKey);

  // Events are fetched a month at a time. Only the latest request lands, so
  // paging quickly never shows an older month's answer; a quiet refresh that
  // fails leaves what is already on the page.
  const requestRef = useRef(0);
  const loadedMonth = useRef('');
  const fetchEvents = useCallback(async (showSkeleton = true) => {
    const request = ++requestRef.current;
    if (showSkeleton) {
      setLoading(true);
      setError(null);
    }

    const month = moment(monthKey, 'YYYY-MM');
    try {
      const apiEvents = await getCalendarEvents(
        month.format('YYYY-MM-DD'),
        month.clone().endOf('month').format('YYYY-MM-DD'),
        undefined,
        100,
      );
      const events: CalEvent[] = apiEvents.map(mapApiEventToCalEvent);
      rememberMonthShape(monthKey, events);
      if (request !== requestRef.current) return;
      loadedMonth.current = monthKey;
      setAllEvents(events);
      setError(null);
    } catch (err: any) {
      console.log('[CalendarScreen] Error fetching events:', err?.message);
      if (request !== requestRef.current) return;
      if (showSkeleton || loadedMonth.current !== monthKey) setError('Failed to load calendar events');
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  }, [monthKey]);

  // A month loads with the skeleton: on opening, and whenever the month changes.
  useEffect(() => {
    fetchEvents(true);
  }, [fetchEvents]);

  // Coming back to the screen refreshes quietly; the first focus is the mount,
  // already loading above.
  const focusedOnce = useRef(false);
  useFocusLoad(() => {
    if (!focusedOnce.current) {
      focusedOnce.current = true;
      return;
    }
    fetchEvents(false);
  });

  // Pulling to refresh shows the skeleton again.
  const { refreshing, onRefresh } = useRefresh(() => fetchEvents(true));

  const eventsByDate = useMemo(() => {
    const grouped: Record<string, CalEvent[]> = {};
    allEvents.forEach(e => {
      if (!grouped[e.date]) grouped[e.date] = [];
      grouped[e.date].push(e);
    });
    return grouped;
  }, [allEvents]);

  // Which days carry a dot: the month's own, or while it loads those it had.
  const marked = useMemo(() => {
    const map: Record<string, boolean> = {};
    const days: Record<string, unknown[]> = loading ? monthShape ?? {} : eventsByDate;
    Object.keys(days).forEach(date => {
      map[date] = days[date].length > 0;
    });
    return map;
  }, [loading, monthShape, eventsByDate]);

  const dayEvents = eventsByDate[selectedDate] ?? [];
  const filteredEvents = activeFilter === 'All' ? dayEvents : dayEvents.filter(e => e.type === activeFilter);

  // A new day starts from every kind of event again.
  const selectDate = (date: string) => {
    setSelectedDate(date);
    setActiveFilter('All');
  };

  // Moving to a month selects today when it is this month, else its first day.
  const goToMonth = (m: moment.Moment) => {
    const key = m.format('YYYY-MM');
    setMonthKey(key);
    selectDate(key === today.slice(0, 7) ? today : `${key}-01`);
  };

  return (
    <SitePage>
      <AttendanceHeader title={TITLE} onBack={() => navigation.goBack()} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={look.scroll}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={look.card}>
          <PeriodHead
            label={currentMonth.format('MMMM YYYY')}
            unit="month"
            onPick={() => setPickerVisible(true)}
            onShift={delta => goToMonth(currentMonth.clone().add(delta, 'month'))}
          />
          <MonthDays month={monthKey} selected={selectedDate} marked={marked} onSelect={selectDate} />
        </View>

        {!loading && error ? (
          <SubjectsError message={error} onRetry={() => fetchEvents(true)} />
        ) : (
          <>
            <EventsHead
              title={moment(selectedDate).format('dddd, D MMMM')}
              count={loading ? undefined : filteredEvents.length}
            />
            {loading ? (
              <EventsSkeleton rows={monthShape ? Math.min(monthShape[selectedDate]?.length ?? 0, 6) : undefined} />
            ) : dayEvents.length === 0 ? (
              // Nothing that day: say so under the date, with no kind to pick
              <NoEvents text="No event" />
            ) : (
              <>
                <NotificationTabs tabs={TABS} active={activeFilter} onChange={setActiveFilter} />
                {filteredEvents.length === 0 ? (
                  <View style={look.noneOfKind}>
                    <NoEvents text={`No ${activeFilter.toLowerCase()} on this date`} />
                  </View>
                ) : (
                  filteredEvents.map((event, i) => (
                    <NotificationRow
                      key={event.id}
                      icon={TYPE_ICON[event.type] ?? 'calendar'}
                      tinted
                      title={event.title}
                      body={event.description}
                      kind={event.type}
                      time={event.time}
                      unread={false}
                      opens
                      first={i === 0}
                      onPress={() => navigation.navigate('ViewEvent', { event })}
                    />
                  ))
                )}
              </>
            )}
          </>
        )}
        <BarSpace />
      </ScrollView>

      <MonthYearPicker
        visible={pickerVisible}
        current={currentMonth}
        accent={SITE.teal}
        onClose={() => setPickerVisible(false)}
        onSelect={goToMonth}
      />
    </SitePage>
  );
};

export default CalendarScreen;
