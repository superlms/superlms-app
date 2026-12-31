import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import moment from 'moment';
import VectorIcon from '../../components/VectorIcon';
import { FONT_HEADING } from '../../utils/appFont';
import { SITE } from '../more/siteLook';
import { MonthGrid } from '../calendar/calendarUi';
import { EDIT_WINDOW_DAYS } from './markAttendanceData';

interface Props {
  visible: boolean;
  selected: string; // YYYY-MM-DD
  minDate: string; // the session's 1 April
  maxDate: string; // today
  onClose: () => void;
  onSelect: (date: string) => void;
}

// ‹ or ›, pale once there is no month that way.
const Arrow = ({ icon, label, on, onPress }: { icon: string; label: string; on: boolean; onPress: () => void }) => (
  <TouchableOpacity
    style={[s.arrow, !on && s.arrowOff]}
    activeOpacity={0.6}
    hitSlop={6}
    disabled={!on}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={label}
  >
    <VectorIcon iconSet="Ionicons" iconName={icon} size={17} color={SITE.teal700} />
  </TouchableOpacity>
);

const NO_MARKS: Record<string, boolean> = {};

/**
 * The day to mark, as a month calendar in a bottom sheet: any day from the
 * start of the session up to today. A Sunday can be picked — the screen then
 * says it is already a holiday. Tapping a day applies it and closes.
 */
const AttendanceDateSheet = ({ visible, selected, minDate, maxDate, onClose, onSelect }: Props) => {
  const insets = useSafeAreaInsets();
  const [month, setMonth] = useState(() => moment(selected).startOf('month'));

  // Opens on the chosen day's month every time.
  useEffect(() => {
    if (visible) setMonth(moment(selected).startOf('month'));
  }, [visible, selected]);

  const canPrev = month.isAfter(moment(minDate).startOf('month'));
  const canNext = month.isBefore(moment(maxDate).startOf('month'));

  const pick = (date: string) => {
    onSelect(date);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={s.overlay}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />

        <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 12) + 12 }]}>
          <View style={s.handle} />
          <View style={s.head}>
            <View style={s.headText}>
              <Text style={s.kicker}>SELECT DATE</Text>
              <Text style={s.title}>{month.format('MMMM YYYY')}</Text>
            </View>
            <Arrow
              icon="chevron-back"
              label="Previous month"
              on={canPrev}
              onPress={() => setMonth(m => m.clone().subtract(1, 'month'))}
            />
            <Arrow
              icon="chevron-forward"
              label="Next month"
              on={canNext}
              onPress={() => setMonth(m => m.clone().add(1, 'month'))}
            />
          </View>

          <View style={s.grid}>
            <MonthGrid
              month={month}
              selected={selected}
              marked={NO_MARKS}
              onSelectDate={pick}
              disabledDate={d => d < minDate || d > maxDate}
              accent={SITE.teal}
            />
          </View>

          <Text style={s.note}>
            From {moment(minDate).format('D MMM YYYY')} to today. Sundays are holidays.
            Attendance is marked or edited up to {EDIT_WINDOW_DAYS} days back.
          </Text>
        </View>
      </View>
    </Modal>
  );
};

export default AttendanceDateSheet;

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(12,38,32,0.3)' },
  sheet: { backgroundColor: SITE.white, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingTop: 10 },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: SITE.line, marginBottom: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, marginBottom: 10 },
  headText: { flex: 1 },
  kicker: { fontSize: 11, fontWeight: '600', letterSpacing: 0.8, color: SITE.muted },
  title: { fontFamily: FONT_HEADING, fontSize: 19, fontWeight: '800', letterSpacing: -0.5, color: SITE.ink },
  arrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  arrowOff: { opacity: 0.35 },
  grid: { paddingHorizontal: 20 },
  note: { paddingHorizontal: 20, paddingTop: 10, fontSize: 12, lineHeight: 17, color: SITE.muted },
});
