import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import moment from 'moment';
import VectorIcon from '../../components/VectorIcon';
import { Skeleton } from '../../components/Skeleton';
import { FONT_HEADING } from '../../utils/appFont';
import { SITE } from '../more/siteLook';
import type { DashExam } from '../../api/dashboardApi';
import { humanize, marksLabel } from '../exam/examUi';
import { examSoon, startOf } from './dashExams';
import { clock12, type Column, type Kpi, type PeriodState } from './dashboardUi';

/**
 * The student's and teacher's dashboards in the website's look (user's ask of
 * 2026-12-28): white rounded cards on the page's soft glow, teal for the
 * figures, headings in the website's font, and graphs — a ring, columns, a
 * line, bars — drawn with plain views.
 *
 * dashboardUi keeps its own look: Analytics, Fees and the admin's pages are
 * built from it. The wording and the sums still come from there.
 *
 * (Reanimated's Babel plugin reads `x.value` inside a style as a shared value,
 * so sizes are worked out before they reach a style.)
 */

export const LOW_INK = '#d02c4c';
export const RING = { good: SITE.teal, bad: '#f0506e', rest: '#d5dedb' };
const ROW_LINE = '#edf2f0';
const TRACK = '#f1f5f4';

const pctWidth = (pct: number) => `${Math.max(2, Math.min(pct, 100))}%` as any;

// ── Card ─────────────────────────────────────────────────────────────────────
export const HomeCard = ({
  icon,
  title,
  sub,
  action,
  onAction,
  children,
}: {
  icon: string;
  title: string;
  sub?: string | null;
  action?: string;
  onAction?: () => void;
  children?: React.ReactNode;
}) => (
  <View style={[s.card, s.section]}>
    <View style={s.head}>
      <View style={s.headIcon}>
        <VectorIcon iconSet="Ionicons" iconName={icon} size={17} color={SITE.teal700} />
      </View>
      <View style={s.fill}>
        <Text style={s.title} numberOfLines={1}>
          {title}
        </Text>
        {!!sub && (
          <Text style={s.sub} numberOfLines={1}>
            {sub}
          </Text>
        )}
      </View>
      {!!action && !!onAction && (
        <TouchableOpacity style={s.action} hitSlop={10} activeOpacity={0.6} onPress={onAction}>
          <Text style={s.actionText}>{action}</Text>
          <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={13} color={SITE.teal700} />
        </TouchableOpacity>
      )}
    </View>
    {children}
  </View>
);

/** A small heading inside a card, over a graph, with a figure at its right. */
export const Caption = ({ text, right, low }: { text: string; right?: string | null; low?: boolean }) => (
  <View style={s.captionRow}>
    <Text style={s.caption}>{text}</Text>
    {!!right && <Text style={[s.captionRight, low && s.low]}>{right}</Text>}
  </View>
);

export const DateLine = ({ text }: { text: string }) => <Text style={s.dateLine}>{text}</Text>;

// ── Headline figures, two by two ─────────────────────────────────────────────
/** `bar` (0–100) draws the figure as a thin bar at the foot of its card. */
export type HomeKpi = Kpi & { bar?: number | null };

export const KpiCards = ({ items }: { items: HomeKpi[] }) => {
  const rows: HomeKpi[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return (
    <View style={s.kpis}>
      {rows.map((row, r) => (
        <View key={r} style={s.kpiRow}>
          {row.map(k => (
            <TouchableOpacity
              key={k.label}
              style={[s.card, s.kpi]}
              activeOpacity={0.75}
              disabled={!k.onPress}
              onPress={k.onPress}
            >
              <View style={s.kpiHead}>
                <View style={s.kpiIcon}>
                  <VectorIcon iconSet="Ionicons" iconName={k.icon} size={15} color={SITE.teal700} />
                </View>
                <Text style={s.kpiLabel} numberOfLines={1}>
                  {k.label}
                </Text>
              </View>
              <Text
                style={[s.kpiValue, k.low && s.low, k.muted && s.kpiMuted]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.65}
              >
                {k.value}
              </Text>
              {!!k.note && (
                <Text style={s.kpiNote} numberOfLines={1}>
                  {k.note}
                </Text>
              )}
              {!!k.delta && (
                <Text style={[s.kpiDelta, !k.delta.good && s.low]} numberOfLines={1}>
                  {k.delta.text}
                </Text>
              )}
              {k.bar != null && (
                <View style={s.kpiFoot}>
                  <Bar pct={k.bar} low={k.low} thin />
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      ))}
    </View>
  );
};

// ── A percentage as a bar; `mark` is a tick for what it is compared with ─────
export const Bar = ({
  pct,
  low,
  empty,
  mark,
  thin,
}: {
  pct: number;
  low?: boolean;
  empty?: boolean;
  mark?: number | null;
  thin?: boolean;
}) => (
  <View style={s.barWrap}>
    <View style={[s.barBg, thin && s.barThin, empty && s.barEmpty]}>
      {!empty && pct > 0 && <View style={[s.barFill, { width: pctWidth(pct) }, low && s.barLow]} />}
    </View>
    {mark != null && <View style={[s.barMark, { left: `${Math.max(0, Math.min(mark, 100))}%` as any }]} />}
  </View>
);

export const BarRow = ({
  label,
  pct,
  value,
  meta,
  low,
  empty,
  mark,
  tag,
  isLast,
}: {
  label: string;
  pct: number;
  /** What to show on the right instead of "69%". */
  value?: string;
  meta?: string | null;
  low?: boolean;
  empty?: boolean;
  mark?: number | null;
  tag?: React.ReactNode;
  isLast?: boolean;
}) => (
  <View style={[s.barRow, !isLast && s.rowLine]}>
    <View style={s.barLine}>
      <Text style={s.barLabel} numberOfLines={1}>
        {label}
      </Text>
      {tag}
      <Text style={[s.barValue, low && s.low, empty && s.barValueEmpty]}>{value ?? `${pct}%`}</Text>
    </View>
    <Bar pct={pct} low={low} empty={empty} mark={mark} />
    {!!meta && <Text style={s.meta}>{meta}</Text>}
  </View>
);

// ── Parts of a whole, as a ring with its key beside it ───────────────────────
// An arc from the top, clockwise: half a ring turned inside each half of the
// box, which cuts off what is not reached yet.
const Arc = ({ share, color, size, thick }: { share: number; color: string; size: number; thick: number }) => {
  const deg = Math.max(0, Math.min(share, 1)) * 360;
  if (deg <= 0) return null;
  const ring = { width: size, height: size, borderRadius: size / 2, borderWidth: thick };
  if (deg >= 360) return <View style={[s.arc, ring, { borderColor: color }]} />;
  const half = (turn: number) => [
    s.arc,
    ring,
    s.arcHalf,
    { borderTopColor: color, borderRightColor: color, transform: [{ rotate: `${turn + 45}deg` }] },
  ];
  return (
    <>
      <View style={[s.arcClip, { left: size / 2, width: size / 2, height: size }]}>
        <View style={[half(Math.min(deg, 180) - 180), { left: -size / 2 }]} />
      </View>
      {deg > 180 && (
        <View style={[s.arcClip, { left: 0, width: size / 2, height: size }]}>
          <View style={half(deg - 180)} />
        </View>
      )}
    </>
  );
};

export interface RingPart {
  label: string;
  count: number;
  /** What the key says instead of the bare number ("₹1,23,700"). */
  text?: string;
  color: string;
}

/** The ring itself: `arcs` run from the top to their share, the longest first. */
export const Ring = ({
  arcs,
  center,
  caption,
  low,
  size = 118,
}: {
  arcs: { key: string; color: string; share: number }[];
  center: string;
  caption?: string;
  low?: boolean;
  size?: number;
}) => (
  <View style={{ width: size, height: size }}>
    <View style={[s.arc, { width: size, height: size, borderRadius: size / 2, borderWidth: 12, borderColor: TRACK }]} />
    {arcs.map(a => (
      <Arc key={a.key} share={a.share} color={a.color} size={size} thick={12} />
    ))}
    <View style={s.ringCenter}>
      <Text style={[s.ringValue, low && s.low]}>{center}</Text>
      {!!caption && <Text style={s.ringCaption}>{caption}</Text>}
    </View>
  </View>
);

export const RingChart = ({
  parts,
  center,
  caption,
  low,
  size = 118,
}: {
  parts: RingPart[];
  center: string;
  caption: string;
  low?: boolean;
  size?: number;
}) => {
  const total = parts.reduce((n, p) => n + p.count, 0);
  // Each part is drawn from the top up to where it ends, the longest first, so
  // the ones before it lie over it.
  let sum = 0;
  const arcs = parts
    .filter(p => p.count > 0)
    .map(p => {
      sum += p.count;
      return { key: p.label, color: p.color, share: total > 0 ? sum / total : 0 };
    })
    .reverse();
  return (
    <View style={s.ringRow}>
      <Ring arcs={arcs} center={center} caption={caption} low={low} size={size} />
      <View style={s.ringKey}>
        {parts.map((p, i) => (
          <View key={p.label} style={[s.ringItem, i < parts.length - 1 && s.rowLine]}>
            <View style={[s.keyDot, { backgroundColor: p.color }]} />
            <Text style={s.ringLabel} numberOfLines={1}>
              {p.label}
            </Text>
            <Text style={s.ringCount}>{p.text ?? p.count}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

// ── Columns over time ────────────────────────────────────────────────────────
// The latest one with a figure in full teal, the others pale; each on its track.
export const ColumnChart = ({ data, height = 84 }: { data: Column[]; height?: number }) => {
  const latest = data.reduce((at, c, i) => (c.value != null ? i : at), -1);
  return (
    <View style={s.cols}>
      {data.map((c, i) => {
        const on = i === latest;
        const amount = c.value;
        const tall = `${Math.max(4, Math.min(amount ?? 0, 100))}%` as any;
        const color = c.low ? (on ? RING.bad : '#f9c3cd') : on ? SITE.teal : '#a5dbd2';
        return (
          <View key={c.key} style={s.col}>
            <Text style={[s.colValue, on && s.colOn, on && c.low && s.low]} numberOfLines={1}>
              {amount == null ? '–' : `${amount}%`}
            </Text>
            <View style={[s.colTrack, { height }]}>
              {amount != null && <View style={[s.colFill, { height: tall, backgroundColor: color }]} />}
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

// ── A line over time, with a pale fill, against a grey one ───────────────────
const STRIP = 3;

export const TrendChart = ({
  labels,
  mine,
  theirs,
  height = 96,
}: {
  labels: string[];
  mine: number[];
  /** What it is compared with: thinner and grey, no figures written. */
  theirs?: (number | null)[];
  height?: number;
}) => {
  const [width, setWidth] = useState(0);
  const pad = 22; // room over the top point for its figure
  const col = width / Math.max(labels.length, 1);
  const x = (i: number) => col * (i + 0.5);
  const y = (v: number) => pad + height - (Math.max(0, Math.min(v, 100)) / 100) * height;

  const line = (points: (number | null)[], color: string, thick: number, key: string) =>
    points.map((p, i) => {
      const q = points[i + 1];
      if (p == null || q == null) return null;
      const [x1, y1, x2, y2] = [x(i), y(p), x(i + 1), y(q)];
      const len = Math.hypot(x2 - x1, y2 - y1);
      return (
        <View
          key={`${key}${i}`}
          style={[
            s.segment,
            {
              left: (x1 + x2 - len) / 2,
              top: (y1 + y2 - thick) / 2,
              width: len,
              height: thick,
              backgroundColor: color,
              transform: [{ rotate: `${Math.atan2(y2 - y1, x2 - x1)}rad` }],
            },
          ]}
        />
      );
    });

  // The fill under the line, in thin strips that follow it. Solid, and each a
  // little over the next, so no seams show between them.
  const strips: React.ReactNode[] = [];
  if (width > 0 && mine.length > 1) {
    const end = x(mine.length - 1);
    for (let at = x(0); at < end; at += STRIP) {
      const i = Math.min(Math.floor((at - x(0)) / col), mine.length - 2);
      const top = y(mine[i]) + (y(mine[i + 1]) - y(mine[i])) * ((at - x(i)) / col);
      strips.push(
        <View
          key={at}
          style={[s.strip, { left: at, top, width: Math.min(STRIP + 1, end - at), height: Math.max(pad + height - top, 0) }]}
        />,
      );
    }
  }

  return (
    <View style={s.trend}>
      <View style={{ height: pad + height + 6 }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
        {strips}
        {[0, 50].map(v => (
          <View key={v} style={[s.grid, { top: y(v) }]} />
        ))}
        {width > 0 && (
          <>
            {!!theirs && line(theirs, '#b4c0bb', 1.5, 'c')}
            {line(mine, SITE.teal, 2.5, 'm')}
            {theirs?.map((p, i) =>
              p == null ? null : <View key={`cd${i}`} style={[s.dotSmall, { left: x(i) - 3, top: y(p) - 3 }]} />,
            )}
            {mine.map((p, i) => (
              <React.Fragment key={`md${i}`}>
                <View style={[s.dot, { left: x(i) - 5, top: y(p) - 5 }]} />
                <Text style={[s.dotValue, { left: x(i) - 24, top: y(p) - 22 }]}>{`${Math.round(p)}%`}</Text>
              </React.Fragment>
            ))}
          </>
        )}
      </View>
      <View style={s.axis}>
        {labels.map((l, i) => (
          <Text key={i} style={s.axisLabel} numberOfLines={1}>
            {l}
          </Text>
        ))}
      </View>
    </View>
  );
};

/** The key under a graph: "● You  ● Class average". */
export const GraphKey = ({ items }: { items: { label: string; color: string }[] }) => (
  <View style={s.key}>
    {items.map(it => (
      <View key={it.label} style={s.keyItem}>
        <View style={[s.keyDot, { backgroundColor: it.color }]} />
        <Text style={s.keyText}>{it.label}</Text>
      </View>
    ))}
  </View>
);
export const YOU = SITE.teal;
export const CLASS = '#b4c0bb';

// ── The last seven days ──────────────────────────────────────────────────────
export const WeekRow = ({ days }: { days: { label: string; date?: string; status: string }[] }) => {
  const today = moment().format('YYYY-MM-DD');
  return (
    <>
      <View style={s.week}>
        {days.map((d, i) => {
          const present = d.status === 'present';
          const absent = d.status === 'absent';
          const open = d.status === 'not_marked' || d.status === 'upcoming';
          const isToday = d.date === today;
          return (
            <View key={`${d.date ?? d.label}-${i}`} style={s.weekDay}>
              <Text style={[s.weekLetter, isToday && s.weekLetterToday]}>{d.label.slice(0, 1)}</Text>
              <View
                style={[s.day, present && s.dayPresent, absent && s.dayAbsent, open && s.dayOpen, isToday && s.dayToday]}
              >
                <Text style={[s.dayNum, present && s.dayNumPresent, absent && s.low]}>
                  {d.date ? moment(d.date, 'YYYY-MM-DD').format('D') : '·'}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
      <View style={s.key}>
        {(
          [
            ['Present', s.dayPresent],
            ['Absent', s.dayAbsent],
            ['Holiday', null],
            ['Not marked', s.dayOpen],
          ] as const
        ).map(([label, look]) => (
          <View key={label} style={s.keyItem}>
            <View style={[s.keyDay, look]} />
            <Text style={s.keyText}>{label}</Text>
          </View>
        ))}
      </View>
    </>
  );
};

// ── A period of the day, on a line down the card ─────────────────────────────
export const PeriodLine = ({
  start,
  end,
  title,
  meta,
  state,
  isFirst,
  isLast,
}: {
  start: string | null;
  end?: string | null;
  title: string;
  meta?: string | null;
  state: PeriodState;
  isFirst: boolean;
  isLast: boolean;
}) => {
  const done = state === 'done';
  const live = state === 'now';
  const next = state === 'next';
  return (
    <View style={[s.period, live && s.periodNow]}>
      <View style={s.periodTime}>
        <Text style={[s.periodStart, done && s.quiet, (live || next) && s.teal]}>{clock12(start) || '—'}</Text>
        {!!end && <Text style={s.periodEnd}>{clock12(end)}</Text>}
      </View>
      <View style={s.rail}>
        {!(isFirst && isLast) && <View style={[s.railLine, isFirst && s.railFirst, isLast && s.railLast]} />}
        <View style={[s.railDot, done && s.railDone, live && s.railNow, next && s.railNext]} />
      </View>
      <View style={s.periodBody}>
        <Text style={[s.rowTitle, done && s.quiet]} numberOfLines={1}>
          {title}
        </Text>
        {!!meta && (
          <Text style={s.meta} numberOfLines={1}>
            {meta}
          </Text>
        )}
      </View>
      {live ? <Tag text="Now" tone="solid" /> : next ? <Tag text="Next" tone="teal" /> : null}
    </View>
  );
};

// ── Small pieces ─────────────────────────────────────────────────────────────
export const Tag = ({ text, tone = 'grey' }: { text: string; tone?: 'solid' | 'teal' | 'red' | 'grey' }) => (
  <View style={[s.tag, tone === 'solid' && s.tagSolid, tone === 'teal' && s.tagTeal, tone === 'red' && s.tagRed]}>
    <Text
      style={[s.tagText, tone === 'solid' && s.tagTextSolid, tone === 'teal' && s.teal, tone === 'red' && s.low]}
    >
      {text}
    </Text>
  </View>
);

/** The day in a small teal block: 25 over SEP. */
export const DayBlock = ({ iso }: { iso?: string | null }) => {
  const d = iso ? moment(iso.slice(0, 10), 'YYYY-MM-DD', true) : null;
  const ok = !!d && d.isValid();
  return (
    <View style={s.dayBlock}>
      <Text style={s.dayBlockNum}>{ok ? d!.format('D') : '—'}</Text>
      {ok && <Text style={s.dayBlockMonth}>{d!.format('MMM').toUpperCase()}</Text>}
    </View>
  );
};

/** A letter on a pale teal square: a subject, a student. */
export const Letter = ({ text }: { text?: string | null }) => (
  <View style={s.letter}>
    <Text style={s.letterText}>{(text ?? '').trim().slice(0, 1).toUpperCase() || '•'}</Text>
  </View>
);

export const Arrow = () => <VectorIcon iconSet="Ionicons" iconName="chevron-forward" size={15} color={SITE.hint} />;

export const Row = ({
  lead,
  title,
  meta,
  metaLines = 1,
  trailing,
  onPress,
  isLast,
}: {
  lead?: React.ReactNode;
  title: string;
  meta?: string | null;
  metaLines?: number;
  trailing?: React.ReactNode;
  onPress?: () => void;
  isLast: boolean;
}) => (
  <TouchableOpacity
    style={[s.row, !isLast && s.rowLine]}
    activeOpacity={0.6}
    disabled={!onPress}
    onPress={onPress}
  >
    {lead}
    <View style={s.rowBody}>
      <Text style={s.rowTitle} numberOfLines={2}>
        {title}
      </Text>
      {!!meta && (
        <Text style={s.meta} numberOfLines={metaLines}>
          {meta}
        </Text>
      )}
    </View>
    {trailing}
  </TouchableOpacity>
);

/** Upcoming exams: the day each starts, how soon that is and what it is out of. */
export const ExamList = ({ exams, onPress }: { exams: DashExam[]; onPress?: (exam: DashExam) => void }) => (
  <>
    {exams.map((exam, i) => (
      <Row
        key={exam.id}
        lead={<DayBlock iso={startOf(exam)?.format('YYYY-MM-DD')} />}
        title={exam.name}
        meta={[examSoon(exam), humanize(exam.type), marksLabel(exam.total_marks)].filter(Boolean).join(' · ')}
        metaLines={2}
        trailing={exam.status === 'ongoing' ? <Tag text="Ongoing" tone="teal" /> : null}
        onPress={onPress ? () => onPress(exam) : undefined}
        isLast={i === exams.length - 1}
      />
    ))}
  </>
);

/** What is still to do, with its button. */
export const TodoCard = ({
  icon,
  title,
  text,
  action,
  onAction,
}: {
  icon: string;
  title: string;
  text: string;
  action: string;
  onAction: () => void;
}) => (
  <View style={[s.card, s.todo]}>
    <View style={s.headIcon}>
      <VectorIcon iconSet="Ionicons" iconName={icon} size={17} color={SITE.teal700} />
    </View>
    <View style={s.fill}>
      <Text style={s.rowTitle} numberOfLines={1}>
        {title}
      </Text>
      <Text style={s.meta} numberOfLines={2}>
        {text}
      </Text>
    </View>
    <TouchableOpacity style={s.button} activeOpacity={0.8} hitSlop={6} onPress={onAction}>
      <Text style={s.buttonText}>{action}</Text>
    </TouchableOpacity>
  </View>
);

/** A heading over a group of cards (the admin's long page). */
export const GroupTitle = ({ title, sub }: { title: string; sub?: string }) => (
  <View style={s.group}>
    <Text style={s.groupTitle}>{title}</Text>
    {!!sub && <Text style={s.meta}>{sub}</Text>}
  </View>
);

/** Two to four figures side by side, each on its own soft tile. */
export const Figures = ({ items }: { items: { label: string; value: string; low?: boolean }[] }) => (
  <View style={s.figures}>
    {items.map(it => (
      <View key={it.label} style={s.figure}>
        <Text style={[s.figureValue, it.low && s.low]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {it.value}
        </Text>
        <Text style={s.figureLabel} numberOfLines={1}>
          {it.label}
        </Text>
      </View>
    ))}
  </View>
);

/** A quiet button across the foot of a card. */
export const FootLink = ({ label, onPress }: { label: string; onPress?: () => void }) =>
  onPress ? (
    <TouchableOpacity style={s.foot} activeOpacity={0.7} onPress={onPress}>
      <Text style={s.actionText}>{label}</Text>
    </TouchableOpacity>
  ) : null;

// ── Loading / failing ────────────────────────────────────────────────────────
export const HomeSkeleton = () => (
  <View style={s.sk}>
    <Skeleton width="55%" height={12} />
    <View style={s.kpis}>
      {[0, 1].map(r => (
        <View key={r} style={s.kpiRow}>
          {[0, 1].map(c => (
            <View key={c} style={[s.card, s.kpi, s.skGap]}>
              <Skeleton width="65%" height={13} />
              <Skeleton width={58} height={24} />
              <Skeleton width="85%" height={11} />
            </View>
          ))}
        </View>
      ))}
    </View>
    <View style={[s.card, s.section, s.skGap, s.skCard]}>
      <Skeleton width="45%" height={16} />
      <Skeleton height={13} />
      <Skeleton width="75%" height={13} />
      <Skeleton height={13} />
    </View>
  </View>
);

export const HomeError = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <View style={s.error}>
    <View style={s.errorIcon}>
      <VectorIcon iconSet="Ionicons" iconName="cloud-offline-outline" size={26} color={SITE.teal700} />
    </View>
    <Text style={s.errorText}>{message}</Text>
    <TouchableOpacity style={s.button} activeOpacity={0.8} onPress={onRetry}>
      <Text style={s.buttonText}>Try again</Text>
    </TouchableOpacity>
  </View>
);

/** The scroll both dashboards use: their cards one under the other. */
export const homeScroll = { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 28, gap: 14 };

const s = StyleSheet.create({
  fill: { flex: 1 },
  low: { color: LOW_INK },
  teal: { color: SITE.teal700 },
  quiet: { color: SITE.hint },
  meta: { fontSize: 12.5, lineHeight: 17, color: SITE.muted },
  rowLine: { borderBottomWidth: 1, borderBottomColor: ROW_LINE },
  dateLine: { fontSize: 13, color: SITE.muted, paddingHorizontal: 2 },

  // Card
  card: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SITE.edge,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },
  section: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 8 },
  headIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  title: { fontFamily: FONT_HEADING, fontSize: 16, lineHeight: 21, fontWeight: '700', letterSpacing: -0.3, color: SITE.ink },
  sub: { marginTop: 1, fontSize: 12.5, lineHeight: 17, color: SITE.muted },
  action: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  actionText: { fontSize: 13, fontWeight: '600', color: SITE.teal700 },
  captionRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14, marginBottom: 2 },
  caption: { fontSize: 13, fontWeight: '600', color: SITE.ink },
  captionRight: { fontSize: 12.5, fontWeight: '600', color: SITE.teal700 },

  // Headline figures
  kpis: { gap: 12 },
  kpiRow: { flexDirection: 'row', gap: 12 },
  kpi: { flex: 1, padding: 14 },
  kpiHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  kpiIcon: {
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  kpiLabel: { flex: 1, fontSize: 13, fontWeight: '500', color: SITE.text },
  kpiValue: {
    marginTop: 10,
    fontFamily: FONT_HEADING,
    fontSize: 26,
    lineHeight: 33,
    fontWeight: '800',
    letterSpacing: -0.8,
    color: SITE.ink,
  },
  kpiMuted: { fontSize: 17, letterSpacing: -0.3, fontWeight: '700', color: SITE.hint },
  kpiNote: { fontSize: 12, lineHeight: 16, color: SITE.muted },
  kpiDelta: { marginTop: 3, fontSize: 11.5, fontWeight: '600', color: SITE.teal700 },
  // At the foot, so the bars of two cards side by side are level.
  kpiFoot: { flexGrow: 1, justifyContent: 'flex-end', paddingTop: 12 },

  // Bars
  barWrap: { justifyContent: 'center' },
  barBg: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: SITE.teal100 },
  barThin: { height: 5 },
  barEmpty: { backgroundColor: TRACK },
  barFill: { height: '100%', borderRadius: 4, backgroundColor: SITE.teal },
  barLow: { backgroundColor: RING.bad },
  barMark: { position: 'absolute', width: 2, height: 14, marginLeft: -1, borderRadius: 1, backgroundColor: SITE.ink },
  barRow: { paddingVertical: 12, gap: 8 },
  barLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barLabel: { flex: 1, fontSize: 14, fontWeight: '500', color: SITE.ink },
  barValue: { fontSize: 14, fontWeight: '700', color: SITE.teal700 },
  barValueEmpty: { fontWeight: '500', color: SITE.hint },

  // Ring
  arc: { position: 'absolute', top: 0, left: 0 },
  arcHalf: { borderColor: 'transparent' },
  arcClip: { position: 'absolute', top: 0, overflow: 'hidden' },
  ringRow: { flexDirection: 'row', alignItems: 'center', gap: 20, paddingVertical: 8 },
  ringCenter: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  ringValue: { fontFamily: FONT_HEADING, fontSize: 24, lineHeight: 30, fontWeight: '800', letterSpacing: -0.8, color: SITE.ink },
  ringCaption: { fontSize: 11.5, color: SITE.muted },
  ringKey: { flex: 1 },
  ringItem: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 9 },
  ringLabel: { flex: 1, fontSize: 13.5, color: SITE.text },
  ringCount: { fontFamily: FONT_HEADING, fontSize: 15, fontWeight: '700', color: SITE.ink },

  // Key
  key: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 6, paddingTop: 10, paddingBottom: 8 },
  keyItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  keyDot: { width: 9, height: 9, borderRadius: 5 },
  keyDay: { width: 11, height: 11, borderRadius: 4, backgroundColor: TRACK },
  keyText: { fontSize: 12, color: SITE.muted },

  // Columns
  cols: { flexDirection: 'row', gap: 8, paddingTop: 8, paddingBottom: 8 },
  col: { flex: 1, alignItems: 'center' },
  colValue: { marginBottom: 6, fontSize: 11, fontWeight: '500', color: SITE.muted },
  colOn: { fontWeight: '700', color: SITE.ink },
  colTrack: { width: '80%', maxWidth: 30, justifyContent: 'flex-end', borderRadius: 9, overflow: 'hidden', backgroundColor: TRACK },
  colFill: { width: '100%', borderRadius: 9 },
  colLabel: { marginTop: 7, fontSize: 11.5, color: SITE.muted },
  colSub: { fontSize: 10.5, color: SITE.hint },

  // Line
  trend: { paddingTop: 4, paddingBottom: 4 },
  grid: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: ROW_LINE },
  segment: { position: 'absolute', borderRadius: 2 },
  strip: { position: 'absolute', backgroundColor: '#ecf7f5' },
  dot: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2.5,
    borderColor: SITE.teal,
    backgroundColor: SITE.white,
  },
  dotSmall: { position: 'absolute', width: 6, height: 6, borderRadius: 3, backgroundColor: CLASS },
  dotValue: { position: 'absolute', width: 48, textAlign: 'center', fontSize: 11, fontWeight: '700', color: SITE.ink },
  axis: { flexDirection: 'row' },
  axisLabel: { flex: 1, paddingHorizontal: 3, textAlign: 'center', fontSize: 11.5, color: SITE.muted },

  // Week
  week: { flexDirection: 'row', paddingTop: 6 },
  weekDay: { flex: 1, alignItems: 'center', gap: 6 },
  weekLetter: { fontSize: 11.5, fontWeight: '500', color: SITE.muted },
  weekLetterToday: { fontWeight: '700', color: SITE.teal700 },
  day: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: TRACK },
  dayPresent: { backgroundColor: SITE.teal100 },
  dayAbsent: { backgroundColor: '#fde3e8' },
  dayOpen: { backgroundColor: SITE.white, borderWidth: 1, borderColor: SITE.edge },
  dayToday: { borderWidth: 1.5, borderColor: SITE.teal },
  dayNum: { fontSize: 13, fontWeight: '600', color: SITE.muted },
  dayNumPresent: { color: SITE.teal700 },

  // Periods
  period: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: -8, paddingHorizontal: 8, borderRadius: 14 },
  periodNow: { backgroundColor: SITE.teal50 },
  periodTime: { width: 64, paddingVertical: 12 },
  periodStart: { fontSize: 13, fontWeight: '600', color: SITE.ink },
  periodEnd: { marginTop: 2, fontSize: 11.5, color: SITE.hint },
  rail: { width: 12, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  railLine: { position: 'absolute', top: 0, bottom: 0, width: 1.5, backgroundColor: SITE.edge },
  railFirst: { top: '50%' },
  railLast: { bottom: '50%' },
  railDot: { width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: SITE.line, backgroundColor: SITE.white },
  railDone: { borderColor: '#a5dbd2', backgroundColor: '#a5dbd2' },
  railNow: { borderColor: SITE.teal, backgroundColor: SITE.teal },
  railNext: { borderColor: SITE.teal },
  periodBody: { flex: 1, gap: 2, paddingVertical: 12 },

  // Rows and small pieces
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rowBody: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 14.5, lineHeight: 20, fontWeight: '600', color: SITE.ink },
  tag: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: TRACK },
  tagSolid: { backgroundColor: SITE.teal },
  tagTeal: { backgroundColor: SITE.teal100 },
  tagRed: { backgroundColor: '#fde3e8' },
  tagText: { fontSize: 11.5, fontWeight: '600', color: SITE.muted },
  tagTextSolid: { color: SITE.white },
  dayBlock: { width: 44, paddingVertical: 6, borderRadius: 13, alignItems: 'center', backgroundColor: SITE.teal50 },
  dayBlockNum: { fontFamily: FONT_HEADING, fontSize: 17, lineHeight: 21, fontWeight: '800', color: SITE.teal700 },
  dayBlockMonth: { fontSize: 10, fontWeight: '600', letterSpacing: 0.6, color: SITE.muted },
  letter: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: SITE.teal50 },
  letterText: { fontFamily: FONT_HEADING, fontSize: 15, fontWeight: '700', color: SITE.teal700 },
  todo: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  button: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, backgroundColor: SITE.teal },
  buttonText: { fontSize: 13, fontWeight: '700', color: SITE.white },

  // Groups, figures and the foot button (admin)
  group: { gap: 2, paddingTop: 8, paddingHorizontal: 2 },
  groupTitle: { fontFamily: FONT_HEADING, fontSize: 17, lineHeight: 23, fontWeight: '800', letterSpacing: -0.4, color: SITE.ink },
  figures: { flexDirection: 'row', gap: 8, paddingTop: 10, paddingBottom: 8 },
  figure: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 10, paddingHorizontal: 6, borderRadius: 14, backgroundColor: '#f4f7f6' },
  figureValue: { fontFamily: FONT_HEADING, fontSize: 18, lineHeight: 24, fontWeight: '800', letterSpacing: -0.4, color: SITE.ink },
  figureLabel: { fontSize: 11.5, color: SITE.muted },
  foot: { marginTop: 10, marginBottom: 8, paddingVertical: 11, alignItems: 'center', borderRadius: 999, backgroundColor: SITE.teal50 },

  // Loading / failing
  sk: { ...homeScroll, paddingTop: 18 },
  skGap: { gap: 12 },
  skCard: { paddingBottom: 18 },
  error: { alignItems: 'center', gap: 14, paddingTop: 72, paddingHorizontal: 32 },
  errorIcon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: SITE.teal50 },
  errorText: { fontSize: 14, lineHeight: 20, textAlign: 'center', color: SITE.muted },
});
