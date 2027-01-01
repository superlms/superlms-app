import React, { useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import moment from 'moment';
import VectorIcon from '../../components/VectorIcon';
import { AppDialog } from '../../components/AppDialog';
import SavingButton, { saveStateOf } from '../../components/SavingButton';
import { FONT_HEADING } from '../../utils/appFont';
import { apiErr, pickImage, pickPdf } from '../../utils/filePickers';
import { PickedFile } from '../../api/adminProfileApi';
import { AdminEvent, EventType, createEvent, updateEvent } from '../../api/adminContentApi';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { FieldName, FormField, formStyles } from '../homework/homeworkLook';
import { CARD_EDGE, SITE, SitePage } from '../more/siteLook';
import { DateSheet, OptionSheet, TimeSheet, clock12, isPdfFile, isPdfUrl, withinOneMb } from './adminFormUi';
import { DEFAULT_EVENT_COLOR, EVENT_COLORS, EVENT_TYPES } from './adminCalendarUi';

/**
 * A new event, or one being edited, as the admin panel's event form has it, in
 * the website's look: the title, a description of up to 3000 characters, its
 * kind, one of the panel's twelve colours, the day, a start and an end time
 * unless it runs all day, and an image or PDF of up to 1 MB. A new event starts
 * on the day chosen in the calendar, as a class, in blue.
 */

const TYPES = EVENT_TYPES.map(t => ({ key: t.key, label: t.label }));

/** A field that opens a sheet, its name across the top edge as on the typed ones. */
const PickField = ({
  label,
  value,
  icon,
  onPress,
}: {
  label: string;
  value: string;
  icon: string;
  onPress: () => void;
}) => (
  <View style={formStyles.wrap}>
    <TouchableOpacity
      style={[formStyles.field, !!value && formStyles.fieldOn, s.picker]}
      activeOpacity={0.7}
      onPress={() => {
        Keyboard.dismiss();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value || 'not chosen'}`}
    >
      <Text style={[s.pickerText, !value && s.pickerEmpty]} numberOfLines={1}>
        {value || 'Select'}
      </Text>
      <VectorIcon iconSet="Ionicons" iconName={icon} size={17} color={SITE.teal700} />
    </TouchableOpacity>
    <FieldName label={label} on={!!value} />
  </View>
);

/** The event's file: a tap opens the one already on it, the cross takes off a new one. */
const FileRow = ({
  pdf,
  line,
  onPress,
  onRemove,
}: {
  pdf: boolean;
  line: string;
  onPress?: () => void;
  onRemove?: () => void;
}) => (
  <TouchableOpacity style={[s.attach, s.attachOn]} activeOpacity={0.7} disabled={!onPress} onPress={onPress}>
    <View style={s.attachIcon}>
      <VectorIcon
        iconSet="Ionicons"
        iconName={pdf ? 'document-text-outline' : 'image-outline'}
        size={19}
        color={SITE.teal700}
      />
    </View>
    <View style={s.flex}>
      <Text style={s.attachTitle}>{pdf ? 'PDF' : 'Image'}</Text>
      <Text style={s.attachSub}>{line}</Text>
    </View>
    {!!onRemove && (
      <TouchableOpacity
        style={s.attachRemove}
        hitSlop={8}
        activeOpacity={0.6}
        onPress={onRemove}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${pdf ? 'PDF' : 'image'}`}
      >
        <VectorIcon iconSet="Ionicons" iconName="close" size={17} color={SITE.muted} />
      </TouchableOpacity>
    )}
  </TouchableOpacity>
);

const AdminCalendarFormScreen = ({ navigation, route }: any) => {
  const item: AdminEvent | undefined = route?.params?.item;
  const isEdit = !!item;

  const [title, setTitle] = useState(item?.title ?? '');
  const [desc, setDesc] = useState(item?.description ?? '');
  const [date, setDate] = useState<string>(item?.date ?? route?.params?.date ?? moment().format('YYYY-MM-DD'));
  const [type, setType] = useState<EventType>(
    (TYPES.find(t => t.key === item?.event_type)?.key ?? (isEdit ? 'event' : 'class')) as EventType,
  );
  const [color, setColor] = useState(item?.color || DEFAULT_EVENT_COLOR);
  const [allDay, setAllDay] = useState(item ? !!item.is_all_day : false);
  const [start, setStart] = useState(item?.start_time ?? '');
  const [end, setEnd] = useState(item?.end_time ?? '');
  const [file, setFile] = useState<PickedFile | null>(null);

  const [dateOpen, setDateOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState<'start' | 'end' | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<AdminEvent | null>(null);

  const descRef = useRef<TextInput>(null);

  const attach = async (kind: 'image' | 'pdf') => {
    setPickerOpen(false);
    const f = kind === 'image' ? await pickImage() : await pickPdf();
    if (f && withinOneMb(f)) {
      setFile(f);
      setError('');
    }
  };

  const save = async () => {
    if (!title.trim()) {
      setError('Enter a title for the event.');
      return;
    }
    if (!allDay && (!start || !end)) {
      setError(!start ? 'Pick a start time, or make it an all-day event.' : 'Pick an end time, or make it an all-day event.');
      return;
    }

    setError('');
    setSaving(true);
    const payload = {
      title: title.trim(),
      description: desc.trim() || null,
      date,
      is_all_day: allDay,
      start_time: allDay ? null : start,
      end_time: allDay ? null : end,
      event_type: type,
      color,
      attachment: file,
    };
    try {
      const res = isEdit ? await updateEvent(item!.id, payload) : await createEvent(payload);
      // The event as saved, for the page it goes back to.
      setSaved({
        ...(item ?? ({} as AdminEvent)),
        id: item?.id ?? res?.id,
        title: payload.title,
        description: payload.description,
        date,
        is_all_day: allDay,
        start_time: payload.start_time,
        end_time: payload.end_time,
        event_type: type,
        color,
        attachment: item?.attachment ?? null,
        is_completed: false,
      } as AdminEvent);
    } catch (e) {
      setError(apiErr(e, 'Could not save event.'));
    } finally {
      setSaving(false);
    }
  };

  const closeSuccess = () => {
    const done = saved;
    setSaved(null);
    if (isEdit && done) navigation.popTo('AdminCalendarDetail', { item: done });
    else navigation.goBack();
  };

  return (
    <SitePage>
      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <AttendanceHeader title={isEdit ? 'Edit Event' : 'New Event'} onBack={() => navigation.goBack()} />

        <ScrollView
          style={s.flex}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={s.card}>
            <FormField
              label="Title"
              value={title}
              style={s.titleField}
              onChangeText={t => {
                setTitle(t);
                setError('');
              }}
              placeholder="e.g. Annual Sports Day"
              maxLength={255}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => descRef.current?.focus()}
            />
            <FormField
              ref={descRef}
              label="Description"
              tall
              value={desc}
              onChangeText={setDesc}
              placeholder="Optional notes..."
              maxLength={3000}
            />
          </View>

          <View style={s.card}>
            <Text style={s.cardTitle}>Event type</Text>
            <View style={s.choices}>
              {TYPES.map(t => {
                const on = t.key === type;
                return (
                  <TouchableOpacity
                    key={t.key}
                    style={[s.choice, on && s.choiceOn]}
                    activeOpacity={0.75}
                    onPress={() => setType(t.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                  >
                    <Text style={[s.choiceText, on && s.choiceTextOn]}>{t.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={s.card}>
            <Text style={s.cardTitle}>Date and time</Text>
            <PickField
              label="Date"
              value={moment(date).format('ddd, D MMM YYYY')}
              icon="calendar-outline"
              onPress={() => setDateOpen(true)}
            />
            <View style={s.allDay}>
              <Text style={s.allDayText}>All day event</Text>
              <Switch
                value={allDay}
                onValueChange={v => {
                  setAllDay(v);
                  setError('');
                }}
                trackColor={{ true: SITE.teal, false: SITE.line }}
                thumbColor={SITE.white}
                accessibilityLabel="All day event"
              />
            </View>
            {/* Times, only when it doesn't run all day */}
            {!allDay && (
              <View style={s.times}>
                <View style={s.flex}>
                  <PickField
                    label="Start time"
                    value={start ? clock12(start) : ''}
                    icon="time-outline"
                    onPress={() => setTimeOpen('start')}
                  />
                </View>
                <View style={s.flex}>
                  <PickField
                    label="End time"
                    value={end ? clock12(end) : ''}
                    icon="time-outline"
                    onPress={() => setTimeOpen('end')}
                  />
                </View>
              </View>
            )}
          </View>

          {/* The panel's twelve colours */}
          <View style={s.card}>
            <Text style={s.cardTitle}>Colour</Text>
            <View style={s.swatches}>
              {EVENT_COLORS.map((c, i) => {
                const on = c.toLowerCase() === color.toLowerCase();
                return (
                  <View key={c} style={s.swatchCell}>
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => setColor(c)}
                      style={[s.swatchRing, on && { borderColor: c }]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      accessibilityLabel={`Colour ${i + 1}`}
                    >
                      <View style={[s.swatch, { backgroundColor: c }]}>
                        {on && <VectorIcon iconSet="Ionicons" iconName="checkmark" size={15} color={SITE.white} />}
                      </View>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          </View>

          {/* The file: the new one, or what is on the event already */}
          <View style={s.card}>
            <Text style={s.cardTitle}>Attachment</Text>
            {file ? (
              <FileRow
                pdf={isPdfFile(file)}
                line={item?.attachment ? 'Replaces the file on the event' : 'New file'}
                onRemove={() => setFile(null)}
              />
            ) : (
              !!item?.attachment && (
                <FileRow
                  pdf={isPdfUrl(item.attachment)}
                  line="Tap to view"
                  onPress={() => Linking.openURL(item.attachment!)}
                />
              )
            )}
            <TouchableOpacity
              style={s.attach}
              activeOpacity={0.7}
              onPress={() => {
                Keyboard.dismiss();
                setPickerOpen(true);
              }}
              accessibilityRole="button"
            >
              <View style={s.attachIcon}>
                <VectorIcon iconSet="Ionicons" iconName="attach-outline" size={20} color={SITE.teal700} />
              </View>
              <View style={s.flex}>
                <Text style={s.attachTitle}>
                  {file || item?.attachment ? 'Replace the file' : 'Add an attachment'}
                </Text>
                <Text style={s.attachSub}>An image or a PDF, up to 1 MB</Text>
              </View>
            </TouchableOpacity>
          </View>

          {!!error && <Text style={s.error}>{error}</Text>}

          <SavingButton
            state={saveStateOf(saving, false)}
            label={isEdit ? 'Update Event' : 'Create Event'}
            onPress={save}
            style={s.post}
            textStyle={s.postText}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <DateSheet
        visible={dateOpen}
        value={date}
        title="Event date"
        onPick={d => setDate(d)}
        onClose={() => setDateOpen(false)}
      />

      <TimeSheet
        visible={!!timeOpen}
        value={timeOpen === 'end' ? end || start : start}
        title={timeOpen === 'end' ? 'End time' : 'Start time'}
        onPick={t => {
          if (timeOpen === 'end') setEnd(t);
          else setStart(t);
          setError('');
        }}
        onClose={() => setTimeOpen(null)}
      />

      <OptionSheet
        visible={pickerOpen}
        title="Attach a file"
        options={[
          { key: 'image', label: 'Image' },
          { key: 'pdf', label: 'PDF' },
        ]}
        selected={[]}
        onPick={k => attach(k as 'image' | 'pdf')}
        onClose={() => setPickerOpen(false)}
      />

      {/* Saved */}
      <AppDialog
        visible={!!saved}
        title={isEdit ? 'Event updated' : 'Event created'}
        message={isEdit ? 'The event has been updated.' : 'The event has been added to the calendar.'}
        actions={[{ text: 'Done', onPress: closeSuccess }]}
        onRequestClose={closeSuccess}
      />
    </SitePage>
  );
};

export default AdminCalendarFormScreen;

const s = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 32, gap: 14 },
  card: {
    padding: 14,
    gap: 13,
    borderRadius: 24,
    ...CARD_EDGE,
    backgroundColor: SITE.white,
    boxShadow: '0 1px 2px rgba(12,38,32,0.04), 0 14px 30px -22px rgba(12,38,32,0.35)',
  },
  cardTitle: {
    marginLeft: 4,
    fontFamily: FONT_HEADING,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: SITE.ink,
  },
  // Long titles wrap onto more lines.
  titleField: { borderRadius: 24, lineHeight: 22 },

  // Kind
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: {
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SITE.line,
    backgroundColor: SITE.white,
  },
  choiceOn: { borderColor: SITE.teal, backgroundColor: SITE.teal },
  choiceText: { fontSize: 13.5, fontWeight: '600', color: SITE.muted },
  choiceTextOn: { color: SITE.white },

  // Colours, the chosen one ringed and ticked: six to a row
  swatches: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 },
  swatchCell: { width: '16.66%', alignItems: 'center' },
  swatchRing: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },

  // Day and times
  picker: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pickerText: { flex: 1, fontSize: 15, color: SITE.ink },
  pickerEmpty: { color: SITE.hint },
  times: { flexDirection: 'row', gap: 10 },
  allDay: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 6 },
  allDayText: { fontSize: 15, fontWeight: '500', color: SITE.ink },

  // Attachment
  attach: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 20,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: SITE.line,
    backgroundColor: SITE.white,
  },
  attachOn: { borderStyle: 'solid', borderColor: SITE.teal },
  attachIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal50,
  },
  attachTitle: { fontSize: 14, fontWeight: '600', color: SITE.ink },
  attachSub: { marginTop: 1, fontSize: 12.5, color: SITE.muted },
  attachRemove: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f4f7f6',
  },

  error: { marginLeft: 6, fontSize: 13, lineHeight: 18, color: SITE.red },

  // Post — the sign-in button
  post: {
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SITE.teal,
  },
  postText: { fontSize: 16, fontWeight: '600', color: SITE.white },
});
