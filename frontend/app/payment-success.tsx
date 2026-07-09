import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { colors, font, fontSize, spacing } from "@/src/theme";

export default function PaymentSuccess() {
  const router = useRouter();
  const { session_id } = useLocalSearchParams<{ session_id: string }>();
  const { refresh } = useAuth();
  const [status, setStatus] = useState<"checking" | "done" | "error">("checking");

  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      if (!session_id) { setStatus("error"); return; }
      for (let i = 0; i < 8 && !cancelled; i++) {
        try {
          const s = await api.get<{ payment_status: string; premium: boolean }>(`/payments/status/${session_id}`);
          if (s.premium || s.payment_status === "paid") {
            await refresh();
            setStatus("done");
            setTimeout(() => router.replace("/(tabs)"), 1500);
            return;
          }
        } catch {}
        await new Promise((r) => setTimeout(r, 1500));
      }
      if (!cancelled) setStatus("error");
    };
    poll();
    return () => { cancelled = true; };
  }, [session_id, refresh, router]);

  return (
    <View style={styles.root}>
      {status === "checking" && <><ActivityIndicator size="large" color={colors.brandPrimary} /><Text style={styles.text}>Confirming your payment...</Text></>}
      {status === "done" && <><Ionicons name="checkmark-circle" size={72} color={colors.success} /><Text style={styles.text}>Welcome to Premium! 🎉</Text></>}
      {status === "error" && <><Ionicons name="time" size={64} color={colors.warning} /><Text style={styles.text}>Payment is processing. Check back shortly.</Text></>}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface, gap: spacing.md, padding: spacing.xl },
  text: { fontFamily: font.display, fontSize: fontSize.xl, color: colors.onSurface, textAlign: "center" },
});
