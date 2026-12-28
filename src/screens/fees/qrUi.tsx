import React from 'react';
import { Image, Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import moment from 'moment';
import ReactNativeBlobUtil from 'react-native-blob-util';
import SavingButton from '../../components/SavingButton';
import { theme, onThemeChange } from '../../utils/theme';
import { FONT_HEADING } from '../../utils/appFont';
import { SITE, useSiteLook } from '../more/siteLook';
import type { QrPaymentRequest, SchoolQr } from '../../api/feeApi';
import { StatusPill, inr } from './feesUi';
import { AMBER, AMBER_FILL, QUIET_FILL, ROSE, ROSE_FILL, ROW_LINE } from './feesLook';
import { startTransfer } from '../../utils/transfers';

/**
 * Paying on the school's own UPI QR: the buttons that start it, the row for a
 * payment sent to the school, and the two ways out of the app to pay — the
 * UPI app with the amount filled in, or the QR saved to the phone to scan from
 * the gallery (a QR can't be scanned by the phone that shows it).
 */

// ── Buttons ──────────────────────────────────────────────────────────────────
// Busy, a button says so the app's way (SavingButton): a light sweeping across
// while it sends, filling up as a screenshot goes up, and an arrow falling
// into a tray while the QR comes down (`busyKind="download"`).
// On a page in the website's look it is the sign-in screens' teal pill.
export const FeeButton = ({
  label,
  icon,
  onPress,
  outline,
  busy,
  busyLabel,
  busyKind,
  disabled,
  compact,
}: {
  label: string;
  icon?: string;
  onPress: () => void;
  outline?: boolean;
  busy?: boolean;
  /** What it says while busy ("Sending"); the label otherwise. */
  busyLabel?: string;
  busyKind?: 'save' | 'download';
  disabled?: boolean;
  compact?: boolean;
}) => {
  const web = useSiteLook();
  return (
    <SavingButton
      label={label}
      icon={icon}
      onPress={onPress}
      busy={busy}
      busyLabel={busyLabel}
      busyKind={busyKind}
      disabled={disabled}
      compact={compact}
      variant={outline ? 'outline' : 'solid'}
      tint={web ? SITE.teal700 : undefined}
      style={[s.btn, outline && s.btnOutline, compact && s.btnCompact, web && w.btn, web && outline && w.btnOutline]}
      textStyle={[s.btnText, outline && s.btnTextOutline, compact && s.btnTextCompact, web && outline && w.btnTextOutline]}
    />
  );
};

/**
 * The school's QR itself, big enough to scan from another phone — the Fees
 * overview and the pay screen show the same one. Tapping it opens it full
 * screen.
 */
export const QrImage = ({ url, onPress }: { url: string; onPress?: () => void }) => {
  const web = useSiteLook();
  const body = (
    <>
      <Image source={{ uri: url }} style={[s.qr, web && w.qr]} resizeMode="contain" />
      <Text style={[s.qrHint, web && w.qrHint]}>Tap to enlarge · scan it from another phone</Text>
    </>
  );
  return onPress ? (
    <TouchableOpacity style={s.qrWrap} activeOpacity={0.8} onPress={onPress}>
      {body}
    </TouchableOpacity>
  ) : (
    <View style={s.qrWrap}>{body}</View>
  );
};

/**
 * How this student can pay: on the school's QR when it takes fees there, and
 * online when the school has its own gateway — or when it has no QR, as before.
 */
export const PayOptions = ({
  qr,
  gatewayReady,
  onQr,
  onOnline,
  qrLabel = 'Pay on school QR',
  onlineLabel = 'Pay online',
}: {
  qr: SchoolQr | null | undefined;
  gatewayReady: boolean;
  onQr: () => void;
  onOnline: () => void;
  qrLabel?: string;
  onlineLabel?: string;
}) => {
  const web = useSiteLook();
  const online = !qr || gatewayReady;
  return (
    <View style={[s.payOptions, web && w.payOptions]}>
      {!!qr && <FeeButton label={qrLabel} icon="qr-code-outline" onPress={onQr} />}
      {online && <FeeButton label={onlineLabel} icon="card-outline" onPress={onOnline} outline={!!qr} />}
    </View>
  );
};

// ── A payment sent to the school ─────────────────────────────────────────────
const STATUS: Record<string, { text: string; ink: string; fill: string }> = {
  pending: { text: 'Checking', ink: AMBER, fill: AMBER_FILL },
  approved: { text: 'Approved', ink: SITE.teal700, fill: SITE.teal100 },
  rejected: { text: 'Not accepted', ink: ROSE, fill: ROSE_FILL },
};

const day = (iso?: string | null) => (iso ? moment(iso).format('D MMM') : '');

//  [18]  ₹ 1,500 · Academic                          CHECKING
//  [SEP] UTR 412345678901 · sent 18 Sep
export const QrRequestRow = ({
  r,
  onPress,
  isLast,
}: {
  r: QrPaymentRequest;
  onPress?: () => void;
  isLast: boolean;
}) => {
  const st = STATUS[r.status] ?? STATUS.pending;
  const kind = r.fee_type === 'transport' ? 'Transport' : 'Academic';
  const amount = r.status === 'approved' && r.approved_amount != null ? r.approved_amount : r.amount;
  const forWhat = r.months?.length ? r.months.map(m => m.toUpperCase()).join(', ') : r.installment;

  const meta =
    r.status === 'rejected'
      ? [r.review_note || 'The school could not match this payment', `sent ${day(r.submitted_at)}`].join(' · ')
      : r.status === 'approved'
      ? [r.receipt_number ? `Receipt ${r.receipt_number}` : null, r.reviewed_at ? `approved ${day(r.reviewed_at)}` : null]
          .filter(Boolean)
          .join(' · ')
      : [r.utr ? `UTR ${r.utr}` : 'Screenshot sent', `sent ${day(r.submitted_at)}`, 'the school is checking'].join(' · ');

  const paidOn = moment(r.paid_on);
  return (
    <TouchableOpacity
      style={[w.row, !isLast && w.divider]}
      activeOpacity={0.6}
      disabled={!onPress}
      onPress={onPress}
    >
      <View style={w.date}>
        <Text style={w.dateDay}>{paidOn.isValid() ? paidOn.format('D') : '—'}</Text>
        {paidOn.isValid() && <Text style={w.dateMonth}>{paidOn.format('MMM')}</Text>}
      </View>
      <View style={w.body}>
        <Text style={w.title}>{`${inr(amount)} · ${kind}${forWhat ? ` · ${forWhat}` : ''}`}</Text>
        <Text style={w.meta} numberOfLines={2}>
          {meta}
        </Text>
      </View>
      <StatusPill text={st.text} ink={st.ink} fill={st.fill} />
    </TouchableOpacity>
  );
};

// ── Leaving the app to pay ───────────────────────────────────────────────────
/** upi://pay link for the school's UPI ID, with the amount and a note filled in. */
export const upiLink = (qr: SchoolQr, amount?: number, note?: string) => {
  const q = [
    `pa=${encodeURIComponent(qr.upi_id ?? '')}`,
    qr.payee_name ? `pn=${encodeURIComponent(qr.payee_name)}` : null,
    amount && amount > 0 ? `am=${encodeURIComponent(amount.toFixed(2))}` : null,
    'cu=INR',
    note ? `tn=${encodeURIComponent(note.slice(0, 50))}` : null,
  ]
    .filter(Boolean)
    .join('&');
  return `upi://pay?${q}`;
};

/** Open a UPI app on the school's UPI ID. Resolves false when no UPI app takes it. */
export const openUpiApp = async (qr: SchoolQr, amount?: number, note?: string): Promise<boolean> => {
  if (!qr.upi_id) return false;
  try {
    await Linking.openURL(upiLink(qr, amount, note));
    return true;
  } catch {
    return false;
  }
};

/**
 * Keep the QR on the phone, where a UPI app's "scan from gallery" finds it:
 * Pictures on Android, the share sheet on iOS.
 */
export const saveQrToPhone = async (url: string): Promise<void> => {
  const { config, fs, ios, MediaCollection } = ReactNativeBlobUtil;
  const ext = (url.split('?')[0].split('.').pop() || 'png').toLowerCase();
  const safeExt = ['png', 'jpg', 'jpeg', 'webp'].includes(ext) ? ext : 'png';
  const name = `school-fee-qr-${moment().format('YYYYMMDD-HHmmss')}.${safeExt}`;
  const mime = safeExt === 'png' ? 'image/png' : safeExt === 'webp' ? 'image/webp' : 'image/jpeg';

  // Shown coming down, as it comes, and done once it is in the gallery.
  const shown = startTransfer('download', 'School fee QR');
  try {
    const task = config({ path: `${fs.dirs.CacheDir}/${name}`, fileCache: true }).fetch('GET', url);
    task.progress({ interval: 120 }, (received, total) => shown.update(Number(received), Number(total)));
    const res = await task;
    if (res.info().status >= 400) throw new Error('Could not download the QR.');
    const path = res.path();

    if (Platform.OS === 'android') {
      await MediaCollection.copyToMediaStore({ name, parentFolder: '', mimeType: mime }, 'Image', path);
    } else {
      await ios.openDocument(path);
    }
    shown.done();
  } catch (e) {
    shown.fail();
    throw e;
  }
};

const __mk_s = () => StyleSheet.create({
  // Buttons
  btn: {
    height: 48,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  btnOutline: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.primary + '55',
  },
  btnCompact: { height: 40, paddingHorizontal: 12 },
  btnText: { fontSize: 15, fontWeight: '600', color: theme.colors.white },
  btnTextOutline: { color: theme.colors.primary },
  btnTextCompact: { fontSize: 14 },

  payOptions: { gap: 10, paddingTop: 6, paddingBottom: 8 },

  // The school's QR
  qrWrap: { alignItems: 'center', paddingTop: 8, paddingBottom: 4 },
  qr: {
    width: 216,
    height: 216,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border,
  },
  qrHint: { fontSize: 12, color: theme.colors.textMuted, marginTop: 8 },
});

// Themed stylesheets — rebuilt on light/dark toggle.
let s = __mk_s();
onThemeChange(() => { s = __mk_s(); });

// On the student's Fees, in the website's colours.
const w = StyleSheet.create({
  btn: { borderRadius: 999, backgroundColor: SITE.teal },
  btnOutline: { backgroundColor: SITE.white, borderColor: SITE.line },
  btnTextOutline: { color: SITE.teal700 },
  payOptions: { paddingTop: 14, paddingBottom: 0 },
  qr: { borderRadius: 18, borderWidth: 1, borderColor: SITE.edge },
  qrHint: { color: SITE.muted },

  divider: { borderBottomWidth: 1, borderBottomColor: ROW_LINE },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 12 },
  date: { width: 40, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: QUIET_FILL },
  dateDay: { fontFamily: FONT_HEADING, fontSize: 15, lineHeight: 19, fontWeight: '800', color: SITE.ink },
  dateMonth: { fontSize: 10.5, lineHeight: 13, color: SITE.muted },
  body: { flex: 1, gap: 3 },
  title: { fontSize: 14, fontWeight: '600', color: SITE.ink },
  meta: { fontSize: 12, lineHeight: 16, color: SITE.muted },
});
