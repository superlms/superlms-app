import React, { useState } from 'react';
import { ActivityIndicator, Image, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import VectorIcon from '../../components/VectorIcon';
import { POP_COLORS } from '../../components/popLook';

interface Props {
  visible: boolean;
  accentColor: string;
  imageUrl?: string;
  onClose: () => void;
}

/**
 * An attached image, large on a plain white page with only a close button over
 * it (user's ask of 2027-01-01), as every photo preview of the app is.
 */
const AttachmentPreviewModal = ({ visible, accentColor, imageUrl, onClose }: Props) => {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={[s.page, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
        <TouchableOpacity
          style={s.close}
          onPress={onClose}
          hitSlop={8}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <VectorIcon iconSet="Ionicons" iconName="close" size={22} color={POP_COLORS.ink} />
        </TouchableOpacity>

        {/* Each image, each time it is opened, loads afresh. */}
        {visible && <Picture key={imageUrl} url={imageUrl} color={accentColor} />}
      </View>
    </Modal>
  );
};

const Picture = ({ url, color }: { url?: string; color: string }) => {
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  if (!url || failed) {
    return (
      <View style={[s.stage, s.none]}>
        <VectorIcon iconSet="Ionicons" iconName="image-outline" size={36} color={POP_COLORS.muted} />
        <Text style={s.noneText}>{failed ? 'Could not load the image' : 'No image available'}</Text>
      </View>
    );
  }
  return (
    <View style={s.stage}>
      <Image
        source={{ uri: url }}
        style={s.image}
        resizeMode="contain"
        onLoadEnd={() => setLoading(false)}
        onError={() => setFailed(true)}
      />
      {loading && (
        <View style={s.loader}>
          <ActivityIndicator size="large" color={color} />
        </View>
      )}
    </View>
  );
};

export default AttachmentPreviewModal;

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: POP_COLORS.white },
  close: {
    alignSelf: 'flex-end',
    width: 40,
    height: 40,
    marginRight: 16,
    marginBottom: 8,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f4f7f6',
  },
  stage: { flex: 1, paddingHorizontal: 12 },
  image: { width: '100%', height: '100%' },
  loader: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  none: { alignItems: 'center', justifyContent: 'center', gap: 10 },
  noneText: { fontSize: 14, color: POP_COLORS.muted },
});
