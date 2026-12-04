import * as ImagePicker from 'expo-image-picker';
import { Alert, Platform } from 'react-native';

export interface PickedDocument {
  uri: string;
  base64?: string | null;
  dataUri: string;
  mimeType: string;
  fileName: string;
}

function toDataUri(a: ImagePicker.ImagePickerAsset): PickedDocument {
  const mimeType = a.mimeType || 'image/jpeg';
  const dataUri = a.base64 ? `data:${mimeType};base64,${a.base64}` : a.uri;
  return {
    uri: a.uri,
    base64: a.base64,
    dataUri,
    mimeType,
    fileName: a.fileName || `guest_id_${Date.now()}.jpg`,
  };
}

export const uploadService = {
  async pickGuestIdPhoto(fromCamera = false): Promise<PickedDocument | null> {
    try {
      if (fromCamera && Platform.OS !== 'web') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Camera Permission Required', 'Allow camera permission to capture guest ID.');
          return null;
        }
        const res = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.72,
          base64: true,
        });
        if (res.canceled || !res.assets?.[0]) return null;
        return toDataUri(res.assets[0]);
      }

      if (Platform.OS !== 'web') {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Photo Permission Required', 'Allow media library access to attach guest ID.');
          return null;
        }
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.72,
        base64: true,
      });
      if (res.canceled || !res.assets?.[0]) return null;
      return toDataUri(res.assets[0]);
    } catch {
      Alert.alert('Upload Failed', 'Unable to pick document image right now.');
      return null;
    }
  },
  async captureIdFromCamera(): Promise<PickedDocument | null> {
    return uploadService.pickGuestIdPhoto(true);
  },
  async pickIdFromLibrary(): Promise<PickedDocument | null> {
    return uploadService.pickGuestIdPhoto(false);
  },
};
