import { useEffect } from "react";
import { View, ActivityIndicator, Text, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/src/auth";
import { colors, font, fontSize } from "@/src/theme";

export default function Index() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (user) router.replace("/(tabs)");
    else router.replace("/login");
  }, [user, loading, router]);

  return (
    <View style={styles.container} testID="splash-loading">
      <Text style={styles.logo}>🐾</Text>
      <Text style={styles.title}>StatPaw</Text>
      <ActivityIndicator color={colors.brandPrimary} style={{ marginTop: 16 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface },
  logo: { fontSize: 56 },
  title: { fontFamily: font.display, fontSize: fontSize["2xl"], color: colors.brandPrimary, marginTop: 8 },
});
