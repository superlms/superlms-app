/**
 * @format
 */

// Must be the very first import in the entry file (react-native-gesture-handler
// requirement) so its native module is initialized before anything else loads.
import 'react-native-gesture-handler';
import { AppRegistry } from 'react-native';
// The website's fonts on every Text and TextInput — before anything renders.
import { installAppFont } from './src/utils/appFont';
installAppFont();
import notifee, { EventType } from '@notifee/react-native';
import messaging from '@react-native-firebase/messaging';
import App from './App';
import { name as appName } from './app.json';
import {
  notificationStore,
  handleRemoteMessage,
  openNotificationTarget,
} from './src/notifications';

// Handle push messages while the app is in the background or quit. The backend
// sends data-only messages, so we render them here (inbox + custom sound) via
// the same notify() path used in the foreground.
messaging().setBackgroundMessageHandler(handleRemoteMessage);

// Handle taps/dismisses while the app is in the background or quit.
// (Required by Notifee — without it background events log a warning.)
notifee.onBackgroundEvent(async ({ type, detail }) => {
  const id = detail.notification?.id;
  if (id && type === EventType.PRESS) {
    await notificationStore.hydrate();
    await notificationStore.markRead(id);
    // Deep-link to the screen the notification points at. If the app was killed,
    // the navigator isn't ready yet — navigateToScreen queues until onReady.
    openNotificationTarget(id, detail.notification?.data);
  }
});

AppRegistry.registerComponent(appName, () => App);
