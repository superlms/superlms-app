import apiClient from './apiClient';

// A student's Complaints — /student/complaints, read only: what the school has
// recorded about them (Admin → More → Complaints), newest first.

export interface StudentComplaint {
  id: number;
  title: string;
  description: string;
  /** "28 Nov 2026" */
  date: string | null;
  file_url: string | null;
  file_name: string | null;
  is_image: boolean;
}

export const getStudentComplaints = async (): Promise<StudentComplaint[]> => {
  const { data } = await apiClient.get('/student/complaints');
  return (data?.data ?? data)?.complaints ?? [];
};
