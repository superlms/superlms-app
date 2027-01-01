import React, { useCallback, useRef, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import AppRefreshControl from '../../components/AppRefreshControl';
import { apiErr } from '../../utils/filePickers';
import { useFocusLoad, useRefresh } from '../../hooks/useRefresh';
import { AccountMonth } from '../../api/adminPayrollApi';
import { TeacherSalary, getTeacherSalary } from '../../api/teacherSalaryApi';
import { dmy, plural, rupees0 } from '../admin/feeSetupUi';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { FeeTile } from '../fees/feesLook';
import { SitePage } from '../more/siteLook';
import { FieldCard, type Field } from '../profile/teacherProfileLook';
import { SubjectsError } from '../subjects/SubjectsScreen';
import {
  DayTiles,
  SalariesSkeleton,
  SalaryCard,
  SalaryEmpty,
  SalaryHero,
  SalaryNote,
  SalaryRow,
  SalaryTotal,
} from './salariesLook';

/**
 * Salaries (teacher): their own salary account, read only — the figures the
 * admin panel's Payroll → Mark Salary shows the school for them, in the
 * website's look (salariesLook).
 *
 *   The account: what is still to be paid, the designation, monthly salary and
 *   joining date; then each month from 1 April (or the month they joined) to
 *   this one — the attendance marked, the salary it works out to and what was
 *   paid — with the totals.
 *   A month (tap its row): its salary and how much of it is paid, the
 *   attendance, how the salary is worked out and every payment kept against it.
 *
 * Until the school has set them up in Payroll it says so.
 */

const days = (n: number) => String(Math.round(n * 10) / 10);
const isMarked = (m: AccountMonth) => m.present + m.absent + m.half + m.leave > 0;
// A mark and its count stay on one line.
const attendanceLine = (m: AccountMonth) =>
  isMarked(m)
    ? [`Present ${m.present}`, `Absent ${m.absent}`, `Half ${m.half}`, m.leave > 0 ? `Leave ${m.leave}` : null]
        .filter(Boolean)
        .map(mark => mark!.replace(' ', '\u00A0'))
        .join(' · ')
    : 'Attendance not marked';

// How much of a salary is paid, never 100 while some of it is left.
const paidPct = (paid: number, payable: number) =>
  payable > 0 ? Math.max(0, Math.min(100, Math.floor((paid / payable) * 100))) : undefined;

// In whole rupees, as it is shown: paise alone are neither left nor extra.
const balanceTile = (balance: number): FeeTile => {
  const left = Math.round(balance);
  return left < 0
    ? { label: 'Paid extra', value: rupees0(-left) }
    : { label: 'Balance', value: rupees0(left), tone: left > 0 ? 'rose' : undefined };
};

// ── The account ───────────────────────────────────────────────────────────────
const Account = ({ account: a, onOpen }: { account: TeacherSalary; onOpen: (ym: string) => void }) => {
  const e = a.employee!;
  const facts: Field[] = [
    { label: 'Name', icon: 'person-outline', value: e.name },
    { label: 'Designation', icon: 'briefcase-outline', value: e.designation || '—' },
    { label: 'Monthly salary', icon: 'wallet-outline', value: rupees0(e.salary), half: true },
    { label: 'Joining date', icon: 'calendar-outline', value: e.joining_date ? dmy(e.joining_date) : '—', half: true },
  ];
  return (
    <>
      <SalaryHero
        label="Total salary"
        value={rupees0(a.payable)}
        caption={plural(a.months.length, 'month')}
        pct={paidPct(a.paid, a.payable)}
        tiles={[{ label: 'Paid', value: rupees0(a.paid), tone: 'teal' }, balanceTile(a.balance)]}
      />
      <FieldCard title="Details" fields={facts} />
      <SalaryCard title="Salary by month">
        {a.months.map((m, i) => {
          const extra = Math.round(m.paid - m.payable);
          return (
            <SalaryRow
              key={m.ym}
              first={i === 0}
              label={m.label}
              tag={m.running ? 'So far' : null}
              sub={`${attendanceLine(m)}\nMonthly ${rupees0(m.base)}`}
              value={rupees0(m.payable)}
              note={`Paid ${rupees0(m.paid)}${extra > 0 ? `\n${rupees0(extra)} extra` : ''}`}
              tone={extra > 0 ? 'amber' : extra === 0 && m.payable > 0 ? 'teal' : undefined}
              onPress={() => onOpen(m.ym)}
            />
          );
        })}
        <SalaryTotal
          label={`Total · ${plural(a.months.length, 'month')}`}
          value={rupees0(a.payable)}
          note={`Paid ${rupees0(a.paid)}`}
        />
      </SalaryCard>
    </>
  );
};

// ── One month ─────────────────────────────────────────────────────────────────
const Month = ({ month: m, paidLeaves }: { month: AccountMonth; paidLeaves: number }) => (
  <>
    <SalaryHero
      label={m.running ? 'Salary so far' : 'Salary for the month'}
      value={rupees0(m.payable)}
      caption={m.running ? 'This month is still running' : null}
      pct={paidPct(m.paid, m.payable)}
      tiles={[{ label: 'Paid', value: rupees0(m.paid), tone: 'teal' }, balanceTile(m.payable - m.paid)]}
    />

    <SalaryCard title="Attendance">
      {isMarked(m) ? (
        <DayTiles present={m.present} absent={m.absent} half={m.half} leave={m.leave} />
      ) : (
        <SalaryNote>Not marked</SalaryNote>
      )}
      <SalaryNote>
        {m.paid_leave > 0
          ? `${m.paid_leave} absent counted as a paid leave`
          : `Paid leave not used (${paidLeaves} absent a month is paid)`}
      </SalaryNote>
    </SalaryCard>

    <SalaryCard title="How it is worked out">
      <SalaryRow first label="Monthly salary" sub={`${rupees0(m.per_day)} a day`} value={rupees0(m.base)} />
      <SalaryRow
        label="Cut"
        sub={m.cut_days > 0 ? `${days(m.cut_days)} day${m.cut_days === 1 ? '' : 's'}` : 'Nothing cut'}
        value={m.cut_days > 0 ? `− ${rupees0(m.deduction)}` : rupees0(0)}
      />
      <SalaryTotal label={m.running ? 'Salary so far' : 'Salary for the month'} value={rupees0(m.payable)} />
    </SalaryCard>

    <SalaryCard title="Payments">
      {m.payments.length === 0 ? (
        <SalaryEmpty
          icon="cash-outline"
          title={`No payment in ${m.label} yet.`}
          sub="Payments the school makes show here."
        />
      ) : (
        <>
          {m.payments.map((p, i) => (
            <SalaryRow
              key={p.id ?? i}
              first={i === 0}
              label={p.date}
              sub={[p.from ? `From ${p.from}` : null, p.remark || null].filter(Boolean).join(' · ') || null}
              value={rupees0(p.amount)}
            />
          ))}
          <SalaryTotal label={`Total · ${plural(m.payments.length, 'payment')}`} value={rupees0(m.paid)} />
        </>
      )}
    </SalaryCard>
  </>
);

const TeacherSalariesScreen = () => {
  const navigation = useNavigation<any>();
  const [account, setAccount] = useState<TeacherSalary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [monthView, setMonthView] = useState('');

  const load = useCallback(async () => {
    setError(null);
    try {
      setAccount(await getTeacherSalary());
    } catch (e) {
      setError(apiErr(e, 'Could not load your salary.'));
    }
  }, []);

  const { refreshing, onRefresh } = useRefresh(load);
  useFocusLoad(load);

  const open = account?.months.find(m => m.ym === monthView) ?? null;

  // A month opens at its top; back from it, the months are where they were.
  const scrolled = useRef(0);
  const monthsAt = useRef(0);
  const openMonth = (ym: string) => {
    monthsAt.current = scrolled.current;
    setMonthView(ym);
  };

  // Back from a month returns to the months.
  const back = () => (open ? setMonthView('') : navigation.goBack());
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (!monthView) return false;
        setMonthView('');
        return true;
      });
      return () => sub.remove();
    }, [monthView]),
  );

  const body = () => {
    if (error && !account) return <SubjectsError message={error} onRetry={load} />;
    if (!account) return <SalariesSkeleton />;
    if (!account.employee) {
      return (
        <SalaryEmpty
          icon="wallet-outline"
          title="Your salary isn't set up yet."
          sub="It shows here once the school adds you in Payroll."
        />
      );
    }
    return open ? (
      <Month month={open} paidLeaves={account.paid_leaves_a_month ?? 1} />
    ) : (
      <Account account={account} onOpen={openMonth} />
    );
  };

  return (
    <SitePage>
      <AttendanceHeader title={open ? open.label : 'Salaries'} onBack={back} />
      <ScrollView
        key={open ? open.ym : 'months'}
        contentOffset={{ x: 0, y: open ? 0 : monthsAt.current }}
        onScroll={e => {
          scrolled.current = e.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={32}
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {body()}
      </ScrollView>
    </SitePage>
  );
};

export default TeacherSalariesScreen;

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 40, gap: 14 },
});
