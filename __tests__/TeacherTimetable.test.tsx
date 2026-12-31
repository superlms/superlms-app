/**
 * @format
 */
import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';

jest.mock('../src/components/VectorIcon', () => 'VectorIcon');
jest.mock('../src/components/FloatingBar', () => ({ BarSpace: () => null }));
jest.mock('../src/components/AppDialog', () => ({ AppAlert: { alert: jest.fn() } }));
jest.mock('../src/components/AppRefreshControl', () => ({ __esModule: true, default: () => null }));
jest.mock('../src/screens/more/docUi', () => ({ DocHeader: () => null, DocNoData: () => null }));
jest.mock('../src/screens/more/siteLook', () => {
  return { SITE: {}, SitePage: ({ children }: any) => children };
});
jest.mock('../src/screens/attendance/attendanceLook', () => ({ AttendanceHeader: () => null }));
jest.mock('../src/hooks/useLastLoaded', () => {
  const remember = () => {};
  return { useLastLoaded: () => [null, remember] };
});
jest.mock('../src/hooks/useRefresh', () => {
  const { useEffect } = require('react');
  return {
    useFocusLoad: (load: any) => useEffect(() => {
        load();
      }, []), // eslint-disable-line react-hooks/exhaustive-deps
  };
});
jest.mock('../src/api/apiClient', () => ({ __esModule: true, default: { post: jest.fn(), get: jest.fn() } }));

import apiClient from '../src/api/apiClient';
import TeacherTimetableScreen from '../src/screens/timetable/TeacherTImetableScreen';
import { spell, statesAt } from '../src/screens/timetable/timetableLook';

jest.setTimeout(30000);

const period = (id: number, start: string, end: string, more = {}): any => ({
  id, subject: 'MATHEMATICS', standard: '10th', section: 'A', start_time: start, end_time: end, has_substitute: false, ...more,
});

let icons: string[] = [];
const show = async () => {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(<TeacherTimetableScreen navigation={{ goBack: jest.fn() }} />);
  });
  const words = tree.root.findAllByType(Text).map(t => [t.props.children].flat().join(''));
  icons = tree.root.findAllByType('VectorIcon' as any).map(v => v.props.iconName);
  await act(async () => tree.unmount());
  return words;
};

describe('Teacher timetable', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 11, 31, 11, 25)); // a Thursday
  });
  afterEach(() => jest.useRealTimers());

  test('a class is done, now, next or later by the clock; two at once stand alike', () => {
    const day = [
      period(1, '08:00:00', '08:45:00'),
      period(2, '11:00:00', '11:30:00'),
      period(3, '11:30:00', '12:15:00'),
      period(4, '11:30:00', '12:15:00'),
      period(5, '13:00:00', '13:45:00'),
    ];
    expect(statesAt(day, 11 * 60 + 25)).toEqual(['done', 'now', 'next', 'next', 'later']);
    expect(statesAt(day, 11 * 60 + 30)).toEqual(['done', 'done', 'now', 'now', 'next']);
    expect(statesAt(day, 14 * 60)).toEqual(['done', 'done', 'done', 'done', 'done']);
    expect([45, 60, 135].map(spell)).toEqual(['45 min', '1 hr', '2 hr 15 min']);
  });

  test("today opens with the next class and the time to it", async () => {
    (apiClient.post as jest.Mock).mockResolvedValue({
      data: { data: { timetable_by_day: [
        // The server has sent a day as an object keyed by row number.
        { day_of_week: 4, timetable: { 3: period(1, '09:00:00', '09:45:00'), 4: period(2, '11:30:00', '12:15:00', { subject: 'Science' }) } },
      ] } },
    });
    const words = await show();
    expect(words).toEqual(expect.arrayContaining(['Today, 31 December', '2 classes', 'Next: ', '1', '2']));
    // How each stands is an icon, not words.
    expect(icons).toEqual(['checkmark-circle', 'time-outline']);
    expect(words).not.toContain('Upcoming');
    expect(words.some(w => w.endsWith('Science in 5 min'))).toBe(true);
    expect(words.some(w => w.startsWith('Free'))).toBe(false);
    expect(words).toContain('Mathematics');
  });

  test('a period given in an arrangement sits among their own, on its date only', async () => {
    const given = (id: number, date: string) => period(1, '11:00:00', '11:30:00', {
      subject: 'Hindi', section: 'B', arrangement_id: id, date, in_place_of: 'Ravi Kumar',
    });
    (apiClient.post as jest.Mock).mockResolvedValue({
      data: { data: {
        timetable_by_day: [{ day_of_week: 4, timetable: [period(1, '09:00:00', '09:45:00'), period(2, '12:00:00', '12:45:00')] }],
        arrangements: [given(7, '2026-12-31'), given(8, '2027-01-07')],
      } },
    });
    const words = await show();
    expect(words).toEqual(expect.arrayContaining(['3 classes', '1', '2', '3', 'Arrangement · in place of Ravi Kumar']));
    expect(words.filter(w => w === 'Hindi')).toHaveLength(1);
    expect(words.indexOf('Hindi')).toBeGreaterThan(words.indexOf('2'));
    expect(words.indexOf('Hindi')).toBeLessThan(words.indexOf('3'));
    expect(icons).toEqual(['checkmark-circle', 'radio-button-on', 'time-outline']);
  });

  test('marked absent today: no classes today', async () => {
    (apiClient.post as jest.Mock).mockResolvedValue({
      data: { data: { absent_today: true, timetable_by_day: [{ day_of_week: 4, timetable: [period(1, '09:00:00', '09:45:00')] }] } },
    });
    const words = await show();
    expect(words).toEqual(expect.arrayContaining(['You are absent today', 'So no class is assigned to you.']));
    expect(words).not.toContain('Mathematics');
  });

  test('a day without classes, and a load that fails, say so', async () => {
    (apiClient.post as jest.Mock).mockResolvedValue({ data: { data: { timetable_by_day: [] } } });
    expect(await show()).toEqual(expect.arrayContaining(['No classes', 'You are not teaching today.']));

    (apiClient.post as jest.Mock).mockRejectedValue(new Error('Network Error'));
    expect(await show()).toEqual(expect.arrayContaining(['Could not load', 'Try again']));
  });
});
