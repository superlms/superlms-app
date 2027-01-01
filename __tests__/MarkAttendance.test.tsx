/**
 * @format
 */
import React from 'react';
import { Text, TouchableOpacity } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import {
  NavigationContainer,
  StackRouter,
  TabRouter,
  createNavigationContainerRef,
  createNavigatorFactory,
  useNavigationBuilder,
} from '@react-navigation/native';

jest.mock('../src/components/VectorIcon', () => 'VectorIcon');
jest.mock('@react-native-async-storage/async-storage', () => ({ __esModule: true, default: {} }));
jest.mock('../src/components/FloatingBar', () => ({ BarSpace: () => null }));
jest.mock('../src/components/AppRefreshControl', () => () => null);
jest.mock('../src/components/Skeleton', () => ({ Skeleton: () => null }));
jest.mock('../src/components/SavingButton', () => ({ __esModule: true, default: 'SavingButton', saveStateOf: () => 'idle' }));
jest.mock('../src/components/AppDialog', () => ({ AppDialog: 'AppDialog', AppAlert: { alert: jest.fn() } }));
jest.mock('../src/screens/more/docUi', () => ({ DocNoData: 'DocNoData' }));
jest.mock('../src/screens/more/siteLook', () => ({ SITE: {}, SitePage: ({ children }: any) => children }));
jest.mock('../src/screens/attendance/attendanceLook', () => ({ AttendanceHeader: 'AttendanceHeader' }));
jest.mock('../src/screens/markAttendance/AttendanceDateSheet', () => 'DateSheet');
jest.mock('../src/screens/markAttendance/markAttendanceData', () => ({
  ...jest.requireActual('../src/screens/markAttendance/markAttendanceData'),
  isSundayIso: () => false, // whatever day the test runs on
}));
jest.mock('../src/api/attendanceApi', () => ({
  getStudentsForAttendance: jest.fn(),
  submitAttendance: jest.fn(),
  attendanceErrorMessage: () => 'No internet connection.',
}));

import MarkAttendanceScreen from '../src/screens/markAttendance/markAttendanceScreen';
import MarkAttendanceReviewScreen from '../src/screens/markAttendance/MarkAttendanceReviewScreen';
import { toIso } from '../src/screens/markAttendance/markAttendanceData';
import * as api from '../src/api/attendanceApi';

jest.setTimeout(30000);
const m = api as jest.Mocked<typeof api>;

// The app's own nesting (DrawerRoot > MainTabs > Dashboard / MarkAttendance), without the native views.
const navigator = (router: any) =>
  createNavigatorFactory(({ children, screenOptions }: any) => {
    const { state, descriptors, NavigationContent } = useNavigationBuilder(router, { children, screenOptions } as any);
    return <NavigationContent>{state.routes.map((r: any) => <React.Fragment key={r.key}>{descriptors[r.key].render()}</React.Fragment>)}</NavigationContent>;
  })() as any;
const Stack = navigator(StackRouter);
const Drawer = navigator(TabRouter);
const Tabs = navigator(TabRouter);
const Blank = () => null;
const TabsScreen = () => (
  <Tabs.Navigator>
    <Tabs.Screen name="Dashboard" component={Blank} />
    <Tabs.Screen name="MarkAttendance" component={MarkAttendanceScreen} />
  </Tabs.Navigator>
);
const DrawerScreen = () => (
  <Drawer.Navigator>
    <Drawer.Screen name="MainTabs" component={TabsScreen} initialParams={{ userRole: 'teacher' }} />
  </Drawer.Navigator>
);

const student = (id: number, status: string) => ({
  student_id: id, user_id: id, roll_no: `R${id}`, admission_no: `A${id}`, full_name: `Student ${id}`,
  father_name: `Father ${id}`, photo: null, standard_id: 5, section_id: 1, standard_name: '5', section_name: 'A',
  attendance: { status, db_status: null, remarks: null },
});
const day = (...statuses: string[]) => ({
  classes: [{
    assignment_id: 1, class_info: { standard_id: 5, class_display: '5 - A' },
    total_students: statuses.length, students: statuses.map((st, i) => student(i + 1, st)),
  }],
}) as any;

const open = async () => {
  const ref = createNavigationContainerRef<any>();
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <NavigationContainer ref={ref}>
        <Stack.Navigator>
          <Stack.Screen name="DrawerRoot" component={DrawerScreen} initialParams={{ userRole: 'teacher' }} />
          <Stack.Screen name="MarkAttendanceReview" component={MarkAttendanceReviewScreen} />
        </Stack.Navigator>
      </NavigationContainer>,
    );
  });
  await act(async () => ref.navigate('DrawerRoot', { screen: 'MainTabs', params: { screen: 'MarkAttendance' } }));
  const texts = () => tree.root.findAllByType(Text).map(t => [t.props.children].flat().join(''));
  const press = (label: string) =>
    act(async () => {
      tree.root
        .findAllByType(TouchableOpacity)
        .find(b => b.props.accessibilityLabel === label || b.findAllByType(Text).some(t => t.props.children === label))!
        .props.onPress();
    });
  return { ref, tree, texts, press };
};

// Mark (or edit) → Continue → Submit → Done.
const submit = async ({ tree, press }: Awaited<ReturnType<typeof open>>) => {
  await press('Continue');
  await act(async () => { await new Promise(r => setTimeout(() => r(null), 50)); });
  await act(async () => tree.root.findByType('SavingButton' as any).props.onPress());
  const popup = tree.root.findByType('AppDialog' as any);
  expect(popup.props.visible).toBe(true);
  await act(async () => popup.props.actions[0].onPress());
};

beforeEach(() => {
  jest.clearAllMocks();
  m.submitAttendance.mockResolvedValue({});
});

test('rows show the admission number, not the roll or father name; a save leads to the dashboard', async () => {
  m.getStudentsForAttendance.mockResolvedValue(day('not_marked', 'not_marked'));
  const app = await open();
  expect(app.texts()).toEqual(expect.arrayContaining(['Adm. No. A1']));
  expect(app.texts().join()).not.toMatch(/Roll|R1|Father/);

  await app.press('Mark all as Present');
  m.getStudentsForAttendance.mockResolvedValue(day('present', 'present'));
  await submit(app);
  expect(m.submitAttendance.mock.calls[0][1].map(a => a.status)).toEqual([1, 1]);
  expect(app.ref.getCurrentRoute()?.name).toBe('Dashboard');
  expect(app.ref.getRootState().routes.map((r: any) => r.name)).toEqual(['DrawerRoot']);
  expect(app.ref.getRootState().routes[0].params).toMatchObject({ userRole: 'teacher' });

  // Opened again: the day as saved.
  await act(async () => app.ref.navigate('DrawerRoot', { screen: 'MainTabs', params: { screen: 'MarkAttendance' } }));
  expect(app.texts()).toContain('Attendance already marked');
});

test('a marked day shows its figures, lists one on a tap, and is edited back to the dashboard', async () => {
  m.getStudentsForAttendance.mockResolvedValue(day('present', 'absent', 'present'));
  const app = await open();
  expect(app.texts()).toContain('Attendance already marked');
  expect(app.texts()).not.toContain('Student 1 (A)');

  await app.press('Absent: 1');
  expect(app.texts()).toContain('Student 2 (A)');
  expect(app.texts()).not.toContain('Student 1 (A)');
  await app.press('Present: 2');
  expect(app.texts()).toEqual(expect.arrayContaining(['Student 1 (A)', 'Student 3 (A)']));
  expect(app.texts()).not.toContain('Student 2 (A)');
  await app.press('Present: 2');
  expect(app.texts()).not.toContain('Student 1 (A)');

  await app.press('Edit attendance');
  await app.press('Student 2 (A): Present');
  await submit(app);
  expect(m.submitAttendance.mock.calls[0][1].map(a => a.status)).toEqual([1, 1, 1]);
  expect(app.ref.getCurrentRoute()?.name).toBe('Dashboard');
});

test('back from the review without saving keeps the marks', async () => {
  m.getStudentsForAttendance.mockResolvedValue(day('not_marked', 'not_marked'));
  const app = await open();
  await app.press('Mark all as Absent');
  await app.press('Continue');
  expect(app.ref.getCurrentRoute()?.name).toBe('MarkAttendanceReview');
  await act(async () => app.ref.goBack());
  expect(app.ref.getCurrentRoute()?.name).toBe('MarkAttendance');
  expect(app.texts()).toContain('of 2 marked');
  expect(app.texts()).not.toContain('Mark 2 more students to continue');
  expect(m.getStudentsForAttendance).toHaveBeenCalledTimes(1);
});

test('a holiday is for the whole class, never mixed with present or absent', async () => {
  m.getStudentsForAttendance.mockResolvedValue(day('not_marked', 'not_marked', 'not_marked'));
  const app = await open();
  const off = (id: number, status: string) =>
    app.tree.root.findAllByType(TouchableOpacity)
      .find(b => b.props.accessibilityLabel === `Student ${id} (A): ${status}`)!.props.disabled;

  // All on holiday: nobody can be marked present or absent on their own.
  await app.press('Mark all as Holiday');
  expect([off(1, 'Present'), off(1, 'Absent'), off(1, 'Holiday')]).toEqual([true, true, false]);

  // Mark all takes the class back to attendance; then nobody can be on holiday.
  await app.press('Mark all as Present');
  expect([off(1, 'Present'), off(1, 'Absent'), off(1, 'Holiday')]).toEqual([false, false, true]);
  await app.press('Student 2 (A): Absent');
  await submit(app);
  expect(m.submitAttendance.mock.calls[0][1].map(a => a.status)).toEqual([1, 0, 1]);
});

test('the first student marked by mistake can still be changed; the rest follow them', async () => {
  m.getStudentsForAttendance.mockResolvedValue(day('not_marked', 'not_marked'));
  const app = await open();
  const off = (id: number, status: string) =>
    app.tree.root.findAllByType(TouchableOpacity)
      .find(b => b.props.accessibilityLabel === `Student ${id} (A): ${status}`)!.props.disabled;
  await app.press('Student 1 (A): Holiday');
  expect([off(1, 'Present'), off(2, 'Present'), off(2, 'Holiday')]).toEqual([false, true, false]);
  await app.press('Student 1 (A): Present');
  expect([off(1, 'Holiday'), off(2, 'Present'), off(2, 'Holiday')]).toEqual([false, false, true]);
});

test('a day saved mixed before cannot go on till it is put right', async () => {
  m.getStudentsForAttendance.mockResolvedValue(day('present', 'holiday', 'absent'));
  const app = await open();
  await app.press('Edit attendance');
  const cont = () => app.tree.root.findAllByType(TouchableOpacity)
    .find(b => b.findAllByType(Text).some(t => t.props.children === 'Continue'))!.props.disabled;
  expect(cont()).toBe(true);
  await app.press('Student 2 (A): Absent');
  expect(cont()).toBe(false);
});

test('attendance is marked and edited up to 15 days back, older days only looked at', async () => {
  m.getStudentsForAttendance.mockResolvedValue(day('present', 'absent'));
  const app = await open();
  const goTo = (back: number) => {
    const d = new Date();
    d.setDate(d.getDate() - back);
    return act(async () => app.tree.root.findByType('DateSheet' as any).props.onSelect(toIso(d)));
  };
  await goTo(15);
  expect(app.texts()).toContain('Edit attendance');

  await goTo(16);
  expect(app.texts()).toContain('Attendance already marked');
  expect(app.texts()).toContain('Attendance for this day is saved. It can be edited only up to 15 days back.');
  expect(app.texts()).not.toContain('Edit attendance');
  await app.press('Absent: 1'); // its students can still be seen
  expect(app.texts()).toContain('Student 2 (A)');

  // An old day never marked cannot be marked now; one 15 days back can.
  m.getStudentsForAttendance.mockResolvedValue(day('not_marked', 'not_marked'));
  await goTo(17);
  expect(app.tree.root.findByType('DocNoData' as any).props.title).toBe('Attendance was not marked');
  expect(app.texts()).not.toContain('Mark all');
  await goTo(15);
  expect(app.texts()).toContain('Mark all');
});
