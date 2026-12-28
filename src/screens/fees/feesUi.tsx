import React from 'react';
import moment from 'moment';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { theme, onThemeChange } from '../../utils/theme';
import { FONT_HEADING } from '../../utils/appFont';
import { SITE, useSiteLook } from '../more/siteLook';
import { AMBER, AMBER_FILL, QUIET_FILL, ROSE, ROSE_FILL, ROW_LINE, whole } from './feesLook';
import type { Installment, InstallmentStatus, MonthRow, PaymentRow } from '../../api/feeApi';

/**
 * The pieces the fee screens share. Money reads as a document: the figure that
 * matters large, then plain rows. The only colour is what needs paying — an
 * overdue installment, a pending month, a penalty — and the one Pay button.
 *
 * The rows of the student's Fees (installments, months, receipts) are in the
 * sign-in screens' look, as that page is; AmountRows takes it there too and
 * keeps its own on the admin's screens.
 */

export const inr = (n: number) =>
  `₹ ${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

// "bank_transfer" → "Bank transfer"; a mode already as printed stays as it is.
const modeText = (v?: string | null) => {
  if (!v) return '';
  if (v.toLowerCase() === 'upi') return 'UPI';
  const words = v.replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

// "2026-10-15" → "15 Oct 2026"; anything else as the server wrote it.
export const dateText = (v?: string | null) => {
  if (!v) return null;
  const d = moment(v, 'YYYY-MM-DD', true);
  return d.isValid() ? d.format('D MMM YYYY') : v;
};

// ── Buttons ──────────────────────────────────────────────────────────────────
export const PayButton = ({
  label,
  onPress,
  disabled,
  busy,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
}) => (
  <TouchableOpacity
    style={[s.payBtn, (disabled || busy) && s.payBtnIdle]}
    onPress={onPress}
    disabled={disabled || busy}
    activeOpacity={0.85}
  >
    {busy ? (
      <ActivityIndicator size="small" color={theme.colors.white} />
    ) : (
      <Text style={s.payText}>{label}</Text>
    )}
  </TouchableOpacity>
);

// The pay action for the PhonePe flow: Pay, and once PhonePe has been opened, a
// way to come back and check whether it went through.
export const PayAction = ({
  phase,
  value,
  onPay,
  onCheck,
}: {
  phase: string;
  value: number;
  onPay: () => void;
  onCheck: () => void;
}) => {
  const busy = phase === 'initiating' || phase === 'checking';
  return (
    <View style={s.payAction}>
      {phase === 'awaiting' ? (
        <PayButton label="I have paid — check status" onPress={onCheck} />
      ) : (
        <PayButton
          label={busy ? 'Please wait…' : `Pay ${inr(value)}`}
          busy={busy}
          disabled={value <= 0}
          onPress={onPay}
        />
      )}
    </View>
  );
};

// ── Amount entry ─────────────────────────────────────────────────────────────
export const AmountField = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <View style={s.amountField}>
    <Text style={s.currency}>₹</Text>
    <TextInput
      style={s.amountInput}
      value={value}
      onChangeText={t => onChange(t.replace(/[^0-9.]/g, ''))}
      keyboardType="numeric"
      placeholder="0"
      placeholderTextColor={theme.colors.textMuted}
    />
  </View>
);

// ── Rows ─────────────────────────────────────────────────────────────────────
// A label and an amount; the last row of a sum is set a little heavier.
export const AmountRows = ({
  rows,
}: {
  rows: { label: string; value: string; danger?: boolean; total?: boolean }[];
}) => {
  const web = useSiteLook();
  return (
    <View>
      {rows.map((r, i) => (
        <View
          key={`${r.label}-${i}`}
          style={[s.amountRow, i < rows.length - 1 && s.rowDivider, web && i < rows.length - 1 && w.divider]}
        >
          <Text style={[s.amountLabel, web && w.amountLabel, r.total && s.amountLabelTotal, web && r.total && w.amountTotal]}>
            {r.label}
          </Text>
          <Text
            style={[
              s.amountValue,
              web && w.amountValue,
              r.total && s.amountValueTotal,
              r.danger && (web ? w.late : s.danger),
            ]}
          >
            {r.value}
          </Text>
        </View>
      ))}
    </View>
  );
};

//   RCPT-2026-0142                                     ₹ 12,000  (↓)
//   Academic · UPI · 12 Sep 2026
// The icon after the amount opens the receipt, where the school issues one.
export const ReceiptRow = ({
  p,
  showType,
  onOpen,
  isLast,
}: {
  p: PaymentRow;
  showType?: boolean;
  onOpen?: () => void;
  isLast: boolean;
}) => (
  <View style={[w.row, !isLast && w.divider]}>
    <View style={w.body}>
      <Text style={w.title} numberOfLines={1}>
        {p.receipt_number}
      </Text>
      <Text style={w.meta} numberOfLines={2}>
        {[
          showType ? (p.fee_type === 'transport' ? 'Transport' : 'Academic') : null,
          modeText(p.payment_mode),
          dateText(p.payment_date),
          p.penalty_amount > 0 ? whole(`incl. ${inr(p.penalty_amount)} penalty`) : null,
        ]
          .filter(Boolean)
          .join(' · ')}
      </Text>
    </View>
    <Text style={w.amount}>{inr(p.amount)}</Text>
    {!!onOpen && (
      <TouchableOpacity
        style={w.receipt}
        onPress={onOpen}
        hitSlop={8}
        activeOpacity={0.6}
        accessibilityRole="button"
        accessibilityLabel={`Receipt ${p.receipt_number}`}
      >
        <VectorIcon iconSet="Ionicons" iconName="download-outline" size={16} color={SITE.teal700} />
      </TouchableOpacity>
    )}
  </View>
);

/** A status in words, on its tint. */
export const StatusPill = ({ text, ink, fill }: { text: string; ink: string; fill: string }) => (
  <View style={[w.pill, { backgroundColor: fill }]}>
    <Text style={[w.pillText, { color: ink }]}>{text}</Text>
  </View>
);

const INSTALLMENT: Record<InstallmentStatus, { label: string; ink: string; fill: string }> = {
  paid: { label: 'Paid', ink: SITE.teal700, fill: SITE.teal100 },
  partial: { label: 'Partly paid', ink: AMBER, fill: AMBER_FILL },
  due: { label: 'Due', ink: SITE.ink, fill: QUIET_FILL },
  overdue: { label: 'Overdue', ink: ROSE, fill: ROSE_FILL },
};

//   2nd Installment                                     ₹ 12,000
//   Due 15 Oct 2026 · 3 days late · ₹ 60 penalty       (Overdue)  ›
export const InstallmentRow = ({
  item,
  onPay,
  isLast,
}: {
  item: Installment;
  onPay: (i: Installment) => void;
  isLast: boolean;
}) => {
  const paid = item.status === 'paid';
  const overdue = item.status === 'overdue';
  const canPay = !paid && item.payable > 0;
  const status = INSTALLMENT[item.status] ?? INSTALLMENT.due;

  const meta = [
    item.due_date ? `Due ${dateText(item.due_date)}` : null,
    !paid && item.days_overdue > 0
      ? `${item.days_overdue} ${item.days_overdue === 1 ? 'day' : 'days'} late`
      : null,
    item.penalty > 0 ? `${inr(item.penalty)} penalty` : null,
    !paid && item.paid > 0 ? `${inr(item.paid)} paid` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const body = (
    <>
      <View style={w.body}>
        <Text style={[w.title, paid && w.quiet]}>{item.label}</Text>
        {!!meta && <Text style={[w.meta, overdue && w.late]}>{whole(meta)}</Text>}
      </View>
      <View style={w.right}>
        <Text style={[w.amount, paid && w.quiet]}>{inr(paid ? item.amount : item.payable)}</Text>
        <StatusPill text={status.label} ink={status.ink} fill={status.fill} />
      </View>
      {canPay && <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={14} color={SITE.hint} />}
    </>
  );

  const style = [w.row, !isLast && w.divider];
  return canPay ? (
    <TouchableOpacity style={style} activeOpacity={0.6} onPress={() => onPay(item)}>
      {body}
    </TouchableOpacity>
  ) : (
    <View style={style}>{body}</View>
  );
};

const MONTH: Record<string, { label: string; ink: string; fill: string }> = {
  paid: { label: 'Paid', ink: SITE.teal700, fill: SITE.teal50 },
  partial: { label: 'Partly paid', ink: AMBER, fill: AMBER_FILL },
  pending: { label: 'Pending', ink: ROSE, fill: QUIET_FILL },
  no_transport: { label: 'Not billed', ink: SITE.muted, fill: QUIET_FILL },
};

/**
 * The transport year, three months to a row: each month's fee — what is left of
 * it until it is paid — on the tint of where it stands.
 */
export const MonthGrid = ({ months }: { months: MonthRow[] }) => {
  // Empty places keep a last row of one or two in line with the rest.
  const spare = (3 - (months.length % 3)) % 3;
  return (
    <View style={w.months}>
      {months.map(m => {
        const st = MONTH[m.status] ?? MONTH.no_transport;
        return (
          <View key={m.key} style={[w.month, { backgroundColor: st.fill }]}>
            <Text style={w.monthName} numberOfLines={1}>
              {m.month}
            </Text>
            <Text style={w.monthAmount} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
              {m.status === 'no_transport' ? '—' : inr(m.status === 'paid' ? m.amount : m.outstanding)}
            </Text>
            <Text style={[w.monthStatus, { color: st.ink }]} numberOfLines={1}>
              {st.label}
            </Text>
          </View>
        );
      })}
      {Array.from({ length: spare }, (_, i) => (
        <View key={`spare-${i}`} style={w.month} />
      ))}
    </View>
  );
};

export const Note = ({ children }: { children: React.ReactNode }) => (
  <Text style={s.note}>{children}</Text>
);

// ── Loading ──────────────────────────────────────────────────────────────────
export const FeeSkeleton = () => (
  <View style={s.loading}>
    <Skeleton width="35%" height={11} />
    <Skeleton width="55%" height={34} />
    <Skeleton width="65%" height={13} />
    <Skeleton width="100%" height={4} />
    <View style={s.loadingRows}>
      {[0, 1, 2, 3].map(i => (
        <Skeleton key={i} width="100%" height={14} />
      ))}
    </View>
  </View>
);

const __mk_s = () => StyleSheet.create({
  danger: { color: theme.colors.danger },

  // Pay
  payAction: { marginTop: 18 },
  payBtn: {
    height: 48,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payBtnIdle: { opacity: 0.5 },
  payText: { fontSize: 15, fontWeight: '600', color: theme.colors.white },

  // Amount entry
  amountField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingBottom: 6,
  },
  currency: { fontSize: 28, fontWeight: '600', color: theme.colors.textSecondary },
  amountInput: {
    flex: 1,
    fontSize: 36,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    paddingVertical: 0,
  },

  // Rows
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.border },

  amountRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 },
  amountLabel: { flex: 1, fontSize: 14, color: theme.colors.textSecondary },
  amountLabelTotal: { color: theme.colors.textPrimary, fontWeight: '500' },
  amountValue: { fontSize: 14, fontWeight: '500', color: theme.colors.textPrimary },
  amountValueTotal: { fontWeight: '700' },

  note: { fontSize: 13, color: theme.colors.textMuted, paddingVertical: 12 },

  // Loading
  loading: { paddingHorizontal: 20, paddingTop: 24, gap: 10 },
  loadingRows: { marginTop: 24, gap: 16 },
});

// Themed stylesheets — rebuilt on light/dark toggle.
let s = __mk_s();
onThemeChange(() => { s = __mk_s(); });

// The student's Fees, in the website's colours.
const w = StyleSheet.create({
  divider: { borderBottomWidth: 1, borderBottomColor: ROW_LINE },
  late: { color: ROSE },
  quiet: { color: SITE.muted },

  amountLabel: { color: SITE.muted },
  amountTotal: { color: SITE.ink, fontWeight: '600' },
  amountValue: { color: SITE.ink },

  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  body: { flex: 1, gap: 3 },
  title: { fontSize: 14, fontWeight: '600', color: SITE.ink },
  meta: { fontSize: 12, lineHeight: 16, color: SITE.muted },
  right: { alignItems: 'flex-end', gap: 5 },
  amount: { fontSize: 14, fontWeight: '700', color: SITE.ink },
  receipt: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  pill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  pillText: { fontSize: 11, fontWeight: '600' },

  months: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  month: { flexGrow: 1, flexBasis: '30%', gap: 1, paddingHorizontal: 10, paddingVertical: 9, borderRadius: 14 },
  monthName: { fontSize: 12, color: SITE.muted },
  monthAmount: { fontFamily: FONT_HEADING, fontSize: 15, lineHeight: 21, fontWeight: '800', letterSpacing: -0.3, color: SITE.ink },
  monthStatus: { fontSize: 11, fontWeight: '600' },
});
