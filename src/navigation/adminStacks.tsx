import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { aboveBar } from '../components/FloatingBar';

// Students
import AdminStudentsScreen from '../screens/admin/AdminStudentsScreen';
import AdminStudentSectionsScreen from '../screens/admin/AdminStudentSectionsScreen';
import AdminStudentsListScreen from '../screens/admin/AdminStudentsListScreen';
import AdminStudentDetailScreen from '../screens/admin/AdminStudentDetailScreen';
import AdminStudentFormScreen from '../screens/admin/AdminStudentFormScreen';
import FeeImageScreen from '../screens/fees/FeeImageScreen';
// Teachers
import AdminTeachersScreen from '../screens/admin/AdminTeachersScreen';
import AdminTeacherDetailScreen from '../screens/admin/AdminTeacherDetailScreen';
import AdminTeacherFormScreen from '../screens/admin/AdminTeacherFormScreen';
// Attendance
import AdminAttendanceScreen from '../screens/admin/AdminAttendanceScreen';
import AdminTeacherAttendanceScreen from '../screens/admin/AdminTeacherAttendanceScreen';
import AdminStudentAttendanceScreen from '../screens/admin/AdminStudentAttendanceScreen';
import AdminAttendanceMarkScreen from '../screens/admin/AdminAttendanceMarkScreen';
import AdminClassTeachersScreen from '../screens/admin/AdminClassTeachersScreen';
import AdminClassTeacherFormScreen from '../screens/admin/AdminClassTeacherFormScreen';
// Standard (classes / sections / subjects)
import AdminStandardScreen from '../screens/admin/AdminStandardScreen';
import AdminStandardDetailScreen from '../screens/admin/AdminStandardDetailScreen';
import AdminStandardFormScreen from '../screens/admin/AdminStandardFormScreen';
// Announcement
import AdminAnnouncementScreen from '../screens/admin/AdminAnnouncementScreen';
import AdminAnnouncementDetailScreen from '../screens/admin/AdminAnnouncementDetailScreen';
import AdminAnnouncementFormScreen from '../screens/admin/AdminAnnouncementFormScreen';
// Calendar
import AdminCalendarScreen from '../screens/admin/AdminCalendarScreen';
import AdminCalendarDetailScreen from '../screens/admin/AdminCalendarDetailScreen';
import AdminCalendarFormScreen from '../screens/admin/AdminCalendarFormScreen';
import AdminCalendarYearScreen from '../screens/admin/AdminCalendarYearScreen';
// Transportation
import AdminTransportScreen from '../screens/admin/AdminTransportScreen';
import AdminTransportRoutesScreen from '../screens/admin/AdminTransportRoutesScreen';
import AdminTransportRouteScreen from '../screens/admin/AdminTransportRouteScreen';
import AdminTransportRouteFormScreen from '../screens/admin/AdminTransportRouteFormScreen';
import AdminTransportDriversScreen from '../screens/admin/AdminTransportDriversScreen';
import AdminTransportDriverScreen from '../screens/admin/AdminTransportDriverScreen';
import AdminTransportDriverFormScreen from '../screens/admin/AdminTransportDriverFormScreen';
import AdminTransportStudentsScreen from '../screens/admin/AdminTransportStudentsScreen';
import AdminTransportStudentFeeScreen from '../screens/admin/AdminTransportStudentFeeScreen';
import AdminTransportMonthsScreen from '../screens/admin/AdminTransportMonthsScreen';
import TransportReceiptScreen from '../screens/transport/TransportReceiptScreen';
import AdminLedgerScreen from '../screens/admin/AdminLedgerScreen';
import AdminLedgerFormScreen from '../screens/admin/AdminLedgerFormScreen';
import AdminPayrollScreen from '../screens/admin/AdminPayrollScreen';
import AdminPayrollEmployeeScreen from '../screens/admin/AdminPayrollEmployeeScreen';
import AdminPayrollEmployeeFormScreen from '../screens/admin/AdminPayrollEmployeeFormScreen';
import AdminPayrollCalendarScreen from '../screens/admin/AdminPayrollCalendarScreen';
import AdminPayrollMarkScreen from '../screens/admin/AdminPayrollMarkScreen';
import AdminPayrollAddPaymentScreen from '../screens/admin/AdminPayrollAddPaymentScreen';
// Fees
import AdminFeesScreen from '../screens/admin/AdminFeesScreen';
import AdminFeeStudentsScreen from '../screens/admin/AdminFeeStudentsScreen';
import AdminFeeStudentScreen from '../screens/admin/AdminFeeStudentScreen';
import AdminFeeCollectScreen from '../screens/admin/AdminFeeCollectScreen';
import AdminFeePaymentsScreen from '../screens/admin/AdminFeePaymentsScreen';
import AdminFeeAnalyticsScreen from '../screens/admin/AdminFeeAnalyticsScreen';
import AdminFeeQrScreen from '../screens/admin/AdminFeeQrScreen';
import AdminFeeQrReviewScreen from '../screens/admin/AdminFeeQrReviewScreen';
import AdminFeeStructureScreen from '../screens/admin/AdminFeeStructureScreen';
import AdminFeeStructureFormScreen from '../screens/admin/AdminFeeStructureFormScreen';
import AdminFeeDuesScreen from '../screens/admin/AdminFeeDuesScreen';
import AdminFeeRouteFormScreen from '../screens/admin/AdminFeeRouteFormScreen';
import AdminFeePenaltiesScreen from '../screens/admin/AdminFeePenaltiesScreen';
import AdminFeeWaiverScreen from '../screens/admin/AdminFeeWaiverScreen';
import AdminFeeCycleScreen from '../screens/admin/AdminFeeCycleScreen';
import AdminFeeCycleFormScreen from '../screens/admin/AdminFeeCycleFormScreen';
import AdminFeeCycleEditScreen from '../screens/admin/AdminFeeCycleEditScreen';
import AdminFeeConcessionsScreen from '../screens/admin/AdminFeeConcessionsScreen';
import AdminFeeConcessionFormScreen from '../screens/admin/AdminFeeConcessionFormScreen';
import AdminFeePaymentQrFormScreen from '../screens/admin/AdminFeePaymentQrFormScreen';
import AdminFeeAccountUsersScreen from '../screens/admin/AdminFeeAccountUsersScreen';
import AdminFeeAccountUserScreen from '../screens/admin/AdminFeeAccountUserScreen';
import AdminFeeAccountUserFormScreen from '../screens/admin/AdminFeeAccountUserFormScreen';
// Enquiries
import AdminEnquiriesScreen from '../screens/admin/AdminEnquiriesScreen';
import AdminEnquiryDetailScreen from '../screens/admin/AdminEnquiryDetailScreen';
import AdminEnquiryReplyScreen from '../screens/admin/AdminEnquiryReplyScreen';
// Syllabus
import AdminSyllabusScreen from '../screens/admin/AdminSyllabusScreen';
import AdminSyllabusChapterFormScreen from '../screens/admin/AdminSyllabusChapterFormScreen';
import AdminSyllabusTopicFormScreen from '../screens/admin/AdminSyllabusTopicFormScreen';
// Content
import AdminContentScreen from '../screens/admin/AdminContentScreen';
import AdminContentFormScreen from '../screens/admin/AdminContentFormScreen';
// Quiz
import AdminQuizScreen from '../screens/admin/AdminQuizScreen';
import AdminQuizFormScreen from '../screens/admin/AdminQuizFormScreen';
// Book
import AdminArrangementDayScreen from '../screens/admin/AdminArrangementDayScreen';
import AdminArrangementSlotScreen from '../screens/admin/AdminArrangementSlotScreen';

import AdminHomeworkHubScreen from '../screens/admin/AdminHomeworkHubScreen';
import AdminHomeworkListScreen from '../screens/admin/AdminHomeworkListScreen';
import AdminHomeworkDetailScreen from '../screens/admin/AdminHomeworkDetailScreen';
import AdminHomeworkFormScreen from '../screens/admin/AdminHomeworkFormScreen';
import AdminHomeworkStatusScreen from '../screens/admin/AdminHomeworkStatusScreen';

import AdminBookClassesScreen from '../screens/admin/AdminBookClassesScreen';
import AdminBookSectionsScreen from '../screens/admin/AdminBookSectionsScreen';
import AdminBookSubjectsScreen from '../screens/admin/AdminBookSubjectsScreen';
import AdminBookListScreen from '../screens/admin/AdminBookListScreen';
import AdminBookViewScreen from '../screens/admin/AdminBookViewScreen';
import AdminBookEditorScreen from '../screens/admin/AdminBookEditorScreen';
// More
import AdminMoreScreen from '../screens/admin/AdminMoreScreen';
import AdminUsersScreen from '../screens/admin/AdminUsersScreen';
import AdminUserDetailScreen from '../screens/admin/AdminUserDetailScreen';
import AdminAdmissionsScreen from '../screens/admin/AdminAdmissionsScreen';
import AdminAdmissionDetailScreen from '../screens/admin/AdminAdmissionDetailScreen';
import AdminListsScreen from '../screens/admin/AdminListsScreen';
import AdminRateLmsScreen from '../screens/admin/AdminRateLmsScreen';
import AdminContactAdminScreen from '../screens/admin/AdminContactAdminScreen';
import AdminContactAdminDetailScreen from '../screens/admin/AdminContactAdminDetailScreen';
import AdminContactAdminFormScreen from '../screens/admin/AdminContactAdminFormScreen';
import AdminRulesScreen from '../screens/admin/AdminRulesScreen';
import AdminRulesFormScreen from '../screens/admin/AdminRulesFormScreen';
// Exam
import AdminExamScreen from '../screens/admin/AdminExamScreen';
import AdminExamListScreen from '../screens/admin/AdminExamListScreen';
import AdminExamDetailScreen from '../screens/admin/AdminExamDetailScreen';
import AdminExamFormScreen from '../screens/admin/AdminExamFormScreen';
import AdminExamSyllabusScreen from '../screens/admin/AdminExamSyllabusScreen';
import AdminExamSyllabusDetailScreen from '../screens/admin/AdminExamSyllabusDetailScreen';
import AdminExamSyllabusFormScreen from '../screens/admin/AdminExamSyllabusFormScreen';
import AdminExamPapersScreen from '../screens/admin/AdminExamPapersScreen';
import AdminExamPaperDetailScreen from '../screens/admin/AdminExamPaperDetailScreen';
import AdminExamPaperFormScreen from '../screens/admin/AdminExamPaperFormScreen';
// Admit Card
import AdminAdmitCardScreen from '../screens/admin/AdminAdmitCardScreen';
import AdminAdmitCardClassesScreen from '../screens/admin/AdminAdmitCardClassesScreen';
import AdminAdmitCardSectionsScreen from '../screens/admin/AdminAdmitCardSectionsScreen';
import AdminAdmitCardStudentsScreen from '../screens/admin/AdminAdmitCardStudentsScreen';
import AdminAdmitCardViewScreen from '../screens/admin/AdminAdmitCardViewScreen';
import AdminAdmitCardIssueScreen from '../screens/admin/AdminAdmitCardIssueScreen';
import AdminAdmitCardPrintScreen from '../screens/admin/AdminAdmitCardPrintScreen';
import AdminAdmitCardSheetScreen from '../screens/admin/AdminAdmitCardSheetScreen';
// Report Card
import AdminReportCardScreen from '../screens/admin/AdminReportCardScreen';
import AdminReportCardSectionsScreen from '../screens/admin/AdminReportCardSectionsScreen';
import AdminReportCardStudentsScreen from '../screens/admin/AdminReportCardStudentsScreen';
import AdminReportCardIssueScreen from '../screens/admin/AdminReportCardIssueScreen';
import AdminReportCardViewScreen from '../screens/admin/AdminReportCardViewScreen';
// ID Card
import AdminIdCardScreen from '../screens/admin/AdminIdCardScreen';
import AdminIdCardGenerateScreen from '../screens/admin/AdminIdCardGenerateScreen';
import AdminIdCardEditScreen from '../screens/admin/AdminIdCardEditScreen';
import AdminIdCardViewScreen from '../screens/admin/AdminIdCardViewScreen';
// Performance & Exam Copy
import AdminPerformanceScreen from '../screens/admin/AdminPerformanceScreen';
import AdminExamCopyScreen from '../screens/admin/AdminExamCopyScreen';
import AdminExamCopyDetailScreen from '../screens/admin/AdminExamCopyDetailScreen';
// Timetable
import AdminTimetableClassesScreen from '../screens/admin/AdminTimetableClassesScreen';
import AdminTimetableSectionsScreen from '../screens/admin/AdminTimetableSectionsScreen';
import AdminTimetableViewScreen from '../screens/admin/AdminTimetableViewScreen';
import AdminTimetableFormScreen from '../screens/admin/AdminTimetableFormScreen';
import AdminTimetablePdfScreen from '../screens/admin/AdminTimetablePdfScreen';
import AdminTimetableTeachersScreen from '../screens/admin/AdminTimetableTeachersScreen';
import AdminTimetableTeacherScreen from '../screens/admin/AdminTimetableTeacherScreen';
// TC & Certificate
import AdminTcHubScreen from '../screens/admin/AdminTcHubScreen';
import AdminTcCertificateListScreen from '../screens/admin/AdminTcCertificateListScreen';
import AdminTcCertificateDetailScreen from '../screens/admin/AdminTcCertificateDetailScreen';
import AdminCertificateFormScreen from '../screens/admin/AdminCertificateFormScreen';
import AdminTransferCertificateFormScreen from '../screens/admin/AdminTransferCertificateFormScreen';
// Seating Plan
import AdminSeatingScreen from '../screens/admin/AdminSeatingScreen';
import AdminSeatingPlansScreen from '../screens/admin/AdminSeatingPlansScreen';
import AdminSeatingSessionScreen from '../screens/admin/AdminSeatingSessionScreen';
import AdminSeatingPdfScreen from '../screens/admin/AdminSeatingPdfScreen';
import AdminSeatingGenerateScreen from '../screens/admin/AdminSeatingGenerateScreen';
import AdminSeatingRoomsScreen from '../screens/admin/AdminSeatingRoomsScreen';
import AdminSeatingRoomScreen from '../screens/admin/AdminSeatingRoomScreen';
import AdminSeatingRoomFormScreen from '../screens/admin/AdminSeatingRoomFormScreen';
import AdminSeatingDatesheetScreen from '../screens/admin/AdminSeatingDatesheetScreen';
import AdminSeatingDatesheetFormScreen from '../screens/admin/AdminSeatingDatesheetFormScreen';

// Each admin section that has list → detail → form/reply screens gets its own
// native stack. This gives correct, isolated back navigation (a "Back" inside a
// flow stays within that flow instead of wandering across the shared drawer
// history). The drawer registers each stack under the section's route name.
const Stack = createNativeStackNavigator();
const opts = { headerShown: false } as const;

// The four stacks that are tabs, under the floating bottom bar: these pages scroll
// on beneath it (each ends in a <BarSpace />), every other page ends above it.
const studentsLayout = aboveBar(['AdminStudentsHome', 'AdminStudentSections', 'AdminStudentsList', 'AdminStudentDetail']);
const teachersLayout = aboveBar(['AdminTeachersHome', 'AdminTeacherDetail']);
const attendanceLayout = aboveBar(['AdminAttendanceHome']);
const feesLayout = aboveBar(['AdminFeesHome']);

export const AdminStudentsStack = () => (
  <Stack.Navigator screenOptions={opts} screenLayout={studentsLayout}>
    <Stack.Screen name="AdminStudentsHome" component={AdminStudentsScreen} />
    <Stack.Screen name="AdminStudentSections" component={AdminStudentSectionsScreen} />
    <Stack.Screen name="AdminStudentsList" component={AdminStudentsListScreen} />
    <Stack.Screen name="AdminStudentDetail" component={AdminStudentDetailScreen} />
    <Stack.Screen name="AdminStudentForm" component={AdminStudentFormScreen} />
    {/* A student's photo, large, to pinch or double-tap to zoom */}
    <Stack.Screen name="AdminStudentPhoto" component={FeeImageScreen} />
  </Stack.Navigator>
);

export const AdminTeachersStack = () => (
  <Stack.Navigator screenOptions={opts} screenLayout={teachersLayout}>
    <Stack.Screen name="AdminTeachersHome" component={AdminTeachersScreen} />
    <Stack.Screen name="AdminTeacherDetail" component={AdminTeacherDetailScreen} />
    <Stack.Screen name="AdminTeacherForm" component={AdminTeacherFormScreen} />
    {/* A teacher's photo, large, to pinch or double-tap to zoom */}
    <Stack.Screen name="AdminTeacherPhoto" component={FeeImageScreen} />
  </Stack.Navigator>
);

export const AdminAttendanceStack = () => (
  <Stack.Navigator screenOptions={opts} screenLayout={attendanceLayout}>
    <Stack.Screen name="AdminAttendanceHome" component={AdminAttendanceScreen} />
    <Stack.Screen name="AdminTeacherAttendance" component={AdminTeacherAttendanceScreen} />
    <Stack.Screen name="AdminStudentAttendance" component={AdminStudentAttendanceScreen} />
    <Stack.Screen name="AdminAttendanceMark" component={AdminAttendanceMarkScreen} />
    <Stack.Screen name="AdminClassTeachers" component={AdminClassTeachersScreen} />
    <Stack.Screen name="AdminClassTeacherForm" component={AdminClassTeacherFormScreen} />
  </Stack.Navigator>
);

export const AdminStandardStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminStandardHome" component={AdminStandardScreen} />
    <Stack.Screen name="AdminStandardDetail" component={AdminStandardDetailScreen} />
    <Stack.Screen name="AdminStandardForm" component={AdminStandardFormScreen} />
  </Stack.Navigator>
);

export const AdminAnnouncementStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminAnnouncementHome" component={AdminAnnouncementScreen} />
    <Stack.Screen name="AdminAnnouncementDetail" component={AdminAnnouncementDetailScreen} />
    <Stack.Screen name="AdminAnnouncementForm" component={AdminAnnouncementFormScreen} />
  </Stack.Navigator>
);

export const AdminCalendarStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminCalendarHome" component={AdminCalendarScreen} />
    <Stack.Screen name="AdminCalendarDetail" component={AdminCalendarDetailScreen} />
    <Stack.Screen name="AdminCalendarForm" component={AdminCalendarFormScreen} />
    <Stack.Screen name="AdminCalendarYear" component={AdminCalendarYearScreen} />
  </Stack.Navigator>
);

export const AdminTransportStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminTransportHome" component={AdminTransportScreen} />
    <Stack.Screen name="AdminTransportRoutes" component={AdminTransportRoutesScreen} />
    <Stack.Screen name="AdminTransportRoute" component={AdminTransportRouteScreen} />
    <Stack.Screen name="AdminTransportRouteForm" component={AdminTransportRouteFormScreen} />
    <Stack.Screen name="AdminTransportDrivers" component={AdminTransportDriversScreen} />
    <Stack.Screen name="AdminTransportDriver" component={AdminTransportDriverScreen} />
    <Stack.Screen name="AdminTransportDriverForm" component={AdminTransportDriverFormScreen} />
    {/* Transport Students and Fee Summary are one page, told apart by name */}
    <Stack.Screen name="AdminTransportStudents" component={AdminTransportStudentsScreen} />
    <Stack.Screen name="AdminTransportFees" component={AdminTransportStudentsScreen} />
    <Stack.Screen name="AdminTransportStudentFee" component={AdminTransportStudentFeeScreen} />
    <Stack.Screen name="AdminTransportMonths" component={AdminTransportMonthsScreen} />
    <Stack.Screen name="AdminTransportReceipt" component={TransportReceiptScreen} />
  </Stack.Navigator>
);

export const AdminLedgerStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminLedgerHome" component={AdminLedgerScreen} />
    <Stack.Screen name="AdminLedgerForm" component={AdminLedgerFormScreen} />
    {/* The statement PDF, in the receipt viewer */}
    <Stack.Screen name="AdminLedgerStatement" component={TransportReceiptScreen} />
  </Stack.Navigator>
);

export const AdminPayrollStack = () => (
  <Stack.Navigator screenOptions={opts}>
    {/* The panel's page: Employees, Attendance, Mark Salary and Payments as its tabs */}
    <Stack.Screen name="AdminPayrollHome" component={AdminPayrollScreen} />
    <Stack.Screen name="AdminPayrollEmployee" component={AdminPayrollEmployeeScreen} />
    <Stack.Screen name="AdminPayrollEmployeeForm" component={AdminPayrollEmployeeFormScreen} />
    {/* Add → Teacher: the Teachers page's own form; the teacher is given a payroll row */}
    <Stack.Screen name="AdminPayrollTeacherForm" component={AdminTeacherFormScreen} />
    <Stack.Screen name="AdminPayrollCalendar" component={AdminPayrollCalendarScreen} />
    <Stack.Screen name="AdminPayrollMark" component={AdminPayrollMarkScreen} />
    <Stack.Screen name="AdminPayrollAddPayment" component={AdminPayrollAddPaymentScreen} />
  </Stack.Navigator>
);

export const AdminFeesStack = () => (
  <Stack.Navigator screenOptions={opts} screenLayout={feesLayout}>
    <Stack.Screen name="AdminFeesHome" component={AdminFeesScreen} />
    <Stack.Screen name="AdminFeeStudents" component={AdminFeeStudentsScreen} />
    <Stack.Screen name="AdminFeeStudent" component={AdminFeeStudentScreen} />
    <Stack.Screen name="AdminFeeCollect" component={AdminFeeCollectScreen} />
    <Stack.Screen name="AdminFeePayments" component={AdminFeePaymentsScreen} />
    <Stack.Screen name="AdminFeeAnalytics" component={AdminFeeAnalyticsScreen} />
    <Stack.Screen name="AdminFeeQr" component={AdminFeeQrScreen} />
    <Stack.Screen name="AdminFeeQrReview" component={AdminFeeQrReviewScreen} />
    {/* The panel's other sections: Fee Structure (Add Dues, a route's fee), Penalties,
        Fee Cycle (Calculator), Concession, Payment QR and Accounts user */}
    <Stack.Screen name="AdminFeeStructure" component={AdminFeeStructureScreen} />
    <Stack.Screen name="AdminFeeStructureForm" component={AdminFeeStructureFormScreen} />
    <Stack.Screen name="AdminFeeDues" component={AdminFeeDuesScreen} />
    <Stack.Screen name="AdminFeeRouteForm" component={AdminFeeRouteFormScreen} />
    <Stack.Screen name="AdminFeePenalties" component={AdminFeePenaltiesScreen} />
    <Stack.Screen name="AdminFeeWaiver" component={AdminFeeWaiverScreen} />
    <Stack.Screen name="AdminFeeCycle" component={AdminFeeCycleScreen} />
    <Stack.Screen name="AdminFeeCycleForm" component={AdminFeeCycleFormScreen} />
    <Stack.Screen name="AdminFeeCycleEdit" component={AdminFeeCycleEditScreen} />
    <Stack.Screen name="AdminFeeConcessions" component={AdminFeeConcessionsScreen} />
    <Stack.Screen name="AdminFeeConcessionForm" component={AdminFeeConcessionFormScreen} />
    <Stack.Screen name="AdminFeePaymentQrForm" component={AdminFeePaymentQrFormScreen} />
    <Stack.Screen name="AdminFeeQrImage" component={FeeImageScreen} />
    <Stack.Screen name="AdminFeeAccountUsers" component={AdminFeeAccountUsersScreen} />
    <Stack.Screen name="AdminFeeAccountUser" component={AdminFeeAccountUserScreen} />
    <Stack.Screen name="AdminFeeAccountUserForm" component={AdminFeeAccountUserFormScreen} />
  </Stack.Navigator>
);

export const AdminEnquiriesStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminEnquiriesHome" component={AdminEnquiriesScreen} />
    <Stack.Screen name="AdminEnquiryDetail" component={AdminEnquiryDetailScreen} />
    <Stack.Screen name="AdminEnquiryReply" component={AdminEnquiryReplyScreen} />
  </Stack.Navigator>
);

export const AdminSyllabusStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminSyllabusHome" component={AdminSyllabusScreen} />
    <Stack.Screen name="AdminSyllabusChapterForm" component={AdminSyllabusChapterFormScreen} />
    <Stack.Screen name="AdminSyllabusTopicForm" component={AdminSyllabusTopicFormScreen} />
  </Stack.Navigator>
);

export const AdminContentStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminContentHome" component={AdminContentScreen} />
    <Stack.Screen name="AdminContentForm" component={AdminContentFormScreen} />
  </Stack.Navigator>
);

export const AdminQuizStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminQuizHome" component={AdminQuizScreen} />
    <Stack.Screen name="AdminQuizForm" component={AdminQuizFormScreen} />
  </Stack.Navigator>
);

// Arrangement — the day's absent teachers and their periods; a period's page.
export const AdminArrangementStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminArrangementHome" component={AdminArrangementDayScreen} />
    <Stack.Screen name="AdminArrangementSlot" component={AdminArrangementSlotScreen} />
  </Stack.Navigator>
);

// Homework — the panel's two tabs as a list (Homework, Homework Status); the
// day's homework, a homework's details and its form; the completion register.
export const AdminHomeworkStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminHomeworkHome" component={AdminHomeworkHubScreen} />
    <Stack.Screen name="AdminHomeworkList" component={AdminHomeworkListScreen} />
    <Stack.Screen name="AdminHomeworkDetail" component={AdminHomeworkDetailScreen} />
    <Stack.Screen name="AdminHomeworkForm" component={AdminHomeworkFormScreen} />
    <Stack.Screen name="AdminHomeworkStatus" component={AdminHomeworkStatusScreen} />
  </Stack.Navigator>
);

export const AdminBookStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminBookHome" component={AdminBookClassesScreen} />
    <Stack.Screen name="AdminBookSections" component={AdminBookSectionsScreen} />
    <Stack.Screen name="AdminBookSubjects" component={AdminBookSubjectsScreen} />
    <Stack.Screen name="AdminBookList" component={AdminBookListScreen} />
    <Stack.Screen name="AdminBookView" component={AdminBookViewScreen} />
    <Stack.Screen name="AdminBookForm" component={AdminBookEditorScreen} />
  </Stack.Navigator>
);

export const AdminMoreStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminMoreHome" component={AdminMoreScreen} />
    <Stack.Screen name="AdminUsers" component={AdminUsersScreen} />
    <Stack.Screen name="AdminUserDetail" component={AdminUserDetailScreen} />
    <Stack.Screen name="AdminAdmissions" component={AdminAdmissionsScreen} />
    <Stack.Screen name="AdminAdmissionDetail" component={AdminAdmissionDetailScreen} />
    <Stack.Screen name="AdminLists" component={AdminListsScreen} />
    <Stack.Screen name="AdminRateLms" component={AdminRateLmsScreen} />
    {/* Contact Admin: the school's messages to the Super Admin */}
    <Stack.Screen name="AdminContactAdmin" component={AdminContactAdminScreen} />
    <Stack.Screen name="AdminContactAdminDetail" component={AdminContactAdminDetailScreen} />
    <Stack.Screen name="AdminContactAdminForm" component={AdminContactAdminFormScreen} />
    {/* Rules & Regulation: read as students do, and edited as on the panel */}
    <Stack.Screen name="AdminRules" component={AdminRulesScreen} />
    <Stack.Screen name="AdminRulesForm" component={AdminRulesFormScreen} />
  </Stack.Navigator>
);

export const AdminExamStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminExamHome" component={AdminExamScreen} />
    <Stack.Screen name="AdminExamList" component={AdminExamListScreen} />
    <Stack.Screen name="AdminExamDetail" component={AdminExamDetailScreen} />
    <Stack.Screen name="AdminExamForm" component={AdminExamFormScreen} />
    <Stack.Screen name="AdminExamSyllabus" component={AdminExamSyllabusScreen} />
    <Stack.Screen name="AdminExamSyllabusDetail" component={AdminExamSyllabusDetailScreen} />
    <Stack.Screen name="AdminExamSyllabusForm" component={AdminExamSyllabusFormScreen} />
    <Stack.Screen name="AdminExamPapers" component={AdminExamPapersScreen} />
    <Stack.Screen name="AdminExamPaperDetail" component={AdminExamPaperDetailScreen} />
    <Stack.Screen name="AdminExamPaperForm" component={AdminExamPaperFormScreen} />
  </Stack.Navigator>
);

// Admit Card: exams → classes → sections → students → a card, plus the web's
// Issue and Print panels and the print sheet.
export const AdminAdmitCardStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminAdmitCardHome" component={AdminAdmitCardScreen} />
    <Stack.Screen name="AdminAdmitCardClasses" component={AdminAdmitCardClassesScreen} />
    <Stack.Screen name="AdminAdmitCardSections" component={AdminAdmitCardSectionsScreen} />
    <Stack.Screen name="AdminAdmitCardStudents" component={AdminAdmitCardStudentsScreen} />
    <Stack.Screen name="AdminAdmitCardView" component={AdminAdmitCardViewScreen} />
    <Stack.Screen name="AdminAdmitCardIssue" component={AdminAdmitCardIssueScreen} />
    <Stack.Screen name="AdminAdmitCardPrint" component={AdminAdmitCardPrintScreen} />
    <Stack.Screen name="AdminAdmitCardSheet" component={AdminAdmitCardSheetScreen} />
  </Stack.Navigator>
);

// Report Card: classes → sections → students (the web's Issue screen) → the
// issue details, and a card as the student sees it.
export const AdminReportCardStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminReportCardHome" component={AdminReportCardScreen} />
    <Stack.Screen name="AdminReportCardSections" component={AdminReportCardSectionsScreen} />
    <Stack.Screen name="AdminReportCardStudents" component={AdminReportCardStudentsScreen} />
    <Stack.Screen name="AdminReportCardIssue" component={AdminReportCardIssueScreen} />
    <Stack.Screen name="AdminReportCardView" component={AdminReportCardViewScreen} />
  </Stack.Navigator>
);

export const AdminIdCardStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminIdCardHome" component={AdminIdCardScreen} />
    <Stack.Screen name="AdminIdCardGenerate" component={AdminIdCardGenerateScreen} />
    <Stack.Screen name="AdminIdCardEdit" component={AdminIdCardEditScreen} />
    <Stack.Screen name="AdminIdCardView" component={AdminIdCardViewScreen} />
  </Stack.Navigator>
);

export const AdminPerformanceStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminPerformanceHome" component={AdminPerformanceScreen} />
  </Stack.Navigator>
);

export const AdminExamCopyStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminExamCopyHome" component={AdminExamCopyScreen} />
    <Stack.Screen name="AdminExamCopyDetail" component={AdminExamCopyDetailScreen} />
  </Stack.Navigator>
);

export const AdminTimetableStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminTimetableHome" component={AdminTimetableClassesScreen} />
    <Stack.Screen name="AdminTimetableSections" component={AdminTimetableSectionsScreen} />
    <Stack.Screen name="AdminTimetableView" component={AdminTimetableViewScreen} />
    <Stack.Screen name="AdminTimetableForm" component={AdminTimetableFormScreen} />
    <Stack.Screen name="AdminTimetablePdf" component={AdminTimetablePdfScreen} />
    <Stack.Screen name="AdminTimetableTeachers" component={AdminTimetableTeachersScreen} />
    <Stack.Screen name="AdminTimetableTeacher" component={AdminTimetableTeacherScreen} />
  </Stack.Navigator>
);

export const AdminTcCertificateStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminTcHome" component={AdminTcHubScreen} />
    <Stack.Screen name="AdminTcList" component={AdminTcCertificateListScreen} />
    <Stack.Screen name="AdminTcDetail" component={AdminTcCertificateDetailScreen} />
    <Stack.Screen name="AdminCertForm" component={AdminCertificateFormScreen} />
    <Stack.Screen name="AdminTcForm" component={AdminTransferCertificateFormScreen} />
  </Stack.Navigator>
);

// Seating Plan: the panel's three tabs as a list (Seating Plans, Rooms,
// Datesheet), each with its own pages.
export const AdminSeatingStack = () => (
  <Stack.Navigator screenOptions={opts}>
    <Stack.Screen name="AdminSeatingHome" component={AdminSeatingScreen} />
    <Stack.Screen name="AdminSeatingPlans" component={AdminSeatingPlansScreen} />
    <Stack.Screen name="AdminSeatingSession" component={AdminSeatingSessionScreen} />
    <Stack.Screen name="AdminSeatingPdf" component={AdminSeatingPdfScreen} />
    <Stack.Screen name="AdminSeatingGenerate" component={AdminSeatingGenerateScreen} />
    <Stack.Screen name="AdminSeatingRooms" component={AdminSeatingRoomsScreen} />
    <Stack.Screen name="AdminSeatingRoom" component={AdminSeatingRoomScreen} />
    <Stack.Screen name="AdminSeatingRoomForm" component={AdminSeatingRoomFormScreen} />
    <Stack.Screen name="AdminSeatingDatesheet" component={AdminSeatingDatesheetScreen} />
    <Stack.Screen name="AdminSeatingDatesheetForm" component={AdminSeatingDatesheetFormScreen} />
  </Stack.Navigator>
);
