import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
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
  /** Where the drawing sits inside its animation's canvas: [left, top, right,
   *  bottom] as fractions (measured on a phone). */
  art: [number, number, number, number];
};

// An illustration without its own background layer (a white square, a lilac
// blob, a grey shelf): on the glowing page those showed up as patches. Each
// is the bottom layer, nothing is parented to it, so the rest plays as before.
const withoutBackground = (animation: any, backgroundLayer: string) => ({
  ...animation,
  layers: animation.layers.filter((layer: any) => layer.nm !== backgroundLayer),
});

const DATA: Slide[] = [
  {
    id: '1',
    lead: 'Communication &',
    accent: 'Administration',
    desc: 'Manage announcements, policies and messages from one platform, so information flows clearly, essential details are easy to find, and students, teachers and admins stay closely engaged.',
    lottie: withoutBackground(require('../../assets/lottiefiles/onboard1.json'), 'white bg'),
    art: [0.031, 0.253, 0.91, 0.794],
  },
  {
    id: '2',
    lead: 'Complete School',
    accent: 'Management',
    desc: 'Homework, exams, results, attendance and more come together in one simple platform, built to keep every part of your school clear, efficient and running smoothly for everyone, every day.',
    lottie: withoutBackground(require('../../assets/lottiefiles/onboard2.json'), 'Bg'),
    art: [0.081, 0.135, 0.944, 0.927],
  },
  {
    id: '3',
    lead: 'Student & Teacher',
    accent: 'Management',
    desc: 'Manage students and teachers with tools for attendance, fees, homework and records, track their performance, and simplify daily admin tasks for smoother academic operations all year.',
    lottie: withoutBackground(
      require('../../assets/lottiefiles/onboard3.json'),
      'Background Complete',
    ),
    art: [0.042, 0.042, 0.972, 0.976],
  },
  {
    id: '4',
    lead: 'Unified',
    accent: 'Dashboard',
    desc: 'Reach every tool, update, analytic and setting from one central dashboard, so students, teachers and admins stay connected, organised and productive throughout the school day, wherever they are.',
    lottie: withoutBackground(require('../../assets/lottiefiles/onboard4.json'), 'White BG'),
    art: [0, 0.13, 0.998, 0.834],
  },
];

// One illustration, the same size as the others: the four animations have
// canvases of different sizes with different empty margins, so each is scaled
// by its drawing (Slide.art), not its canvas — every drawing gets the same
// area (within the box), centred in a box of the same height.
const Illustration = ({ slide, width, height }: { slide: Slide; width: number; height: number }) => {
  const { w, h } = slide.lottie;
  const [x0, y0, x1, y1] = slide.art;
  const drawW = (x1 - x0) * w;
  const drawH = (y1 - y0) * h;
  const area = (height * 1.03) ** 2;
  const k = Math.min(Math.sqrt(area / (drawW * drawH)), (width * 0.92) / drawW, height / drawH);
  return (
    <View style={[styles.art, { width, height }]}>
      <LottieView
        source={slide.lottie}
        autoPlay
        loop
        style={[
          styles.artAnim,
          {
            width: w * k,
            height: h * k,
            left: width / 2 - ((x0 + x1) / 2) * w * k,
            top: height / 2 - ((y0 + y1) / 2) * h * k,
          },
        ]}
      />
    </View>
  );
};

// The heading keeps room for two lines and the text under it for four, so every
// slide ends at the same height and the dots sit right under the line.
const TITLE_SIZE = 26;
const TITLE_BOX = Math.round(TITLE_SIZE * 1.2) * 2;
const DESC_BOX = 21 * 4;

// The four intro slides in the sign-in screens' look (../auth/authLook): a
// white page with the website's light teal and olive glows (up under the
// status bar too); near the top each slide's illustration (no background of
// its own), a heavy heading on two lines whose last word is teal and a grey
// text of four full lines; right under it the dots, which stay put while the slides
// move; and the teal Continue pill near the bottom.
const OnboardingScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const flatListRef = useRef<FlatList<Slide>>(null);
  const [index, setIndex] = useState<number>(0);

  // The illustrations' box: as tall as the screen allows.
  const illustrationHeight = Math.round(Math.min(234, Math.max(160, height * 0.28)));
  const slideHeight = illustrationHeight + 24 + TITLE_BOX + 10 + DESC_BOX;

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
    <View style={[styles.slide, { width, height: slideHeight }]}>
      <Illustration slide={item} width={width - FORM_SIDE * 2} height={illustrationHeight} />
      <View style={styles.titleBox}>
        <AuthTitle lead={item.lead} accent={item.accent} size={TITLE_SIZE} twoLines />
      </View>
      <Text style={styles.desc} numberOfLines={4} adjustsFontSizeToFit minimumFontScale={0.8}>
        {item.desc}
      </Text>
    </View>
  );

  return (
    <View style={styles.page}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <AuthGlows />

      {/* The page reaches up under the status bar (App.tsx), so the glow shows
          there; the slides start just below it. */}
      <FlatList
        ref={flatListRef}
        style={[styles.list, { marginTop: insets.top + 64, height: slideHeight }]}
        data={DATA}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        onMomentumScrollEnd={onMomentumScrollEnd}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
      />

      {/* Right under the line, and still while the slides move. */}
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

  list: { flexGrow: 0 },
  slide: { alignItems: 'center', paddingHorizontal: FORM_SIDE },
  art: { overflow: 'hidden' },
  artAnim: { position: 'absolute' },
  // Two lines' room; a one-line heading sits right above the grey line.
  titleBox: { height: TITLE_BOX, marginTop: 24, justifyContent: 'flex-end' },
  desc: {
    marginTop: 10,
    maxWidth: 330,
    fontSize: 14,
    lineHeight: 21,
    color: AUTH.muted,
    textAlign: 'center',
  },

  dots: { flexDirection: 'row', alignSelf: 'center', gap: 6, marginTop: 22 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: AUTH.line },
  dotOn: { width: 22, backgroundColor: AUTH.teal },

  // Continue, a little above the bottom.
  bottom: { marginTop: 'auto', paddingHorizontal: FORM_SIDE, paddingBottom: 56 },
});
