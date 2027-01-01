import React from 'react';
import { ScrollView } from 'react-native';
import { AdmissionRow } from '../../api/adminMoreApi';
import { DocNoData } from '../more/docUi';
import { MoreFact, MoreHead, MorePage, MoreSection, moreStyles } from '../more/moreLook';
import { admissionStatus, admissionTone } from './AdminAdmissionsScreen';

const inr = (n?: number | null) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

/** One admission enquiry: the applicant, the fee and the result, each under a line. */
const AdminAdmissionDetailScreen = ({ navigation, route }: any) => {
  const a: AdmissionRow | undefined = route.params?.admission;
  const marks = a && a.obtained_marks != null && a.total_marks != null ? `${a.obtained_marks} / ${a.total_marks}` : null;

  return (
    <MorePage title="Admission" onBack={() => navigation.goBack()}>
      {!a ? (
        <DocNoData icon="person-add-outline" title="Not found" />
      ) : (
        <ScrollView contentContainerStyle={moreStyles.page} showsVerticalScrollIndicator={false}>
          <MoreHead
            letter={a.student_name || '?'}
            title={a.student_name}
            line={admissionStatus(a.status)}
            tone={admissionTone(a.status)}
          />

          <MoreSection title="Applicant">
            <MoreFact label="Class" value={a.class} />
            <MoreFact label="Stream" value={a.stream} />
            <MoreFact label="Guardian" value={a.guardian_name} />
            <MoreFact label="Mobile" value={a.mobile} />
            <MoreFact label="Email" value={a.email} />
            <MoreFact label="Address" value={a.address} />
          </MoreSection>

          <MoreSection title="Fee">
            <MoreFact label="Admission fee" value={inr(a.admission_fee)} />
            <MoreFact label="Collected" value={inr(a.collected_amount)} />
          </MoreSection>

          {!!(marks || a.remarks) && (
            <MoreSection title="Result">
              <MoreFact label="Marks" value={marks} />
              <MoreFact label="Remarks" value={a.remarks} />
            </MoreSection>
          )}
        </ScrollView>
      )}
    </MorePage>
  );
};

export default AdminAdmissionDetailScreen;
