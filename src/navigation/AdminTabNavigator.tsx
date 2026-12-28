import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { TouchableOpacity } from 'react-native';
import { floatingBar } from '../components/FloatingBar';
import { TAB_BAR_OPTIONS, TabIcon } from './navLook';
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import { AdminAttendanceStack, AdminFeesStack, AdminStudentsStack, AdminTeachersStack } from './adminStacks';
import { canAccessAdminModule } from '../screens/admin/adminModules';
import { useAdminProfile } from '../screens/admin/useAdminProfile';

const Tab = createBottomTabNavigator();

const NoRippleButton = (props: any) => <TouchableOpacity {...props} activeOpacity={1} />;

const ICONS: Record<string, [string, string]> = {
  Dashboard: ['grid', 'grid-outline'],
  Students: ['people', 'people-outline'],
  Teachers: ['person', 'person-outline'],
  Attendance: ['clipboard', 'clipboard-outline'],
  Fees: ['card', 'card-outline'],
};

// The web route that grants each tab (a sub-admin sees only theirs).
const TAB_PERMS: Record<string, string> = {
  Students: 'admin.student',
  Teachers: 'admin.teacher',
  Attendance: 'admin.attendance',
  Fees: 'admin.fee',
};

/**
 * The admin's bottom bar, drawn like the student and teacher one: Dashboard,
 * Students, Teachers, Attendance and Fees.
 */
const AdminTabNavigator = () => {
  const permissions = useAdminProfile()?.permissions;

  const allowed = (name: string) =>
    canAccessAdminModule({ perm: TAB_PERMS[name] }, permissions);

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
          const [active, idle] = ICONS[route.name] ?? ['ellipse', 'ellipse'];
          return <TabIcon name={focused ? active : idle} focused={focused} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={AdminDashboardScreen} />
      {allowed('Students') && <Tab.Screen name="Students" component={AdminStudentsStack} />}
      {allowed('Teachers') && <Tab.Screen name="Teachers" component={AdminTeachersStack} />}
      {allowed('Attendance') && <Tab.Screen name="Attendance" component={AdminAttendanceStack} />}
      {allowed('Fees') && <Tab.Screen name="Fees" component={AdminFeesStack} />}
    </Tab.Navigator>
  );
};

export default AdminTabNavigator;
