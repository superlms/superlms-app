import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, Switch } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import AppRefreshControl from '../../components/AppRefreshControl';
import { useRefresh } from '../../hooks/useRefresh';
import { Biometrics } from '../../utils/biometrics';
import { AppAlert } from '../../components/AppDialog';
import { AttendanceHeader } from '../attendance/attendanceLook';
import { SITE, SitePage } from '../more/siteLook';
import { SettingGroup, SettingRow, SettingsSkeleton, settingStyles } from './settingLook';
// The same key the notification display checks before showing a banner.
import { NOTIFICATIONS_ENABLED_KEY as NOTIFICATIONS_KEY } from '../../notifications/service';

/**
 * Settings (student, teacher and admin), listed as Notifications are: rows
 * straight on the page under small headings, a line between them, each with a
 * Switch (toggles) or an arrow (sub-screens) at its end.
 */

// One teal for every switch.
const SWITCH_COLORS = {
  trackColor: { false: SITE.line, true: SITE.teal },
  thumbColor: SITE.white,
  ios_backgroundColor: SITE.line,
};

const SettingsScreen = () => {
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);

  // ── Biometric unlock ────────────────────────────────────────────────────────
  const [bioEnabled, setBioEnabled] = useState(false);
  const [bioAvailable, setBioAvailable] = useState(true);
  const [bioBusy, setBioBusy] = useState(false);
  // The position the user just flipped the switch to, held while the system
  // prompt confirms it — so the switch stays where they put it instead of
  // snapping back before the prompt appears. Cleared once it is settled.
  const [bioPending, setBioPending] = useState<boolean | null>(null);

  // ── Notifications (local toggle for now, persisted in AsyncStorage) ─────────
  const [notifEnabled, setNotifEnabled] = useState(true);

  // Read the current settings off the device; the skeleton shows meanwhile, on
  // opening and while pulling to refresh.
  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const [bio, sensor, notif] = await Promise.all([
        Biometrics.isEnabled(),
        Biometrics.check(),
        AsyncStorage.getItem(NOTIFICATIONS_KEY),
      ]);
      setBioEnabled(bio);
      setBioAvailable(sensor.available);
      // Default ON when the user has never toggled it.
      setNotifEnabled(notif === null ? true : notif === '1');
    } catch (e: any) {
      console.log('[Settings] Could not read settings:', e?.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const { refreshing, onRefresh } = useRefresh(loadSettings);

  const onBioToggle = async (next: boolean) => {
    if (bioBusy) return;
    setBioBusy(true);
    setBioPending(next);
    try {
      if (next) {
        const { available } = await Biometrics.check();
        if (!available) {
          setBioAvailable(false);
          AppAlert.alert(
            'Biometric unavailable',
            'No fingerprint, face or screen lock is set up on this device. Add one in your phone settings first.',
          );
          return;
        }
        const success = await Biometrics.authenticate('Confirm to enable biometric unlock');
        if (success) {
          await Biometrics.setEnabled(true);
          setBioEnabled(true);
        }
      } else {
        const success = await Biometrics.authenticate('Confirm to disable biometric unlock');
        if (success) {
          await Biometrics.setEnabled(false);
          setBioEnabled(false);
        }
      }
    } finally {
      // Cancelled or failed: the switch goes back to what is saved.
      setBioPending(null);
      setBioBusy(false);
    }
  };

  const onNotifToggle = async (next: boolean) => {
    setNotifEnabled(next);
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, next ? '1' : '0');
  };

  return (
    <SitePage>
      <AttendanceHeader title="Settings" onBack={() => navigation.goBack()} />

      {loading ? (
        <SettingsSkeleton />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={settingStyles.list}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <SettingGroup title="Alerts">
            <SettingRow
              icon="notifications-outline"
              title="Notifications"
              description="Homework & exam alerts"
              first
              trailing={
                <Switch
                  value={notifEnabled}
                  onValueChange={onNotifToggle}
                  accessibilityLabel="Notifications"
                  {...SWITCH_COLORS}
                />
              }
            />
          </SettingGroup>

          <SettingGroup title="Security">
            <SettingRow
              icon="finger-print-outline"
              title="Biometric Unlock"
              description={bioAvailable ? 'Fingerprint or face' : 'Not set up on this phone'}
              first
              trailing={
                <Switch
                  value={bioPending ?? bioEnabled}
                  onValueChange={onBioToggle}
                  disabled={!bioAvailable && !bioEnabled}
                  accessibilityLabel="Biometric Unlock"
                  {...SWITCH_COLORS}
                />
              }
            />
            <SettingRow
              icon="lock-closed-outline"
              title="Change Password"
              description="Update your password"
              onPress={() => navigation.navigate('ChangePassword')}
            />
          </SettingGroup>
        </ScrollView>
      )}
    </SitePage>
  );
};

export default SettingsScreen;
