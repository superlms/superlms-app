import React, { useCallback, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import Header from '../../components/Header';
import AppRefreshControl from '../../components/AppRefreshControl';
import { theme, onThemeChange } from '../../utils/theme';
import { apiErr } from '../../utils/filePickers';
import { useFocusLoad } from '../../hooks/useRefresh';
import { AccountMonth } from '../../api/adminPayrollApi';
import { TeacherSalary, getTeacherSalary } from '../../api/teacherSalaryApi';
import { StatCells } from '../admin/panelUi';
import { ErrorBox } from '../admin/adminTransportUi';
import {
  GroupHead,
  GroupsSkeleton,
  NumLine,
  Prompt,
  Quiet,
  Strip,
  TotalLine,
  dmy,
  rupees0,
} from '../admin/feeSetupUi';

/**
 * Salaries (teacher): their own salary account, read only — what the admin
 * panel's Payroll → Mark Salary shows the school for them, in the same look.
 *
 *   The account: designation, monthly salary, joining date; then each month
 *   from 1 April (or the month they joined) to this one — the attendance
 *   marked, the salary it works out to and what was paid — with the totals.
 *   A month (tap its row): the salary, the attendance, the salary for the
 *   month and every payment kept against it.
 *
 * Until the school has set them up in Payroll it says so.
 */

const days = (n: number) => String(Math.round(n * 10) / 10);
const attendanceLine = (m: AccountMonth) =>
  m.present + m.absent + m.half + m.leave > 0
    ? [`Present ${m.present}`, `Absent ${m.absent}`, `Half ${m.half}`, m.leave > 0 ? `Leave ${m.leave}` : null]
        .filter(Boolean)
        .join(' · ')
    : 'Not marked';

const TeacherSalariesScreen = () => {
  const navigation = useNavigation<any>();
  const [account, setAccount] = useState<TeacherSalary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [monthView, setMonthView] = useState('');

  const load = useCallback(async () => {
    setError(null);
    try {
      setAccount(await getTeacherSalary());
    } catch (e) {
      setError(apiErr(e, 'Could not load your salary.'));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusLoad(load);

  const open = account?.months.find(m => m.ym === monthView) ?? null;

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

  // ── One month ───────────────────────────────────────────────────────────────
  const monthScreen = (m: AccountMonth) => {
    const marked = m.present + m.absent + m.half + m.leave > 0;
    const over = m.paid - m.payable;
    return (
      <View style={s.pad}>
        <GroupHead
          first
          icon="calendar-outline"
          title={m.label}
          sub={m.running ? 'Running month — so far' : null}
        />
        <StatCells
          columns={3}
          items={[
            { label: 'Monthly salary', value: rupees0(m.base), sub: `${rupees0(m.per_day)} a day` },
            {
              label: 'Attendance',
              value: marked ? `P ${m.present} · A ${m.absent}` : 'Not marked',
              sub:
                m.paid_leave > 0
                  ? `${m.paid_leave} absent counted as a paid leave`
                  : `Paid leave not used (${account?.paid_leaves_a_month ?? 1} absent a month is paid)`,
            },
            {
              label: m.running ? 'Salary so far' : 'Salary for the month',
              value: rupees0(m.payable),
              sub:
                m.cut_days > 0
                  ? `${days(m.cut_days)} day${m.cut_days === 1 ? '' : 's'} cut · ${rupees0(m.deduction)}`
                  : 'Nothing cut',
            },
          ]}
        />
        {marked && <Quiet>{attendanceLine(m)}</Quiet>}

        <GroupHead icon="cash-outline" title={`Payments · ${m.label}`} sub={null} />
        <Strip
          items={[
            { label: 'Salary', value: rupees0(m.payable) },
            { label: 'Paid', value: rupees0(m.paid), color: '#059669' },
            over > 0
              ? { label: 'Paid extra', value: rupees0(over), color: '#D97706' }
              : { label: 'Balance', value: rupees0(-over), color: -over > 0 ? theme.colors.danger : undefined },
          ]}
        />
        {m.payments.length === 0 ? (
          <Prompt icon="cash-outline" title={`No payment in ${m.label} yet.`} sub="Payments the school makes show here." />
        ) : (
          <>
            {m.payments.map((p, i) => (
              <NumLine
                key={p.id ?? i}
                n={i + 1}
                label={p.date}
                sub={[p.from ? `From ${p.from}` : null, p.remark || null].filter(Boolean).join(' · ') || '—'}
                value={rupees0(p.amount)}
                isLast={i === m.payments.length - 1}
              />
            ))}
            <TotalLine
              label={`Total · ${m.payments.length} payment${m.payments.length === 1 ? '' : 's'}`}
              value={rupees0(m.paid)}
            />
          </>
        )}
      </View>
    );
  };

  // ── The account ─────────────────────────────────────────────────────────────
  const accountScreen = (a: TeacherSalary) => {
    const e = a.employee!;
    const facts: [string, string][] = [
      ['Designation', e.designation || '—'],
      ['Monthly salary', rupees0(e.salary)],
      ['Joining date', e.joining_date ? dmy(e.joining_date) : '—'],
    ];
    return (
      <View style={s.pad}>
        <GroupHead first icon="person-outline" title={e.name} sub={null} />
        {facts.map(([label, value], i) => (
          <NumLine key={label} label={label} value={value} muted={value === '—'} isLast={i === facts.length - 1} />
        ))}

        <GroupHead icon="wallet-outline" title="Salary by month" sub={null} />
        <Strip
          items={[
            { label: 'Salary', value: rupees0(a.payable) },
            { label: 'Paid', value: rupees0(a.paid), color: '#059669' },
            { label: 'Balance', value: rupees0(a.balance), color: a.balance > 0 ? theme.colors.danger : undefined },
          ]}
        />
        {a.months.map((m, i) => (
          <NumLine
            key={m.ym}
            label={m.label}
            tag={m.running ? 'so far' : null}
            sub={`${attendanceLine(m)} · Monthly ${rupees0(m.base)}`}
            value={rupees0(m.payable)}
            valueSub={`Paid ${rupees0(m.paid)}${m.paid > m.payable ? ` · ${rupees0(m.paid - m.payable)} extra` : ''}`}
            tone={m.paid >= m.payable && m.payable > 0 ? 'good' : undefined}
            onPress={() => setMonthView(m.ym)}
            isLast={i === a.months.length - 1}
          />
        ))}
        <TotalLine
          label={`Total · ${a.months.length} month${a.months.length === 1 ? '' : 's'}`}
          value={`${rupees0(a.payable)} · paid ${rupees0(a.paid)}`}
        />
      </View>
    );
  };

  const body = () => {
    if (error && !account) return <ErrorBox message={error} onRetry={load} />;
    if (!account) return <GroupsSkeleton groups={2} lines={5} />;
    if (!account.employee) {
      return (
        <Prompt
          icon="wallet-outline"
          title="Your salary isn't set up yet."
          sub="It shows here once the school adds you in Payroll."
        />
      );
    }
    return open ? monthScreen(open) : accountScreen(account);
  };

  return (
    <View style={s.root}>
      <Header title={open ? open.label : 'Salaries'} onBackPress={back} />
      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <AppRefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
      >
        {body()}
      </ScrollView>
    </View>
  );
};

export default TeacherSalariesScreen;

const __mk_s = () =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.colors.card },
    pad: { paddingHorizontal: 20 },
    scroll: { paddingBottom: 40 },
  });

// Themed stylesheets — rebuilt on light/dark toggle.
let s = __mk_s();
onThemeChange(() => {
  s = __mk_s();
});
