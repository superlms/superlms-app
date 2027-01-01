import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import VectorIcon from '../../components/VectorIcon';
import SavingButton from '../../components/SavingButton';
import { apiErr } from '../../utils/filePickers';
import { FONT_HEADING } from '../../utils/appFont';
import { getRating, submitRating } from '../../api/adminMoreApi';
import { AppAlert } from '../../components/AppDialog';
import { FormField } from '../homework/homeworkLook';
import { MorePage, moreStyles } from '../more/moreLook';
import { SITE } from '../more/siteLook';

/** The school's rating of the LMS: the stars, a few words, and Submit, straight on the page. */

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];
const STAR = '#F59E0B';

const AdminRateLmsScreen = ({ navigation }: any) => {
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await getRating();
      setRating(r.rating);
      setFeedback(r.feedback);
      setSubmittedAt(r.submitted_at ?? null);
    } catch {
      // first-time / no rating yet — leave blank
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const save = async () => {
    if (rating < 1) return AppAlert.alert('Rate first', 'Please tap a star to rate.');
    if (!feedback?.trim()) return AppAlert.alert('Feedback', 'Please share a few words of feedback.');
    setSaving(true);
    try {
      const r = await submitRating(rating, feedback.trim());
      setSubmittedAt(r.submitted_at ?? new Date().toISOString());
      AppAlert.alert('Thank you!', 'Your feedback has been submitted.');
    } catch (e) {
      AppAlert.alert('Error', apiErr(e, 'Could not submit rating.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <MorePage
      title="Rate LMS"
      onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('PanelHome'))}
    >
      {loading ? (
        <View style={s.loader}>
          <ActivityIndicator size="large" color={SITE.teal} />
        </View>
      ) : (
        <KeyboardAvoidingView style={moreStyles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={moreStyles.form} keyboardShouldPersistTaps="handled">
            <View style={s.head}>
              <Text style={s.title}>How is your experience?</Text>
              <Text style={s.sub}>Your feedback helps us improve the LMS for your school.</Text>
              <View style={s.stars}>
                {[1, 2, 3, 4, 5].map(n => (
                  <TouchableOpacity
                    key={n}
                    onPress={() => setRating(n)}
                    activeOpacity={0.7}
                    style={s.star}
                    accessibilityRole="button"
                    accessibilityLabel={`${n} of 5, ${LABELS[n]}`}
                    accessibilityState={{ selected: n === rating }}
                  >
                    <VectorIcon
                      iconSet="Ionicons"
                      iconName={n <= rating ? 'star' : 'star-outline'}
                      size={38}
                      color={n <= rating ? STAR : SITE.line}
                    />
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={s.label}>{rating > 0 ? LABELS[rating] : 'Tap a star to rate'}</Text>
            </View>

            <View style={s.form}>
              <FormField
                label="Feedback"
                tall
                placeholder="Tell us what you think..."
                value={feedback}
                onChangeText={setFeedback}
              />
              {!!submittedAt && (
                <Text style={moreStyles.hint}>Last submitted: {new Date(submittedAt).toLocaleString()}</Text>
              )}
              <SavingButton
                busy={saving}
                label={submittedAt ? 'Update Rating' : 'Submit Rating'}
                onPress={save}
                style={moreStyles.button}
                textStyle={moreStyles.buttonText}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </MorePage>
  );
};

export default AdminRateLmsScreen;

const s = StyleSheet.create({
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  head: { alignItems: 'center', paddingTop: 20, paddingBottom: 20 },
  title: {
    fontFamily: FONT_HEADING,
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: SITE.ink,
  },
  sub: { marginTop: 4, fontSize: 13, lineHeight: 19, textAlign: 'center', color: SITE.muted },
  stars: { flexDirection: 'row', gap: 6, marginTop: 18 },
  star: { padding: 2 },
  label: { marginTop: 8, fontSize: 14, lineHeight: 20, fontWeight: '600', color: SITE.ink },
  form: { gap: 14, paddingTop: 16, borderTopWidth: 1, borderTopColor: SITE.edge },
});
