import React from 'react';
import { Image, StyleSheet, Text, TextInput, TouchableOpacity, View, type ImageStyle } from 'react-native';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { TransferIcon } from '../../components/TransferToast';
import { FONT_HEADING } from '../../utils/appFont';
import { AttendanceHeader, type HeaderButton } from '../attendance/attendanceLook';
import { NotificationDay } from '../notification/notificationLook';
import { SITE, SitePage } from './siteLook';

/**
 * More and every page under it, drawn as the Notifications list is: straight on
 * the page with no card, an icon on a pale teal disc leading each row and a
 * line between them. The student's, the teacher's and the admin's share these.
 */

/** A page under More: the website's page with the sign-in screens' header. */
export const MorePage = ({
  title,
  onBack,
  right,
  children,
}: {
  title: string;
  onBack: () => void;
  right?: HeaderButton;
  children: React.ReactNode;
}) => (
  <SitePage>
    <AttendanceHeader title={title} onBack={onBack} right={right} />
    {children}
  </SitePage>
);

/** Rows under a small heading, as a day's notifications are. */
export const MoreGroup = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <View>
    <NotificationDay title={title} />
    <View style={s.rows}>{children}</View>
  </View>
);

export type Tone = 'teal' | 'amber' | 'rose';
// Amber and rose as on Fees (feesLook, which draws on docUi and so can't be drawn on here).
const TONES: Record<Tone, string> = { teal: SITE.teal700, amber: '#a15c07', rose: '#d02c4c' };

/** What leads a row or a page: a photo, a name's first letter, or an icon, on the disc. */
export const MoreDisc = ({
  icon,
  iconSet = 'Ionicons',
  image,
  letter,
  size = 42,
}: {
  icon?: string;
  iconSet?: string;
  image?: string | null;
  letter?: string | null;
  size?: number;
}) => {
  const round = { width: size, height: size, borderRadius: size / 2 };
  if (image) return <Image source={{ uri: image }} style={[s.disc as ImageStyle, round]} resizeMethod="resize" />;
  return (
    <View style={[s.disc, round]}>
      {letter ? (
        <Text style={[s.letter, { fontSize: size * 0.4 }]}>{Array.from(letter.trim())[0]?.toUpperCase() ?? '?'}</Text>
      ) : (
        <VectorIcon iconSet={iconSet as any} iconName={icon ?? 'ellipse-outline'} size={Math.round(size * 0.46)} color={SITE.teal700} />
      )}
    </View>
  );
};

//  (i)  About App                                       ›
//       App details and version
//       Pending · 3d ago
export const MoreRow = ({
  icon,
  iconSet,
  image,
  letter,
  title,
  body,
  bodyLines = 1,
  meta,
  tone,
  attachment,
  end,
  busy,
  action,
  isLast,
  onPress,
}: {
  icon?: string;
  iconSet?: string;
  image?: string | null;
  letter?: string | null;
  title: string;
  body?: string | null;
  bodyLines?: number;
  /** A small line at the foot: where it stands, and when. */
  meta?: string;
  tone?: Tone;
  /** Has a file: a clip after the meta. */
  attachment?: boolean;
  /** The icon at the end; an arrow when the row opens something. */
  end?: string;
  /** The falling arrow in place of the end icon, while a file comes down. */
  busy?: boolean;
  /** A button of its own at the end: taking the row off. */
  action?: { icon: string; label: string; onPress: () => void; disabled?: boolean };
  isLast?: boolean;
  onPress?: () => void;
}) => {
  const endIcon = end ?? (onPress && !action ? 'chevron-forward' : undefined);
  return (
    <View style={[s.row, !isLast && s.rowLine]}>
      <TouchableOpacity
        style={s.rowMain}
        activeOpacity={0.7}
        disabled={!onPress}
        onPress={onPress}
        accessibilityRole={onPress ? 'button' : undefined}
      >
        <MoreDisc icon={icon} iconSet={iconSet} image={image} letter={letter} />
        <View style={s.fill}>
          <Text style={s.title}>{title}</Text>
          {!!body?.trim() && (
            <Text style={s.body} numberOfLines={bodyLines}>
              {body.trim()}
            </Text>
          )}
          {(!!meta || attachment) && (
            <View style={s.metaLine}>
              {!!meta && (
                <Text style={[s.meta, tone && { color: TONES[tone] }]} numberOfLines={1}>
                  {meta}
                </Text>
              )}
              {attachment && <VectorIcon iconSet="Ionicons" iconName="attach" size={15} color={SITE.teal700} />}
            </View>
          )}
        </View>
        {busy ? (
          <TransferIcon kind="download" size={18} color={SITE.teal700} />
        ) : (
          !!endIcon && (
            <VectorIcon
              iconSet="Ionicons"
              iconName={endIcon}
              size={endIcon === 'chevron-forward' ? 16 : 19}
              color={endIcon === 'chevron-forward' ? SITE.hint : SITE.teal700}
            />
          )
        )}
      </TouchableOpacity>
      {action && (
        <TouchableOpacity
          onPress={action.onPress}
          disabled={action.disabled}
          hitSlop={10}
          activeOpacity={0.6}
          accessibilityRole="button"
          accessibilityLabel={action.label}
        >
          <VectorIcon iconSet="Ionicons" iconName={action.icon} size={19} color={SITE.muted} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const TITLE_W = ['52%', '40%', '60%', '46%'] as const;

/** The rows while they load, at the heights of the real lines. */
export const MoreRowsSkeleton = ({ rows = 7, meta }: { rows?: number; meta?: boolean }) => (
  <View style={s.rows}>
    {Array.from({ length: rows }, (_, i) => (
      <View key={i} style={[s.row, i < rows - 1 && s.rowLine]}>
        <View style={s.rowMain}>
          <Skeleton width={42} height={42} radius={21} />
          <View style={s.fill}>
            <View style={s.skTitle}>
              <Skeleton width={TITLE_W[i % TITLE_W.length]} height={14} />
            </View>
            <View style={s.skBody}>
              <Skeleton width="78%" height={11} />
            </View>
            {meta && (
              <View style={s.skMeta}>
                <Skeleton width={96} height={10} />
              </View>
            )}
          </View>
        </View>
      </View>
    ))}
  </View>
);

/** Totals side by side, straight on the page with a line under them. */
export const MoreFigures = ({ items }: { items: { label: string; value?: number | string }[] }) => (
  <View style={s.figures}>
    {items.map((it, i) => (
      <View key={it.label} style={[s.figure, i > 0 && s.figureLine]}>
        <Text style={s.figureValue}>{it.value ?? '—'}</Text>
        <Text style={s.figureLabel}>{it.label}</Text>
      </View>
    ))}
  </View>
);

export const MoreSearch = ({
  value,
  onChangeText,
  onSubmit,
  placeholder,
  autoFocus,
}: {
  value: string;
  onChangeText: (t: string) => void;
  onSubmit?: () => void;
  placeholder: string;
  autoFocus?: boolean;
}) => (
  <View style={s.search}>
    <VectorIcon iconSet="Ionicons" iconName="search-outline" size={17} color={SITE.muted} />
    <TextInput
      style={s.searchInput}
      placeholder={placeholder}
      placeholderTextColor={SITE.hint}
      selectionColor={SITE.teal}
      value={value}
      onChangeText={onChangeText}
      onSubmitEditing={onSubmit}
      autoFocus={autoFocus}
      returnKeyType="search"
    />
    {value.length > 0 && (
      <TouchableOpacity onPress={() => onChangeText('')} hitSlop={10} accessibilityLabel="Clear search">
        <VectorIcon iconSet="Ionicons" iconName="close-circle" size={17} color={SITE.hint} />
      </TouchableOpacity>
    )}
  </View>
);

/** Who or what a page is about: the disc, the name and a line under it. */
export const MoreHead = ({
  title,
  line,
  tone,
  ...disc
}: {
  title: string;
  line?: string;
  tone?: Tone;
  icon?: string;
  image?: string | null;
  letter?: string | null;
}) => (
  <View style={s.head}>
    <MoreDisc {...disc} size={disc.icon ? 42 : 56} />
    <View style={s.fill}>
      <Text style={s.headTitle}>{title}</Text>
      {!!line && <Text style={[s.headLine, tone && { color: TONES[tone] }]}>{line}</Text>}
    </View>
  </View>
);

/** A part of a page, under a line (but the first), with its name on top. */
export const MoreSection = ({
  title,
  first,
  children,
}: {
  title: string;
  first?: boolean;
  children: React.ReactNode;
}) => (
  <View style={[s.section, !first && s.sectionLine]}>
    <Text style={s.sectionTitle}>{title}</Text>
    {children}
  </View>
);

/** A fact: its name on the left, what it is on the right; nothing without a value. */
export const MoreFact = ({ label, value }: { label: string; value?: string | null }) =>
  value ? (
    <View style={s.fact}>
      <Text style={s.factLabel}>{label}</Text>
      <Text style={s.factValue}>{value}</Text>
    </View>
  ) : null;

/** A plain teal link with its icon: one more section, one more file. */
export const MoreLink = ({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) => (
  <TouchableOpacity style={s.link} activeOpacity={0.6} hitSlop={6} onPress={onPress} accessibilityRole="button">
    <VectorIcon iconSet="Ionicons" iconName={icon} size={18} color={SITE.teal700} />
    <Text style={s.linkText}>{label}</Text>
  </TouchableOpacity>
);

/** What the pages share. `button` is the sign-in button, for a SavingButton. */
export const moreStyles = StyleSheet.create({
  fill: { flex: 1 },
  list: { flexGrow: 1, paddingBottom: 32 },
  rows: { paddingHorizontal: 20 },
  page: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 4, paddingBottom: 32 },
  form: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 4, paddingBottom: 40 },
  fields: { gap: 13 },
  text: { fontSize: 14, lineHeight: 22, color: SITE.text },
  hint: { fontSize: 12.5, lineHeight: 18, color: SITE.muted },
  error: { marginBottom: 12, fontSize: 13, lineHeight: 18, color: SITE.red },
  button: {
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal,
  },
  buttonText: { fontSize: 16, fontWeight: '600', color: SITE.white },
  emptyLink: { flexDirection: 'row', justifyContent: 'center', marginTop: 10 },
});

const s = StyleSheet.create({
  fill: { flex: 1 },
  rows: { paddingHorizontal: 20 },

  disc: { alignItems: 'center', justifyContent: 'center', backgroundColor: SITE.teal100 },
  letter: { fontFamily: FONT_HEADING, fontWeight: '800', color: SITE.teal700 },

  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: SITE.line },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  title: { fontSize: 15, lineHeight: 20, fontWeight: '500', color: SITE.ink },
  body: { marginTop: 2, fontSize: 13, lineHeight: 19, color: SITE.muted },
  metaLine: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  meta: { flexShrink: 1, fontSize: 12, lineHeight: 17, color: SITE.muted },

  skTitle: { height: 20, justifyContent: 'center' },
  skBody: { height: 19, marginTop: 2, justifyContent: 'center' },
  skMeta: { height: 17, marginTop: 4, justifyContent: 'center' },

  figures: {
    flexDirection: 'row',
    marginHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: SITE.edge,
  },
  figure: { flex: 1, alignItems: 'center', gap: 2 },
  figureLine: { borderLeftWidth: 1, borderLeftColor: SITE.edge },
  figureValue: {
    fontFamily: FONT_HEADING,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: SITE.ink,
  },
  figureLabel: { fontSize: 12, lineHeight: 17, color: SITE.muted },

  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    height: 46,
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: SITE.line,
    backgroundColor: SITE.white,
  },
  searchInput: { flex: 1, paddingVertical: 0, fontSize: 14.5, color: SITE.ink },

  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  headTitle: { fontSize: 17, lineHeight: 23, fontWeight: '700', color: SITE.ink },
  headLine: { marginTop: 3, fontSize: 12.5, lineHeight: 18, color: SITE.muted },

  section: { paddingVertical: 16 },
  sectionLine: { borderTopWidth: 1, borderTopColor: SITE.edge },
  sectionTitle: {
    marginBottom: 6,
    fontFamily: FONT_HEADING,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: SITE.ink,
  },

  fact: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 5 },
  factLabel: { fontSize: 13, lineHeight: 20, color: SITE.muted },
  factValue: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    textAlign: 'right',
    color: SITE.ink,
  },

  link: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, paddingVertical: 10 },
  linkText: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: SITE.teal700 },
});
