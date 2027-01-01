import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import {
  createDrawerNavigator,
  DrawerContentScrollView,
} from '@react-navigation/drawer';
import { CommonActions } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  activateAccount,
  getActiveAccountId,
  removeAccount,
} from '../utils/accountStore';
import { revokeAccountToken } from '../api/switchAccountApi';
import TabNavigator from './TabNavigator';
import SettingsScreen from '../screens/setting/SettingsScreen';
import { onThemeChange } from '../utils/theme';
import VectorIcon from '../components/VectorIcon';
import { DrawerShadeBridge } from './drawerShade';
import { NAV, navIconColor, navRow } from './navLook';
import { AppDialog } from '../components/AppDialog';
import MoreScreen from '../screens/more/MoreScreen';
import CalendarScreen from '../screens/calendar/CalendarScreen';
import AnnouncementScreen from '../screens/announcement/AnnouncementScreen';
import PastQueriesScreen from '../screens/contactSchool/PastQueriesScreen';
import BooksScreen from '../screens/books/BooksScreen';
import InstructorScreen from '../screens/instructor/InstructorScreen';
import AttendanceScreen from '../screens/attendance/AttendanceScreen';
import FeesScreen from '../screens/fees/FeesScreen';
import ChatsListScreen from '../screens/chats/ChatsListScreen';
import TransportScreen from '../screens/transport/TransportScreen';
import TeacherSyllabusScreen from '../screens/syllabus/TeacherSyllabusScreen';
import StudentSyllabusScreen from '../screens/syllabus/StudentSyllabusScreen';
import SubjectsScreen from '../screens/subjects/SubjectsScreen';
import TeacherSubjectsScreen from '../screens/subjects/TeacherSubjectsScreen';
import StudentTimetableScreen from '../screens/timetable/StudentTimetableScreen';
import TeacherTImetableScreen from '../screens/timetable/TeacherTImetableScreen';
import ExamMainScreen from '../screens/exam/ExamMainScreen';
import { StudentAssignmentsScreen, TeacherAssignmentsScreen } from '../screens/assignments/AssignmentsScreen';
import StudentHomeworkScreen from '../screens/homework/StudentHomeworkScreen';
import TeacherHomeworkScreen from '../screens/homework/TeacherHomeworkScreen';
import TeacherContentScreen from '../screens/content/TeacherContentScreen';
import StudentContentScreen from '../screens/content/StudentContentScreen';
import markAttendanceScreen from '../screens/markAttendance/markAttendanceScreen';
import TeacherExamMainScreen from '../screens/exam/TeacherExamMainScreen';
import PerformanceScreen from '../screens/performance/PerformanceScreen';
import AnalyticsScreen from '../screens/analytics/AnalyticsScreen';
import IDCardScreen from '../screens/idCard/IDCardScreen';
import UploadCopyScreen from '../screens/teacherUpload/UploadCopyScreen';
import UploadMarksScreen from '../screens/teacherUpload/UploadMarksScreen';
import TeacherSalariesScreen from '../screens/salaries/TeacherSalariesScreen';
import StudentComplaintsScreen from '../screens/complaints/StudentComplaintsScreen';

const Drawer = createDrawerNavigator();

type DrawerRole = 'student' | 'teacher';

type MenuItem = {
  name: string;
  label: string;
  icon: string;
  iconSet?: string;
  // For a glyph that reads small at the usual 20 (the "More" dots).
  iconSize?: number;
  params?: Record<string, string>;
  nestedRoute?: string;
};

// ── Menu ─────────────────────────────────────────────────────────────────────
// One plain list in the order it has always had, with a line between every
// item.
const ITEM = {
  dashboard: { name: 'MainTabs', label: 'Dashboard', icon: 'grid-outline' },
  analytics: { name: 'Analytics', label: 'Analytics', icon: 'analytics-outline' },
  fees: { name: 'Fees', label: 'Fees', icon: 'cash-outline' },
  announcement: { name: 'Announcement', label: 'Announcements', icon: 'megaphone-outline' },
  calendar: { name: 'Calendar', label: 'Calendar', icon: 'calendar-outline' },
  transport: { name: 'Transport', label: 'Transport', icon: 'bus-outline' },
  homework: { name: 'Homework', label: 'Homework', icon: 'create-outline' },
  timetable: { name: 'Timetable', label: 'Timetable', icon: 'time-outline' },
  markAttendance: { name: 'MarkAttendance', label: 'Mark Attendance', icon: 'checkbox-outline' },
  // A teacher's class (the root stack's screen; the sidebar opens it).
  students: { name: 'TeacherStudents', label: 'Students', icon: 'people-outline' },
  salaries: { name: 'Salaries', label: 'Salaries', icon: 'wallet-outline' },
  attendance: { name: 'Attendance', label: 'Attendance', icon: 'clipboard-outline' },
  subjects: { name: 'Subjects', label: 'Subjects', icon: 'albums-outline' },
  syllabus: { name: 'Syllabus', label: 'Syllabus', icon: 'document-text-outline' },
  content: { name: 'Content', label: 'Content', icon: 'folder-outline' },
  quiz: { name: 'Quiz', label: 'Assignments', icon: 'help-circle-outline' },
  books: { name: 'Book', label: 'Books', icon: 'book-outline' },
  instructor: { name: 'Instructor', label: 'Instructors', icon: 'person-outline' },
  idCard: { name: 'IDCard', label: 'ID Card', icon: 'id-card-outline' },
  complaints: { name: 'Complaints', label: 'Complaints', icon: 'chatbox-ellipses-outline' },
  chats: { name: 'Chats', label: 'Chats', icon: 'chatbubbles-outline' },
  exams: { name: 'Exams', label: 'Exams', icon: 'school-outline' },
  performance: { name: 'Performance', label: 'Performance', icon: 'speedometer-outline' },
  uploadMarks: { name: 'UploadMarks', label: 'Upload Marks', icon: 'cloud-upload-outline' },
  uploadCopy: { name: 'UploadCopy', label: 'Upload Copy', icon: 'document-attach-outline' },
  contact: { name: 'ContactSchool', label: 'Contact School', icon: 'call-outline' },
  settings: { name: 'Settings', label: 'Settings', icon: 'settings-outline' },
  more: { name: 'More', label: 'More', icon: 'ellipsis-horizontal-outline', iconSize: 26 },
} satisfies Record<string, MenuItem>;

// The student's: Calendar after Books, and Complaints where ID Card was
// (user's ask of 2026-11-28).
const STUDENT_MENU: MenuItem[] = [
  ITEM.dashboard,
  ITEM.analytics,
  ITEM.fees,
  ITEM.announcement,
  ITEM.transport,
  ITEM.homework,
  ITEM.timetable,
  ITEM.attendance,
  ITEM.subjects,
  ITEM.syllabus,
  ITEM.content,
  ITEM.quiz,
  ITEM.books,
  ITEM.calendar,
  ITEM.instructor,
  ITEM.complaints,
  ITEM.chats,
  ITEM.exams,
  ITEM.performance,
  ITEM.contact,
  ITEM.settings,
  ITEM.more,
];

// The teacher's order (user's ask of 2026-11-28). Upload Copy lives at the
// top of More now, and a teacher has no ID Card.
const TEACHER_MENU: MenuItem[] = [
  ITEM.dashboard,
  ITEM.analytics,
  ITEM.announcement,
  ITEM.homework,
  ITEM.timetable,
  ITEM.markAttendance,
  ITEM.students,
  ITEM.attendance,
  ITEM.salaries,
  ITEM.subjects,
  ITEM.syllabus,
  ITEM.content,
  ITEM.quiz,
  ITEM.books,
  ITEM.calendar,
  ITEM.chats,
  ITEM.exams,
  ITEM.uploadMarks,
  ITEM.contact,
  ITEM.settings,
  ITEM.more,
];

const DrawerNavigator = ({ route }: any) => {
  const role: DrawerRole =
    route?.params?.userRole === 'teacher' ? 'teacher' : 'student';

  const menuItems: MenuItem[] = useMemo(
    () => (role === 'teacher' ? TEACHER_MENU : STUDENT_MENU),
    [role],
  );

  const CustomDrawer = (props: any) => {
    const { navigation, state } = props;
    const [logoutVisible, setLogoutVisible] = useState(false);
    const closeLogout = () => setLogoutVisible(false);
    const doLogout = async () => {
      setLogoutVisible(false);
      const parentNav = navigation.getParent?.();
      const rootNav = parentNav ?? navigation;

      // Only the current account logs out. If the switcher still holds other
      // signed-in accounts, promote one of them and open its dashboard
      // instead of dropping the user back to the select-user screen.
      try {
        const token = await AsyncStorage.getItem('auth_token');
        if (token) {
          try {
            await revokeAccountToken(token); // best-effort
          } catch (e) {
            console.log('[Logout] Token revoke failed:', e);
          }
        }

        const activeId = await getActiveAccountId();
        const remaining =
          activeId != null ? await removeAccount(activeId) : [];
        const next = remaining[0];

        if (next) {
          await activateAccount(next.user_id);
          console.log('[Logout] Switched to account:', next.user_id);
          rootNav.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [
                { name: 'DrawerRoot', params: { userRole: next.user_type } },
              ],
            }),
          );
          return;
        }

        await AsyncStorage.multiRemove([
          'auth_token',
          'user_data',
          'user_role',
          'switch_accounts',
          'switch_active_user_id',
        ]);
        console.log('[Logout] Storage cleared');
      } catch (e) {
        console.log('[Logout] Error:', e);
      }

      rootNav.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'Login' }],
        }),
      );
    };

    const activeRoute = state.routeNames[state.index];

    // A page of the root stack (Students) opens over the sidebar, which has to
    // be closed for it: left open, its colour stays on the status bar over that
    // page, and it is there again on the way back.
    const open = (item: MenuItem) => {
      if (!state.routeNames.includes(item.name)) navigation.closeDrawer();
      navigation.navigate(item.name, item.params);
    };

    return (
      <>
        {/* Carries the open sidebar's shade over the status and navigation bars */}
        <DrawerShadeBridge widthFraction={0.74} />
        <DrawerContentScrollView
          {...props}
          contentContainerStyle={styles.drawerScroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.menu}>
            {menuItems.map((item, i) => {
              const isActive = activeRoute === item.name;
              return (
                <View key={item.name}>
                  <TouchableOpacity
                    activeOpacity={0.6}
                    onPress={() => open(item)}
                    style={[navRow.item, isActive && navRow.itemActive]}
                  >
                    <VectorIcon
                      iconSet={item.iconSet || 'Ionicons'}
                      iconName={item.icon}
                      size={item.iconSize ?? 20}
                      // A bigger glyph still takes the usual 20, so its label lines up.
                      style={item.iconSize ? { marginHorizontal: -(item.iconSize - 20) / 2 } : undefined}
                      color={navIconColor(isActive)}
                    />
                    <Text style={[navRow.text, isActive && navRow.textActive]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                  {/* A line between every item, so each one reads as its own row */}
                  {i < menuItems.length - 1 && <View style={navRow.divider} />}
                </View>
              );
            })}
          </View>

          {/* The same inset line as between the items, so More is a row like the rest */}
          <View style={navRow.divider} />
          <View style={styles.logoutContainer}>
            <TouchableOpacity
              style={navRow.item}
              activeOpacity={0.6}
              onPress={() => {
                // The sidebar steps aside for the question.
                navigation.closeDrawer();
                setLogoutVisible(true);
              }}
            >
              <VectorIcon iconSet="Ionicons" iconName="log-out-outline" size={20} color={NAV.rose} />
              <Text style={navRow.logoutText}>Log out</Text>
            </TouchableOpacity>
          </View>
        </DrawerContentScrollView>

        <AppDialog
          visible={logoutVisible}
          title="Log out?"
          message="Are you sure you want to log out of this account on this device?"
          actions={[
            { text: 'Cancel', style: 'cancel', onPress: closeLogout },
            { text: 'Log out', style: 'destructive', onPress: doLogout },
          ]}
          onRequestClose={closeLogout}
          onBackdropPress={closeLogout}
        />
      </>
    );
  };

  return (
    <Drawer.Navigator
      drawerContent={props => <CustomDrawer {...props} />}
      screenOptions={{
        headerShown: false,
        drawerStyle: {
          backgroundColor: NAV.white,
          width: '74%',
          borderTopRightRadius: 0,
          borderBottomRightRadius: 0,
        },
        drawerType: 'front',
      }}
    >
      <Drawer.Screen
        name="MainTabs"
        component={TabNavigator}
        options={{ title: 'Home' }}
        initialParams={{ userRole: role }}
      />
      <Drawer.Screen
        name="Analytics"
        component={AnalyticsScreen}
        initialParams={{ userRole: role }}
      />
      <Drawer.Screen
        name="Fees"
        component={FeesScreen}
        initialParams={{ title: 'Fees' }}
      />
      <Drawer.Screen
        name="Announcement"
        component={AnnouncementScreen}
        initialParams={{ title: 'Announcement' }}
      />
      <Drawer.Screen
        name="Calendar"
        component={CalendarScreen}
        initialParams={{ title: 'Calendar' }}
      />
      <Drawer.Screen
        name="Transport"
        component={TransportScreen}
        initialParams={{ title: 'Transport' }}
      />
      <Drawer.Screen
        name="Homework"
        component={
          role === 'teacher' ? TeacherHomeworkScreen : StudentHomeworkScreen
        }
        initialParams={{ title: 'Homework' }}
      />
      <Drawer.Screen
        name="Timetable"
        component={
          role === 'teacher' ? TeacherTImetableScreen : StudentTimetableScreen
        }
        initialParams={{ title: 'Timetable' }}
      />
      <Drawer.Screen
        name="MarkAttendance"
        component={markAttendanceScreen}
        initialParams={{ title: 'Mark Attendance' }}
      />
      <Drawer.Screen
        name="Attendance"
        component={AttendanceScreen}
        initialParams={{ title: 'Attendance' }}
      />
      <Drawer.Screen
        name="Subjects"
        component={role === 'teacher' ? TeacherSubjectsScreen : SubjectsScreen}
        initialParams={{ title: 'Subjects' }}
      />
      <Drawer.Screen
        name="Syllabus"
        component={
          role === 'teacher' ? TeacherSyllabusScreen : StudentSyllabusScreen
        }
        initialParams={{ title: 'Syllabus' }}
      />
      <Drawer.Screen
        name="Content"
        component={
          role === 'teacher' ? TeacherContentScreen : StudentContentScreen
        }
        initialParams={{ title: 'Content' }}
      />
      <Drawer.Screen
        name="Quiz"
        component={role === 'teacher' ? TeacherAssignmentsScreen : StudentAssignmentsScreen}
        initialParams={{ title: 'Assignments' }}
      />
      <Drawer.Screen
        name="Book"
        component={BooksScreen}
        initialParams={{ title: 'Book', userRole: role }}
      />
      <Drawer.Screen
        name="Instructor"
        component={InstructorScreen}
        initialParams={{ title: 'Instructor' }}
      />
      <Drawer.Screen
        name="IDCard"
        component={IDCardScreen}
        initialParams={{ title: 'ID Card', userRole: role }}
      />
      <Drawer.Screen
        name="Chats"
        component={ChatsListScreen}
        initialParams={{ userRole: role }}
      />
      <Drawer.Screen
        name="Exams"
        component={role === 'teacher' ? TeacherExamMainScreen : ExamMainScreen}
        initialParams={{ title: 'Exams' }}
      />
      <Drawer.Screen
        name="UploadMarks"
        component={UploadMarksScreen}
        initialParams={{ title: 'Upload Marks' }}
      />
      <Drawer.Screen
        name="UploadCopy"
        component={UploadCopyScreen}
        initialParams={{ title: 'Upload Copy' }}
      />
      <Drawer.Screen name="Salaries" component={TeacherSalariesScreen} />
      <Drawer.Screen name="Complaints" component={StudentComplaintsScreen} />
      <Drawer.Screen
        name="Performance"
        component={PerformanceScreen}
        initialParams={{ title: 'Performance' }}
      />
      <Drawer.Screen name="ContactSchool" component={PastQueriesScreen} />
      <Drawer.Screen name="Settings" component={SettingsScreen} />
      <Drawer.Screen name="More" component={MoreScreen} />
    </Drawer.Navigator>
  );
};

export default DrawerNavigator;

const __mk_styles = () => StyleSheet.create({
  drawerScroll: { paddingTop: 0, paddingBottom: 16 },

  // Menu (its rows: navLook)
  menu: { paddingTop: 8 },

  // Log out
  logoutContainer: {
    paddingTop: 8,
  },
});

// Themed stylesheets — rebuilt on light/dark toggle.
let styles = __mk_styles();
onThemeChange(() => { styles = __mk_styles(); });
