import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { TouchableOpacity } from 'react-native';
import { floatingBar } from '../components/FloatingBar';
import { TAB_BAR_OPTIONS, TabIcon } from './navLook';

import StudentHomeScreen from '../screens/home/student/StudentHomeScreen';
import TeacherHomeScreen from '../screens/home/teacher/TeacherHomeScreen';
import TeacherHomeworkScreen from '../screens/homework/TeacherHomeworkScreen';
import StudentHomeworkScreen from '../screens/homework/StudentHomeworkScreen';
import markAttendanceScreen from '../screens/markAttendance/markAttendanceScreen';
import FeesScreen from '../screens/fees/FeesScreen';
import SubjectsScreen from '../screens/subjects/SubjectsScreen';
import TeacherSubjectsScreen from '../screens/subjects/TeacherSubjectsScreen';
import TeacherTImetableScreen from '../screens/timetable/TeacherTImetableScreen';
import AttendanceScreen from '../screens/attendance/AttendanceScreen';

const Tab = createBottomTabNavigator();

const NoRippleButton = (props: any) => {
  return <TouchableOpacity {...props} activeOpacity={1} />;
};

type TabRole = 'student' | 'teacher';

const TabNavigator = ({ route }: any) => {
  const role: TabRole =
    route?.params?.userRole === 'teacher' ? 'teacher' : 'student';

  const lastTabName = role === 'teacher' ? 'MarkAttendance' : 'Fees';
  const DashboardComponent =
    role === 'teacher' ? TeacherHomeScreen : StudentHomeScreen;

  return (
    <Tab.Navigator
      // Floats over the page; the pages leave it room (components/FloatingBar).
      tabBar={floatingBar}
      // The root SafeAreaView already pads the bottom inset; without this the
      // tab bar adds it again and doubles the gap.
      safeAreaInsets={{ bottom: 0 }}
      screenOptions={({ route }) => ({
        headerShown: false,

        // The website's look (navLook): a white pill, the tab in use on a pale teal box.
        ...TAB_BAR_OPTIONS,

        tabBarButton: props => <NoRippleButton {...props} />,

        tabBarIcon: ({ focused }) => {
          let iconName;

          switch (route.name) {
            case 'Dashboard':
              iconName = focused ? 'grid' : 'grid-outline';
              break;
            case 'Subjects':
              iconName = focused ? 'albums' : 'albums-outline';
              break;
            case 'Timetable':
              iconName = focused ? 'time' : 'time-outline';
              break;
            case 'Attendance':
              iconName = focused ? 'clipboard' : 'clipboard-outline';
              break;
            case 'Homework':
              iconName = focused ? 'create' : 'create-outline';
              break;
            case 'Fees':
              iconName = focused ? 'card' : 'card-outline';
              break;
            case 'MarkAttendance':
              iconName = focused ? 'checkbox' : 'checkbox-outline';
              break;
            default:
              iconName = 'ellipse';
          }

          return <TabIcon name={iconName} focused={focused} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardComponent} />
      <Tab.Screen
        name="Subjects"
        component={role === 'teacher' ? TeacherSubjectsScreen : SubjectsScreen}
      />

      {/* The middle tab: a teacher's timetable, a student's attendance */}
      {role === 'teacher' ? (
        <Tab.Screen
          name="Timetable"
          component={TeacherTImetableScreen}
          initialParams={{ title: 'Timetable' }}
        />
      ) : (
        <Tab.Screen
          name="Attendance"
          component={AttendanceScreen}
          initialParams={{ title: 'Attendance' }}
        />
      )}

      <Tab.Screen
        name="Homework"
        component={
          role === 'teacher' ? TeacherHomeworkScreen : StudentHomeworkScreen
        }
      />
      <Tab.Screen
        name={lastTabName}
        component={role === 'teacher' ? markAttendanceScreen : FeesScreen}
        options={{
          tabBarLabel: role === 'teacher' ? 'Attendance' : 'Fees',
        }}
        initialParams={
          role === 'teacher' ? { title: 'Mark Attendance' } : undefined
        }
      />
    </Tab.Navigator>
  );
};

export default TabNavigator;
