import React from 'react';
import { Image, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import VectorIcon from '../../components/VectorIcon';

/** A profile photo large, on black, with whose it is over it. Shown while `uri` is set. */
const PhotoView = ({ uri, name, onClose }: { uri: string | null; name: string; onClose: () => void }) => {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={!!uri} animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={[s.root, { paddingBottom: insets.bottom }]}>
        <View style={[s.top, { paddingTop: insets.top + 8 }]}>
          <TouchableOpacity style={s.back} onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Back">
            <VectorIcon iconSet="Ionicons" iconName="arrow-back" size={24} color="#fff" />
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

// Always dark, whatever the app theme — a photo is judged best on black.
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingBottom: 8 },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  name: { flex: 1, fontSize: 18, fontWeight: '600', color: '#fff' },
  photo: { flex: 1, width: '100%' },
});
