import { getStudentContactList, getTeacherContactList } from '../../api/contactApi';
import type { Query } from './queryTypes';

/** A user's queries as Queries and View Query both load them. */

// Map API response to Query format
export const toQuery = (apiItem: any): Query => {
  let status: Query['status'] = 'Pending';
  if (apiItem.admin_text) {
    status = 'Resolved';
  } else if (apiItem.admin_reply === 1 || apiItem.admin_reply === true) {
    status = 'Resolved';
  } else if (apiItem.admin_reply === 2) {
    status = 'In Progress';
  }

  // The uploaded file, an image or a PDF. A student's is stored as its whole
  // address in `image`, and the server's image_url then has the host twice.
  const fileUrl: string | null = /^https?:\/\//i.test(apiItem.image ?? '')
    ? apiItem.image
    : apiItem.image_url ?? null;
  const isPdf = !!fileUrl && /\.pdf(\?|$)/i.test(fileUrl);

  return {
    id: apiItem.id,
    subject: apiItem.topic,
    // Students store the body in `student_query`, teachers in `teacher_query`.
    message: apiItem.student_query ?? apiItem.teacher_query ?? '',
    status,
    created_at: apiItem.created_at,
    attachmentUrl: isPdf ? null : fileUrl,
    pdfUrl: apiItem.pdf_url ?? apiItem.pdf ?? (isPdf ? fileUrl : null),
    admin_reply: apiItem.admin_text,
    replied_at: apiItem.updated_at,
  };
};

/** The signed-in student's or teacher's queries. */
export const fetchQueries = async (role: string): Promise<Query[]> => {
  const apiResponse = role === 'teacher' ? await getTeacherContactList() : await getStudentContactList();
  const dataArray = Array.isArray(apiResponse)
    ? apiResponse
    : Array.isArray(apiResponse?.data)
      ? apiResponse.data
      : [];
  return dataArray.map(toQuery);
};

export const queryErrorMessage = (err: any): string => {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.message === 'Network Error') return 'Network Error. Please check your internet connection.';
  return err?.message || 'Failed to load queries. Please check your internet connection.';
};
