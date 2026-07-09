import { View, Text, StyleSheet, ScrollView, Pressable, Image } from "react-native";
import { useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { colors, font, fontSize, spacing, radius, shadow } from "@/src/theme";

export default function Profile() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [reminderSent, setReminderSent] = useState(false);

  const sendReminder = async () => {
    try {
      await api.post("/reminders/email");
      setReminderSent(true);
      setTimeout(() => setReminderSent(false), 4000);
    } catch {}
  };

  const Row = ({ icon, label, onPress, danger, testID }: any) => (
    <Pressable testID={testID} onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={22} color={danger ? colors.error : colors.brandPrimary} />
      <Text style={[styles.rowLabel, danger && { color: colors.error }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.onSurfaceTertiary} />
    </Pressable>
  );

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ paddingTop: insets.top + spacing.lg, paddingBottom: 120, paddingHorizontal: spacing.lg }}>
      <Text style={styles.title}>Profile</Text>

      <View style={styles.userCard}>
        {user?.picture ? (
          <Image source={{ uri: user.picture }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarFallback]}><Text style={{ fontSize: 28 }}>🐾</Text></View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{user?.name || "Pet Parent"}</Text>
          <Text style={styles.email}>{user?.email || (user as any)?.phone || ""}</Text>
        </View>
        {user?.premium ? (
          <View style={styles.premiumBadge}>
            <Ionicons name="star" size={12} color={colors.onWarning} />
            <Text style={styles.premiumText}>PREMIUM</Text>
          </View>
        ) : null}
      </View>

      {!user?.premium && (
        <Pressable testID="profile-upgrade" onPress={() => router.push("/paywall")} style={styles.upsell}>
          <View>
            <Text style={styles.upsellTitle}>⭐ Upgrade to Premium</Text>
            <Text style={styles.upsellSub}>Unlimited pets · All animals · $5 once</Text>
          </View>
          <Ionicons name="arrow-forward-circle" size={30} color={colors.onBrandTertiary} />
        </Pressable>
      )}

      <View style={styles.group}>
        <Row testID="menu-reminder" icon="mail-unread" label={reminderSent ? "Reminder sent! ✓" : "Email me a care reminder"} onPress={sendReminder} />
        <Row testID="menu-sparky" icon="paw" label="Ask Sparky" onPress={() => router.push("/(tabs)/sparky")} />
        <Row testID="menu-explore" icon="compass" label="Explore Guides" onPress={() => router.push("/(tabs)/explore")} />
      </View>

      <View style={styles.group}>
        <Row testID="logout-button" icon="log-out" label="Sign Out" danger onPress={signOut} />
      </View>

      <Text style={styles.footer}>StatPaw 🐾 · Made with love for pets</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  title: { fontFamily: font.display, fontSize: fontSize["3xl"], color: colors.onSurface, marginBottom: spacing.lg },
  userCard: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.lg },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  avatarFallback: { backgroundColor: colors.brandTertiary, alignItems: "center", justifyContent: "center" },
  name: { fontFamily: font.display, fontSize: fontSize.xl, color: colors.onSurface },
  email: { fontFamily: font.text, fontSize: fontSize.base, color: colors.onSurfaceSecondary },
  premiumBadge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: colors.warning, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  premiumText: { fontFamily: font.textBold, fontSize: 10, color: colors.onWarning },
  upsell: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.brandTertiary, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.lg },
  upsellTitle: { fontFamily: font.display, fontSize: fontSize.lg, color: colors.onBrandTertiary },
  upsellSub: { fontFamily: font.text, fontSize: fontSize.sm, color: colors.onBrandTertiary },
  group: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.lg, overflow: "hidden", ...shadow.card },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.lg, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowLabel: { flex: 1, fontFamily: font.textMedium, fontSize: fontSize.lg, color: colors.onSurface },
  footer: { fontFamily: font.text, fontSize: fontSize.sm, color: colors.onSurfaceTertiary, textAlign: "center", marginTop: spacing.md },
});
