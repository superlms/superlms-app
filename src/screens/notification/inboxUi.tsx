import React from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import moment from 'moment';
import VectorIcon from '../../components/VectorIcon';
import { theme, onThemeChange } from '../../utils/theme';
import { AppAlert } from '../../components/AppDialog';
import { useDocumentDownload } from '../more/docUi';
import { TransferIcon } from '../../components/TransferToast';

// What the inbox-style lists share: the day grouping and times of Notifications
// and Announcements, filter pills, and the attachment chips on detail pages.

// A step darker than the theme's text colours, so these lists read crisply.
export const INK = '#0F172A';   // titles
export const BODY = '#475569';  // descriptions, tabs, day headings
export const QUIET = '#64748B'; // times, counts, kinds

// "3 mins ago" / "2 hrs ago".
const relativeTime = (ts: number): string => {
  const min = Math.floor((Date.now() - ts) / 60000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min} min${min > 1 ? 's' : ''} ago`;
  const hr = Math.floor(min / 60);
  return `${hr} hr${hr > 1 ? 's' : ''} ago`;
};

// Today's items say how long ago; older ones, the time of day — the day itself
// is in the heading above them.
export const timeLabel = (ts: number) =>
  moment(ts).isSame(moment(), 'day') ? relativeTime(ts) : moment(ts).format('h:mm A');

export const dayHeading = (ts: number) => {
  const d = moment(ts);
  if (d.isSame(moment(), 'day')) return 'Today';
  if (d.isSame(moment().subtract(1, 'day'), 'day')) return 'Yesterday';
  return d.isSame(moment(), 'year') ? d.format('ddd, D MMM') : d.format('D MMM YYYY');
};

export interface DaySection<T> {
  title: string;
  data: T[];
}

// Newest first, gathered under a heading per day.
export function groupByDay<T>(items: T[], at: (item: T) => number): DaySection<T>[] {
  const sections: DaySection<T>[] = [];
  [...items]
    .sort((a, b) => at(b) - at(a))
    .forEach(item => {
      const title = dayHeading(at(item));
      const last = sections[sections.length - 1];
      if (last && last.title === title) last.data.push(item);
      else sections.push({ title, data: [item] });
    });
  return sections;
}

// ── Filter pills, with their totals when given ───────────────────────────────
export interface PillOption<K extends string> {
  key: K;
  label: string;
  count?: number;
}

export function FilterPills<K extends string>({
  options,
  active,
  onChange,
  compact,
}: {
  options: PillOption<K>[];
  active: K;
  onChange: (key: K) => void;
  /** Narrower pills — a little less padding either side of the label. */
  compact?: boolean;
}) {
  return (
    <View style={s.pills}>
      {options.map(o => {
        const on = o.key === active;
        return (
          <TouchableOpacity
            key={o.key}
            activeOpacity={0.7}
            onPress={() => onChange(o.key)}
            style={[s.pill, compact && s.pillCompact, on && s.pillActive]}
          >
            <Text style={[s.pillText, on && s.pillTextActive]}>
              {o.label}
              {o.count !== undefined && ' '}
              {o.count !== undefined && (
                <Text style={[s.pillCount, on && s.pillTextActive]}>{o.count}</Text>
              )}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ── Attachments on a detail page ─────────────────────────────────────────────
// A chip per file — its kind's icon and label — that opens the file straight
// away in the phone's viewer or browser, or, where the page asks for it, saves
// it to the phone's Downloads instead.
type AttachmentKind = 'image' | 'pdf';

const kindOf = (url: string): AttachmentKind => (/\.pdf(\?|#|$)/i.test(url) ? 'pdf' : 'image');

export const AttachmentChip = ({
  url,
  kind,
  onDownload,
  busy,
}: {
  url: string;
  kind?: AttachmentKind;
  // Given, a tap saves the file instead of opening it.
  onDownload?: () => void;
  // A download of this file is running.
  busy?: boolean;
}) => {
  const k = kind ?? kindOf(url);
  const open = async () => {
    try {
      await Linking.openURL(url);
    } catch {
      AppAlert.alert('Error', 'Unable to open this file on this device.');
    }
  };

  return (
    <TouchableOpacity style={s.chip} activeOpacity={0.7} disabled={busy} onPress={onDownload ?? open}>
      <VectorIcon
        iconSet="Feather"
        iconName={k === 'pdf' ? 'file-text' : 'image'}
        size={14}
        color={theme.colors.primary}
      />
      <Text style={s.chipText} numberOfLines={1}>
        {k === 'pdf' ? 'PDF' : 'Image'}
      </Text>
      {busy ? (
        // Coming down: the arrow falls into its tray, again and again.
        <TransferIcon kind="download" size={13} color={theme.colors.primary} />
      ) : (
        <VectorIcon
          iconSet="Feather"
          iconName={onDownload ? 'download' : 'external-link'}
          size={12}
          color={theme.colors.textMuted}
        />
      )}
    </TouchableOpacity>
  );
};

/**
 * The chips for whichever files are present; nothing at all when none are.
 * With `downloadAs` — the name to save under, e.g. the announcement's title —
 * a tap downloads the file instead of opening it.
 */
export const AttachmentChips = ({
  items,
  downloadAs,
}: {
  items: { url?: string | null; kind?: AttachmentKind }[];
  downloadAs?: string;
}) => {
  const { downloading, download } = useDocumentDownload();
  const present = items.filter(i => !!i.url) as { url: string; kind?: AttachmentKind }[];
  if (present.length === 0) return null;
  return (
    <View style={s.chips}>
      {present.map(i => {
        const k = i.kind ?? kindOf(i.url);
        return (
          <AttachmentChip
            key={i.url}
            url={i.url}
            kind={k}
            busy={downloading === i.url}
            onDownload={
              downloadAs !== undefined
                ? () => download(i.url, downloadAs || (k === 'pdf' ? 'PDF' : 'Image'), i.url, k === 'pdf' ? 'pdf' : 'jpg')
                : undefined
            }
          />
        );
      })}
    </View>
  );
};

const __mk_s = () => StyleSheet.create({
  // Pills
  pills: { flexDirection: 'row', flexWrap: 'wrap', flexShrink: 1, gap: 6 },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  pillCompact: { paddingHorizontal: 8 },
  pillActive: { backgroundColor: theme.colors.primaryLight, borderColor: theme.colors.primaryLight },
  pillText: { fontSize: 12, fontWeight: '500', color: BODY },
  pillCount: { fontWeight: '700', color: INK },
  pillTextActive: { color: theme.colors.primary },

  // Attachment chips
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: 200,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
  },
  chipText: { flexShrink: 1, fontSize: 13, fontWeight: '500', color: theme.colors.textPrimary },
  // Scaled to the 12px icon it stands in for, so the chip keeps its size.
});

// Themed stylesheets — rebuilt on light/dark toggle.
let s = __mk_s();
onThemeChange(() => { s = __mk_s(); });
