import React from 'react';
import { Image, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import VectorIcon from '../../components/VectorIcon';
import { POP_COLORS } from '../../components/popLook';

/** A profile photo large, on white, with whose it is over it. Shown while `uri` is set. */
const PhotoView = ({ uri, name, onClose }: { uri: string | null; name: string; onClose: () => void }) => {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={!!uri} animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={[s.root, { paddingBottom: insets.bottom }]}>
        <View style={[s.top, { paddingTop: insets.top + 8 }]}>
          <TouchableOpacity style={s.back} onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Back">
            <VectorIcon iconSet="Ionicons" iconName="arrow-back" size={24} color={POP_COLORS.ink} />
          </TouchableOpacity>
          <Text style={s.name} numberOfLines={1}>
            {name}
          </Text>
        </View>
        {!!uri && <Image source={{ uri }} style={s.photo} resizeMode="contain" />}
      </View>
    </Modal>
  );
};

export default PhotoView;

// White, as every photo preview of the app is.
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: POP_COLORS.white },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingBottom: 8 },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  name: { flex: 1, fontSize: 18, fontWeight: '600', color: POP_COLORS.ink },
  photo: { flex: 1, width: '100%' },
});
