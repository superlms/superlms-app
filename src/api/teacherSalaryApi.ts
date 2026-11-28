import apiClient from './apiClient';
import { AccountMonth } from './adminPayrollApi';

// A teacher's own salary account — /teacher/salaries, read only: the same
// months the admin panel's Payroll → Mark Salary shows for them.

export interface TeacherSalary {
  /** Null until the school has set the teacher up in Payroll. */
  employee: {
    name: string;
    designation?: string | null;
    salary: number;
    joining_date?: string | null;
  } | null;
  /** This month first. */
  months: AccountMonth[];
  payable: number;
  paid: number;
  balance: number;
  paid_leaves_a_month: number;
}

export const getTeacherSalary = async (): Promise<TeacherSalary> => {
  const { data } = await apiClient.get('/teacher/salaries');
  return data?.data ?? data;
};
