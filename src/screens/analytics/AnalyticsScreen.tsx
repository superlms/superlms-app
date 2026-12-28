import React from 'react';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { SitePage } from '../more/siteLook';
import StudentAnalytics from './StudentAnalytics';
import TeacherAnalytics from './TeacherAnalytics';

const TITLE = 'Analytics';

/**
 * Analytics for a student or a teacher: a row of tabs, one for each part of the
 * app, over cards of graphs and figures, in the dashboards' look.
 */
const AnalyticsScreen = ({ navigation, route }: any) => {
  const role = route?.params?.userRole === 'teacher' ? 'teacher' : 'student';

  return (
    <SitePage>
      <AttendanceHeader title={TITLE} onBack={() => navigation.goBack()} />
      {role === 'teacher' ? (
        <TeacherAnalytics navigation={navigation} tab={route?.params?.tab} />
      ) : (
        <StudentAnalytics navigation={navigation} />
      )}
    </SitePage>
  );
};

export default AnalyticsScreen;
