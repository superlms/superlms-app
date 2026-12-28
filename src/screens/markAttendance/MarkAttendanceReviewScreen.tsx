import React, { useEffect, useState } from 'react';
import {
  InteractionManager,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { CommonActions } from '@react-navigation/native';
import { STATUS_CODE, formatLong } from './markAttendanceData';
import { attendanceErrorMessage, submitAttendance } from '../../api/attendanceApi';
import { AppDialog, AppAlert } from '../../components/AppDialog';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { SITE, SitePage } from '../more/siteLook';
import { ReviewContent, ReviewSkeleton, reviewGroups, type MarkStudent } from './markAttendanceUi';
import SavingButton, { saveStateOf } from '../../components/SavingButton';

/**
 * Before attendance is saved, in the sign-in screens' look as Mark Attendance is:
 * the class and its figures for the day, a card of students each for Present,
 * Absent and Holiday, and Submit attendance after the last of them.
 */
const MarkAttendanceReviewScreen = ({ navigation, route }: any) => {
  const date: string = route?.params?.date;
  const classLabel: string = route?.params?.classLabel ?? '';
  const students: MarkStudent[] = route?.params?.students ?? [];
  // The Mark Attendance screen this came from, told when the day is saved.
  const returnKey: string | undefined = route?.params?.returnKey;

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // The list draws once the screen has finished sliding in, so a big class
  // does not stall the transition; its skeleton stands in until then.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const task = InteractionManager.runAfterInteractions(() => setReady(true));
    return () => task.cancel();
  }, []);

  const submit = async () => {
    if (!students.length || submitting) return;
    setSubmitting(true);
    try {
      await submitAttendance(
        date,
        students.flatMap(st =>
          st.status
            ? [{ student_detail_id: st.id, status: STATUS_CODE[st.status], remarks: null }]
            : [],
        ),
      );
      setSubmitted(true);
    } catch (e: any) {
      AppAlert.alert('Submit failed', attendanceErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  // Back to Mark Attendance, told the day was saved so it opens on its review.
  const finish = () => {
    setSubmitted(false);
    if (returnKey) {
      navigation.dispatch({ ...CommonActions.setParams({ submitted: Date.now() }), source: returnKey });
    }
    navigation.goBack();
  };

  return (
    <SitePage>
      <AttendanceHeader title="Review Attendance" onBack={() => navigation.goBack()} />

      {!ready ? (
        <View style={s.list}>
          <ReviewSkeleton groups={reviewGroups(students).map(g => g.list.length)} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={s.list} showsVerticalScrollIndicator={false}>
          <ReviewContent date={date} classLabel={classLabel} students={students} />

          {/* Submit sits after the last student, reached by scrolling down. */}
          <SavingButton
            state={saveStateOf(submitting, submitted)}
            label="Submit attendance"
            busyLabel="Submitting attendance"
            doneLabel="Attendance submitted"
            onPress={submit}
            style={s.submitBtn}
            textStyle={s.submitText}
          />
        </ScrollView>
      )}

      <AppDialog
        visible={submitted}
        title="Attendance submitted successfully"
        message={`${classLabel ? `${classLabel} · ` : ''}${formatLong(date)}`}
        actions={[{ text: 'Done', onPress: finish }]}
        onRequestClose={finish}
      />
    </SitePage>
  );
};

export default MarkAttendanceReviewScreen;

const s = StyleSheet.create({
  list: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 32 },

  // Submit, after the last student
  submitBtn: { height: 50, marginTop: 20, borderRadius: 999, backgroundColor: SITE.teal },
  submitText: { fontSize: 15, fontWeight: '600', color: SITE.white },
});
