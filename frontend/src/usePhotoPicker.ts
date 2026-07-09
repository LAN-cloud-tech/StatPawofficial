import { useCallback } from "react";
import { Alert, Linking, Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";

// Picks an image from the library, returns a base64 data URI (or null).
// Handles permission states per the permissions contract.
export function usePhotoPicker() {
  const pick = useCallback(async (): Promise<string | null> => {
    if (Platform.OS !== "web") {
      const current = await ImagePicker.getMediaLibraryPermissionsAsync();
      let status = current.status;
      let canAskAgain = current.canAskAgain;
      if (status !== "granted") {
        if (canAskAgain) {
          const req = await ImagePicker.requestMediaLibraryPermissionsAsync();
          status = req.status;
          canAskAgain = req.canAskAgain;
        }
        if (status !== "granted") {
          Alert.alert(
            "Photo access needed",
            "Allow photo access to add a picture of your pet.",
            canAskAgain
              ? [{ text: "OK" }]
              : [
                  { text: "Cancel", style: "cancel" },
                  { text: "Open Settings", onPress: () => Linking.openSettings() },
                ]
          );
          return null;
        }
      }
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });
    if (result.canceled || !result.assets?.[0]?.base64) return null;
    return `data:image/jpeg;base64,${result.assets[0].base64}`;
  }, []);

  return { pick };
}
