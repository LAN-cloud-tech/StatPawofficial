import { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { colors, font, fontSize, spacing, radius, shadow } from "@/src/theme";

const PERKS = [
  { icon: "infinite", title: "Unlimited Pets", desc: "Track your whole crew, no limits" },
  { icon: "paw", title: "All Species", desc: "Birds, rabbits, reptiles & more" },
  { icon: "library", title: "Exclusive Guides", desc: "Premium care & health content" },
  { icon: "mic", title: "AI Voice Logging", desc: "Log activities hands-free" },
];

export default function Paywall() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { refresh } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const purchase = async () => {
    setBusy(true); setError("");
    try {
      const origin = Platform.OS === "web" ? window.location.origin : Linking.createURL("");
      const { url, session_id } = await api.post<{ url: string; session_id: string }>("/payments/checkout", { origin_url: origin.replace(/\/$/, "") });
      if (Platform.OS === "web") {
        window.location.href = url;
        return;
      }
      const result = await WebBrowser.openAuthSessionAsync(url, Linking.createURL("payment-success"));
      void result;
      // Poll status after browser closes
      await poll(session_id);
    } catch (e: any) {
      setError(e.message || "Payment could not start");
    } finally {
      setBusy(false);
    }
  };

  const poll = async (sessionId: string) => {
    for (let i = 0; i < 6; i++) {
      try {
        const s = await api.get<{ payment_status: string; premium: boolean }>(`/payments/status/${sessionId}`);
        if (s.premium || s.payment_status === "paid") {
          await refresh();
          router.replace("/(tabs)");
          return;
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 1500));
    }
    await refresh();
  };

  return (
    <View style={styles.root}>
      <LinearGradient colors={["#FFEBE5", "#FDFDFB"]} style={{ paddingTop: insets.top + spacing.md, paddingBottom: spacing.xl }}>
        <Pressable testID="close-paywall" onPress={() => router.back()} style={styles.close} hitSlop={12}>
          <Ionicons name="close" size={26} color={colors.onSurface} />
        </Pressable>
        <View style={styles.hero}>
          <Text style={{ fontSize: 64 }}>⭐</Text>
          <Text style={styles.title}>StatPaw Premium</Text>
          <Text style={styles.subtitle}>Everything you need for a happy, healthy crew.</Text>
        </View>
      </LinearGradient>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        {PERKS.map((p) => (
          <View key={p.title} style={styles.perk}>
            <View style={styles.perkIcon}><Ionicons name={p.icon as any} size={22} color={colors.brandPrimary} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.perkTitle}>{p.title}</Text>
              <Text style={styles.perkDesc}>{p.desc}</Text>
            </View>
            <Ionicons name="checkmark-circle" size={22} color={colors.success} />
          </View>
        ))}
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <Pressable testID="purchase-button" onPress={purchase} disabled={busy} style={styles.cta}>
          {busy ? <ActivityIndicator color={colors.onBrandPrimary} /> : <Text style={styles.ctaText}>Unlock Premium · $5</Text>}
        </Pressable>
        <Text style={styles.note}>One-time payment. Secured by Stripe.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  close: { position: "absolute", right: spacing.lg, top: spacing.md, zIndex: 2 },
  hero: { alignItems: "center", gap: spacing.xs, paddingHorizontal: spacing.xl },
  title: { fontFamily: font.display, fontSize: fontSize["3xl"], color: colors.brandPrimary },
  subtitle: { fontFamily: font.text, fontSize: fontSize.lg, color: colors.onSurfaceSecondary, textAlign: "center" },
  perk: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, padding: spacing.lg },
  perkIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brandTertiary, alignItems: "center", justifyContent: "center" },
  perkTitle: { fontFamily: font.display, fontSize: fontSize.lg, color: colors.onSurface },
  perkDesc: { fontFamily: font.text, fontSize: fontSize.base, color: colors.onSurfaceSecondary },
  error: { fontFamily: font.textMedium, color: colors.error, textAlign: "center" },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border },
  cta: { backgroundColor: colors.brandPrimary, paddingVertical: spacing.lg, borderRadius: radius.pill, alignItems: "center", ...shadow.card },
  ctaText: { fontFamily: font.textBold, fontSize: fontSize.xl, color: colors.onBrandPrimary },
  note: { fontFamily: font.text, fontSize: fontSize.sm, color: colors.onSurfaceTertiary, textAlign: "center", marginTop: spacing.sm },
});
