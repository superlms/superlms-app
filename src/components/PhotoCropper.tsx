import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { UploadStatus } from './TransferToast';

/** The framed square, as fractions (0–1) of the upright photo's width and height. */
export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const MAX_ZOOM = 4;
const EDGE = 16;               // space either side of the circle
const SHADE = 'rgba(0,0,0,0.6)';

// Full-screen cropper for round profile photos: the photo, the circle it will
// show in, Cancel and Done — nothing else. The photo always covers the circle:
// it can be dragged and pinched, but never pulled clear of it. Nothing is cut
// on the phone — the square round the circle goes back as fractions of the
// photo and the server makes the cut, so this needs no native module.
const PhotoCropper = ({
  uri,
  width,
  height,
  busy = false,
  onCancel,
  onDone,
}: {
  uri: string | null;
  /** Upright pixel size, as the image picker reports it. */
  width?: number;
  height?: number;
  /** Saving: the photo stays put and shows it is going up. */
  busy?: boolean;
  onCancel: () => void;
  onDone: (crop: CropRect) => void;
}) => {
  const win = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [failed, setFailed] = useState(false);

  const frameSize = Math.min(win.width, win.height) - EDGE * 2;
  // The dimmed part is a ring round the circle, wide enough to pass every corner.
  const ring = Math.max(win.width, win.height);
  // The photo is first sized to just cover the frame (zoom 1).
  const cover = size ? frameSize / Math.min(size.w, size.h) : 1;
  const shownW = size ? size.w * cover : frameSize;
  const shownH = size ? size.h * cover : frameSize;

  const zoom = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const baseW = useSharedValue(shownW);
  const baseH = useSharedValue(shownH);
  const frame = useSharedValue(frameSize);

  useEffect(() => {
    zoom.value = 1;
    tx.value = 0;
    ty.value = 0;
    setFailed(false);
    if (!uri) {
      setSize(null);
    } else if (width && height) {
      setSize({ w: width, h: height });
    } else {
      setSize(null);
      Image.getSize(uri, (w, h) => setSize({ w, h }), () => setFailed(true));
    }
  }, [uri, width, height, zoom, tx, ty]);

  useEffect(() => {
    baseW.value = shownW;
    baseH.value = shownH;
    frame.value = frameSize;
    // The screen turned or the photo came: kept covering the circle.
    const limX = Math.max(0, (shownW * zoom.value - frameSize) / 2);
    const limY = Math.max(0, (shownH * zoom.value - frameSize) / 2);
    tx.value = Math.min(limX, Math.max(-limX, tx.value));
    ty.value = Math.min(limY, Math.max(-limY, ty.value));
  }, [shownW, shownH, frameSize, baseW, baseH, frame, zoom, tx, ty]);

  // Furthest the photo's centre may sit from the frame's centre at a zoom.
  const clamp = (v: number, z: number, base: number) => {
    'worklet';
    const lim = Math.max(0, (base * z - frame.value) / 2);
    return Math.min(lim, Math.max(-lim, v));
  };

  const pinch = Gesture.Pinch().enabled(!busy).onChange(e => {
    const z = Math.min(MAX_ZOOM, Math.max(1, zoom.value * e.scaleChange));
    zoom.value = z;
    tx.value = clamp(tx.value, z, baseW.value);
    ty.value = clamp(ty.value, z, baseH.value);
  });

  const pan = Gesture.Pan()
    .enabled(!busy)
    .averageTouches(true)
    .onChange(e => {
      tx.value = clamp(tx.value + e.changeX, zoom.value, baseW.value);
      ty.value = clamp(ty.value + e.changeY, zoom.value, baseH.value);
    });

  const gesture = Gesture.Simultaneous(pan, pinch);

  const photoStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: zoom.value }],
  }));

  const finish = () => {
    if (!size || busy) return;
    const w = shownW * zoom.value;
    const h = shownH * zoom.value;
    const fit = (v: number) => Math.min(1, Math.max(0, v));
    onDone({
      x: fit(((w - frameSize) / 2 - tx.value) / w),
      y: fit(((h - frameSize) / 2 - ty.value) / h),
      w: fit(frameSize / w),
      h: fit(frameSize / h),
    });
  };

  return (
    <Modal
      visible={!!uri}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => !busy && onCancel()}
    >
      <GestureHandlerRootView style={c.root}>
        <GestureDetector gesture={gesture}>
          <View style={c.stage}>
            {size && uri ? (
              <View style={{ width: frameSize, height: frameSize }}>
                <Animated.View
                  style={[
                    {
                      position: 'absolute',
                      width: shownW,
                      height: shownH,
                      left: (frameSize - shownW) / 2,
                      top: (frameSize - shownH) / 2,
                    },
                    photoStyle,
                  ]}
                >
                  <Image source={{ uri }} style={{ width: shownW, height: shownH }} />
                </Animated.View>

                {/* Dimmed outside the circle, and the circle's edge. */}
                <View
                  pointerEvents="none"
                  style={[
                    c.shade,
                    {
                      top: -ring,
                      left: -ring,
                      width: frameSize + ring * 2,
                      height: frameSize + ring * 2,
                      borderRadius: frameSize / 2 + ring,
                      borderWidth: ring,
                    },
                  ]}
                />
                <View pointerEvents="none" style={[c.ring, { borderRadius: frameSize / 2 }]} />
                {busy && <UploadStatus color="#fff" style={[c.busy, { borderRadius: frameSize / 2 }]} />}
              </View>
            ) : failed ? (
              <Text style={c.hint}>This photo could not be opened.</Text>
            ) : (
              <ActivityIndicator color="#fff" />
            )}
          </View>
        </GestureDetector>

        <View style={[c.bar, { paddingBottom: insets.bottom + 14 }]}>
          <TouchableOpacity onPress={onCancel} disabled={busy} hitSlop={10} activeOpacity={0.6}>
            <Text style={[c.cancel, busy && c.off]}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={finish} disabled={!size || busy} hitSlop={10} activeOpacity={0.6}>
            <Text style={[c.done, (!size || busy) && c.off]}>Done</Text>
          </TouchableOpacity>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
};

export default PhotoCropper;

// Always dark, whatever the app theme — a photo is judged best on black.
const c = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  hint: { fontSize: 14, color: 'rgba(255,255,255,0.75)', textAlign: 'center' },

  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },

  shade: { position: 'absolute', borderColor: SHADE },
  ring: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.9)',
  },
  busy: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },

  bar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
    backgroundColor: '#000',
    zIndex: 1,
  },
  cancel: { fontSize: 16, color: '#fff' },
  done: { fontSize: 16, fontWeight: '600', color: '#fff' },
  off: { opacity: 0.4 },
});
