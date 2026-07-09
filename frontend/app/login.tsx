import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator, Image } from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/src/auth";
import { colors, font, fontSize, spacing, radius, shadow } from "@/src/theme";

export default function Login() {
  const { user, signIn, loading } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) router.replace("/(tabs)");
  }, [user, router]);

  const handleSignIn = async () => {
    setBusy(true);
    try {
      await signIn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <LinearGradient colors={["#FFEBE5", "#FDFDFB"]} style={styles.container}>
      <View style={styles.hero}>
        <View style={styles.logoCircle}>
          <Text style={styles.paw}>🐾</Text>
        </View>
        <Text style={styles.title}>StatPaw</Text>
        <Text style={styles.subtitle}>
          Track feeding, walks, health & more — one loving home for all your pets.
        </Text>
      </View>

      <Image
        source={{ uri: "https://images.unsplash.com/photo-1611250282006-4484dd3fba6b?w=600&q=80" }}
        style={styles.petImage}
      />

      <View style={styles.bottom}>
        <Pressable
          testID="google-signin-button"
          onPress={handleSignIn}
          disabled={busy || loading}
          style={({ pressed }) => [styles.googleBtn, pressed && { opacity: 0.85 }]}
        >
          {busy ? (
            <ActivityIndicator color={colors.onBrandPrimary} />
          ) : (
            <>
              <Ionicons name="logo-google" size={20} color={colors.onBrandPrimary} />
              <Text style={styles.googleText}>Continue with Google</Text>
            </>
          )}
        </Pressable>
        <Pressable
          testID="phone-signin-button"
          onPress={() => router.push("/phone-login")}
          disabled={busy || loading}
          style={({ pressed }) => [styles.phoneBtn, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="call" size={20} color={colors.brandPrimary} />
          <Text style={styles.phoneText}>Continue with Phone</Text>
        </Pressable>
        <Text style={styles.terms}>By continuing you agree to care for your pets 🐶🐱</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.xl, justifyContent: "space-between", paddingTop: spacing["3xl"] * 1.5, paddingBottom: spacing["2xl"] },
  hero: { alignItems: "center", gap: spacing.md },
  logoCircle: {
    width: 96, height: 96, borderRadius: radius.pill, backgroundColor: colors.brandTertiary,
    alignItems: "center", justifyContent: "center", ...shadow.card,
  },
  paw: { fontSize: 48 },
  title: { fontFamily: font.display, fontSize: 40, color: colors.brandPrimary },
  subtitle: { fontFamily: font.text, fontSize: fontSize.lg, color: colors.onSurfaceSecondary, textAlign: "center", paddingHorizontal: spacing.lg, lineHeight: 24 },
  petImage: { width: "100%", height: 260, borderRadius: radius.lg, resizeMode: "cover" },
  bottom: { gap: spacing.md },
  googleBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm,
    backgroundColor: colors.brandPrimary, paddingVertical: spacing.lg, borderRadius: radius.pill, ...shadow.card,
  },
  googleText: { fontFamily: font.textBold, fontSize: fontSize.lg, color: colors.onBrandPrimary },
  phoneBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm,
    backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.brandPrimary,
    paddingVertical: spacing.lg, borderRadius: radius.pill,
  },
  phoneText: { fontFamily: font.textBold, fontSize: fontSize.lg, color: colors.brandPrimary },
  terms: { fontFamily: font.text, fontSize: fontSize.sm, color: colors.onSurfaceTertiary, textAlign: "center" },
});
