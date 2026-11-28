import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  Image,
  ListRenderItem,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StatusBar,
  useWindowDimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LottieView from 'lottie-react-native';
import { Storage } from '../../utils/storage';
import { AUTH, AuthButton, AuthGlows, AuthTitle, FORM_SIDE } from '../auth/authLook';

type Slide = {
  id: string;
  /** The heading: its last word is teal, as on the sign-in screens. */
  lead: string;
  accent: string;
  desc: string;
  lottie: any;
};

const DATA: Slide[] = [
  {
    id: '1',
    lead: 'Communication &',
    accent: 'Administration',
    desc: 'Announcements, policies and messages for students, teachers and admins in one place.',
    lottie: require('../../assets/lottiefiles/onboard1.json'),
  },
  {
    id: '2',
    lead: 'All-in-One Academic',
    accent: 'Hub',
    desc: 'Homework, exams, results and attendance together in one simple platform.',
    lottie: require('../../assets/lottiefiles/onboard2.json'),
  },
  {
    id: '3',
    lead: 'Student & Teacher',
    accent: 'Management',
    desc: 'Attendance, fees, homework and records for students and teachers, made easy.',
    lottie: require('../../assets/lottiefiles/onboard3.json'),
  },
  {
    id: '4',
    lead: 'Unified',
    accent: 'Dashboard',
    desc: 'All your tools, updates and analytics in one dashboard, always up to date.',
    lottie: require('../../assets/lottiefiles/onboard4.json'),
  },
];

// The four intro slides in the sign-in screens' look (../auth/authLook):
// a white page with the website's light teal and olive glows (up under the
// status bar too), the logo on top, then each slide's illustration, a heavy
// heading whose last word is teal and a quiet grey line of two lines at most,
// the dots (teal for this one) and the teal Continue pill.
const OnboardingScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const flatListRef = useRef<FlatList<Slide>>(null);
  const [index, setIndex] = useState<number>(0);

  // Sync index on manual swipe
  const onMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const newIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    setIndex(newIndex);
  };

  const goToSlide = (target: number) => {
    flatListRef.current?.scrollToIndex({ index: target, animated: true });
    setIndex(target);
  };

  // The slides move on by themselves, round and round.
  useEffect(() => {
    const interval = setInterval(() => {
      goToSlide(index < DATA.length - 1 ? index + 1 : 0);
    }, 2000);
    return () => clearInterval(interval);
  }, [index]);

  const renderItem: ListRenderItem<Slide> = ({ item }) => (
    <View style={[styles.slide, { width }]}>
      <LottieView
        source={item.lottie}
        autoPlay
        loop
        style={[styles.illustration, { width: width * 0.74 }]}
      />
      <AuthTitle lead={item.lead} accent={item.accent} size={26} />
      <Text style={styles.desc} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}>
        {item.desc}
      </Text>
    </View>
  );

  return (
    <View style={styles.page}>
      <StatusBar barStyle="dark-content" backgroundColor={AUTH.white} translucent />
      <AuthGlows />

      {/* The page reaches up under the status bar (App.tsx), so the glow shows there. */}
      <View style={[styles.top, { paddingTop: insets.top + 28 }]}>
        <Image source={require('../../assets/logo.png')} style={styles.logo} />
      </View>

      <FlatList
        ref={flatListRef}
        style={styles.list}
        data={DATA}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        onMomentumScrollEnd={onMomentumScrollEnd}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
      />

      <View style={styles.dots}>
        {DATA.map((_, i) => (
          <View key={i} style={[styles.dot, i === index && styles.dotOn]} />
        ))}
      </View>

      <View style={styles.bottom}>
        <AuthButton
          title="Continue"
          onPress={async () => {
            await Storage.setOnboardingSeen();
            navigation.replace('Login');
          }}
        />
      </View>
    </View>
  );
};

export default OnboardingScreen;

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: AUTH.white, overflow: 'hidden' },

  top: { alignItems: 'center' },
  logo: { width: 60, height: 60, resizeMode: 'contain' },

  list: { flex: 1 },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: FORM_SIDE,
  },
  illustration: { height: 280, marginBottom: 26 },
  desc: {
    marginTop: 12,
    maxWidth: 330,
    fontSize: 14,
    lineHeight: 21,
    color: AUTH.muted,
    textAlign: 'center',
  },

  dots: { flexDirection: 'row', alignSelf: 'center', gap: 6, paddingVertical: 18 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: AUTH.line },
  dotOn: { width: 22, backgroundColor: AUTH.teal },

  bottom: { paddingHorizontal: FORM_SIDE, paddingBottom: 28 },
});
