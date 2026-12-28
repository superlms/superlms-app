import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import moment from 'moment';
import { CLASS, LOW_INK, RING } from '../home/homeLook';
import { SITE } from '../more/siteLook';

/**
 * The student's and teacher's Analytics graphs, in the dashboards' look and
 * drawn with plain views: columns over time (alone, or beside what they are
 * compared with), bars side by side, columns of done-out-of-set, and a month
 * as a calendar.
 *
 * (Reanimated's Babel plugin reads `x.value` inside a style as a shared value,
 * so sizes are worked out before they reach a style.)
 */

const TRACK = '#eef2f1';
const ROW_LINE = '#edf2f0';
const PALE = '#a5dbd2';
const PALE_LOW = '#f9c3cd';

// ── Columns ──────────────────────────────────────────────────────────────────
//   71%   69%    –    82%
//   ▇▇    ▇▇         ██
//   Jun   Jul   Aug  Sep
export interface ChartColumn {
  key: string;
  label: string;
  sub?: string | null;
  value: number | null;
  /** What it is compared with, as a grey column beside it (the class). */
  versus?: number | null;
  low?: boolean;
}

export const ColumnGraph = ({
  data,
  selected,
  height = 92,
  max = 100,
  format = v => `${v}%`,
}: {
  data: ChartColumn[];
  /** The column in full teal, the others pale. Defaults to the latest with a figure. */
  selected?: string;
  height?: number;
  /** What a full column stands for — 100 for percentages, the largest count otherwise. */
  max?: number;
  format?: (v: number) => string;
}) => {
  const pick = selected ?? [...data].reverse().find(c => c.value != null)?.key;
  const pairs = data.some(c => c.versus != null);
  const tall = (v: number) => (v > 0 ? Math.max(4, Math.min((v / Math.max(max, 1)) * 100, 100)) : 0);
  return (
    <View style={s.cols}>
      {data.map(c => {
        const on = c.key === pick;
        const amount = c.value;
        // Beside the class every column keeps the key's colour.
        const full = on || pairs;
        const color = c.low ? (full ? RING.bad : PALE_LOW) : full ? SITE.teal : PALE;
        const mineTall = `${tall(amount ?? 0)}%`;
        const theirsTall = `${tall(c.versus ?? 0)}%`;
        return (
          <View key={c.key} style={s.col}>
            <Text style={[s.colValue, on && s.colOn, on && c.low && s.low]} numberOfLines={1}>
              {amount == null ? '–' : format(amount)}
            </Text>
            <View style={[s.colPair, { height }]}>
              <View style={s.colTrack}>
                <View style={[s.colFill, { height: mineTall as any, backgroundColor: color }]} />
              </View>
              {pairs && (
                <View style={s.colTrack}>
                  <View style={[s.colFill, { height: theirsTall as any, backgroundColor: CLASS }]} />
                </View>
              )}
            </View>
            <Text style={[s.colLabel, on && s.colOn]} numberOfLines={1}>
              {c.label}
            </Text>
            {!!c.sub && (
              <Text style={s.colSub} numberOfLines={1}>
                {c.sub}
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
};

// ── Two figures side by side, row by row ─────────────────────────────────────
//   Science                                 81%  · class 63%
//   ████████████████████████████████████
//   ███████████████████████████
export interface CompareRow {
  key: string;
  label: string;
  mine: number | null;
  theirs: number | null;
  meta?: string | null;
  low?: boolean;
}

export const CompareBars = ({ rows, theirLabel = 'class' }: { rows: CompareRow[]; theirLabel?: string }) => (
  <View>
    {rows.map((r, i) => {
      const mine = `${Math.max(r.mine == null ? 0 : 2, Math.min(r.mine ?? 0, 100))}%`;
      const theirs = `${Math.max(r.theirs == null ? 0 : 2, Math.min(r.theirs ?? 0, 100))}%`;
      const diff = r.mine != null && r.theirs != null ? r.mine - r.theirs : null;
      return (
        <View key={r.key} style={[s.cmpRow, i < rows.length - 1 && s.rowLine]}>
          <View style={s.cmpHead}>
            <Text style={s.cmpLabel} numberOfLines={1}>
              {r.label}
            </Text>
            <Text style={[s.cmpMine, r.low && s.low]}>{r.mine == null ? '—' : `${r.mine}%`}</Text>
            {r.theirs != null && (
              <Text style={s.cmpTheirs}>
                {' '}
                · {theirLabel} {r.theirs}%
              </Text>
            )}
          </View>
          <View style={s.cmpTrack}>
            <View style={[s.cmpFill, { width: mine as any }, r.low && s.cmpFillLow]} />
          </View>
          <View style={s.cmpTrackThin}>
            <View style={[s.cmpFillThin, { width: theirs as any }]} />
          </View>
          {(!!r.meta || diff != null) && (
            <Text style={s.cmpMeta}>
              {[
                r.meta,
                diff != null && diff !== 0
                  ? `${Math.abs(diff)}% ${diff > 0 ? 'above' : 'below'} ${theirLabel}`
                  : diff === 0
                  ? `Level with ${theirLabel}`
                  : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          )}
        </View>
      );
    })}
  </View>
);

// ── Done out of set, week by week ────────────────────────────────────────────
//   2/3
//   ░░   ▓▓
//   ▓▓   ▓▓
//   7 Sep 14 Sep
export const ProgressColumns = ({
  data,
  height = 92,
}: {
  data: { key: string; label: string; sub?: string | null; total: number; done: number }[];
  height?: number;
}) => {
  const most = Math.max(1, ...data.map(d => d.total));
  return (
    <View style={s.cols}>
      {data.map((d, i) => {
        const last = i === data.length - 1;
        const whole = `${d.total > 0 ? Math.max(4, (d.total / most) * 100) : 0}%`;
        const part = `${d.total > 0 ? (d.done / d.total) * 100 : 0}%`;
        return (
          <View key={d.key} style={s.col}>
            <Text style={[s.colValue, last && s.colOn]} numberOfLines={1}>
              {d.total === 0 ? '0' : `${d.done}/${d.total}`}
            </Text>
            <View style={[s.colPair, { height }]}>
              <View style={s.colTrack}>
                <View style={[s.colFill, s.colWhole, { height: whole as any }]}>
                  <View style={[s.colDone, { height: part as any }]} />
                </View>
              </View>
            </View>
            <Text style={[s.colLabel, last && s.colOn]} numberOfLines={1}>
              {d.label}
            </Text>
            {!!d.sub && (
              <Text style={s.colSub} numberOfLines={1}>
                {d.sub}
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
};
/** ProgressColumns' key: what is done, and what was set. */
export const DONE_KEY = [
  { label: 'Done', color: SITE.teal },
  { label: 'Set', color: PALE },
];

// ── A month as a calendar ────────────────────────────────────────────────────
//   M  T  W  T  F  S  S
//         1  2  3  4  5
//   6  7  8 …
export const MonthGrid = ({ days }: { days: { date: string; status: string }[] }) => {
  if (days.length === 0) return null;
  const first = moment(days[0].date, 'YYYY-MM-DD');
  const lead = (first.isoWeekday() + 6) % 7; // blanks before the 1st, Monday first
  const cells: ({ date: string; status: string } | null)[] = [...Array(lead).fill(null), ...days];
  while (cells.length % 7) cells.push(null);
  const rows: (typeof cells)[] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  const today = moment().format('YYYY-MM-DD');
  const count = (st: string) => days.filter(d => d.status === st).length;

  return (
    <View style={s.month}>
      <View style={s.monthRow}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <Text key={i} style={s.monthHead}>
            {d}
          </Text>
        ))}
      </View>
      {rows.map((row, r) => (
        <View key={r} style={s.monthRow}>
          {row.map((c, i) => (
            <View key={i} style={s.monthCell}>
              {!!c && (
                <View
                  style={[
                    s.day,
                    c.status === 'present' && s.dayPresent,
                    c.status === 'absent' && s.dayAbsent,
                    c.status === 'holiday' && s.dayHoliday,
                    c.status === 'not_marked' && s.dayOpen,
                    c.date === today && s.dayToday,
                  ]}
                >
                  <Text
                    style={[
                      s.dayNum,
                      c.status === 'present' && s.dayNumPresent,
                      c.status === 'absent' && s.low,
                      c.status === 'upcoming' && s.dayNumLater,
                    ]}
                  >
                    {moment(c.date, 'YYYY-MM-DD').date()}
                  </Text>
                </View>
              )}
            </View>
          ))}
        </View>
      ))}
      <View style={s.key}>
        {(
          [
            ['Present', 'present', s.dayPresent],
            ['Absent', 'absent', s.dayAbsent],
            ['Holiday', 'holiday', s.dayHoliday],
            ['Not marked', 'not_marked', s.dayOpen],
          ] as const
        ).map(([label, status, look]) => (
          <View key={label} style={s.keyItem}>
            <View style={[s.keyDay, look]} />
            <Text style={s.keyText}>
              {label} <Text style={s.keyCount}>{count(status)}</Text>
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  low: { color: LOW_INK },
  rowLine: { borderBottomWidth: 1, borderBottomColor: ROW_LINE },

  // Columns
  cols: { flexDirection: 'row', gap: 6, paddingTop: 8, paddingBottom: 8 },
  col: { flex: 1, alignItems: 'center' },
  colValue: { marginBottom: 6, fontSize: 11, fontWeight: '500', color: SITE.muted },
  colOn: { fontWeight: '700', color: SITE.ink },
  colPair: { width: '84%', flexDirection: 'row', justifyContent: 'center', gap: 3 },
  colTrack: { flex: 1, maxWidth: 30, justifyContent: 'flex-end', borderRadius: 9, overflow: 'hidden', backgroundColor: TRACK },
  colFill: { width: '100%', borderRadius: 9 },
  colWhole: { justifyContent: 'flex-end', overflow: 'hidden', backgroundColor: PALE },
  colDone: { width: '100%', backgroundColor: SITE.teal },
  colLabel: { marginTop: 7, fontSize: 11.5, color: SITE.muted },
  colSub: { fontSize: 10.5, color: SITE.hint },

  // Side by side
  cmpRow: { paddingVertical: 12, gap: 5 },
  cmpHead: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 2 },
  cmpLabel: { flex: 1, marginRight: 8, fontSize: 14, fontWeight: '500', color: SITE.ink },
  cmpMine: { fontSize: 14, fontWeight: '700', color: SITE.teal700 },
  cmpTheirs: { fontSize: 12.5, color: SITE.muted },
  cmpTrack: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: SITE.teal100 },
  cmpFill: { height: '100%', borderRadius: 4, backgroundColor: SITE.teal },
  cmpFillLow: { backgroundColor: RING.bad },
  cmpTrackThin: { height: 5, borderRadius: 3, overflow: 'hidden', backgroundColor: TRACK },
  cmpFillThin: { height: '100%', borderRadius: 3, backgroundColor: CLASS },
  cmpMeta: { marginTop: 2, fontSize: 12.5, lineHeight: 17, color: SITE.muted },

  // Calendar
  month: { gap: 5, paddingTop: 6 },
  monthRow: { flexDirection: 'row', gap: 5 },
  monthHead: { flex: 1, textAlign: 'center', fontSize: 11.5, fontWeight: '500', color: SITE.muted },
  monthCell: { flex: 1, aspectRatio: 1 },
  day: { flex: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  dayPresent: { backgroundColor: SITE.teal100 },
  dayAbsent: { backgroundColor: '#fde3e8' },
  dayHoliday: { backgroundColor: TRACK },
  dayOpen: { borderWidth: 1, borderColor: SITE.edge, backgroundColor: SITE.white },
  dayToday: { borderWidth: 1.5, borderColor: SITE.teal },
  dayNum: { fontSize: 13, fontWeight: '600', color: SITE.muted },
  dayNumPresent: { color: SITE.teal700 },
  dayNumLater: { fontWeight: '400', color: SITE.hint },
  key: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 6, paddingTop: 8, paddingBottom: 8 },
  keyItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  keyDay: { width: 11, height: 11, borderRadius: 4 },
  keyText: { fontSize: 12, color: SITE.muted },
  keyCount: { fontWeight: '700', color: SITE.ink },
});
