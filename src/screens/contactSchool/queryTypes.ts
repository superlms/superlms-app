// queryTypes.ts
export type Query = {
  id: string | number;
  subject: string;
  message: string;
  status: 'Pending' | 'In Progress' | 'Resolved';
  created_at: string;
  attachmentUrl?: string | null;
  pdfUrl?: string | null;
  admin_reply?: string | null;
  replied_at?: string | null;
};

// Amber while it waits and teal once answered, as on Contact Super Admin.
export const STATUS_COLOR: Record<Query['status'], string> = {
  'Pending': '#a15c07',
  'In Progress': '#0369a1',
  'Resolved': '#0f766e',
};
