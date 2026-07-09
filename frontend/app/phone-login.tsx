import { useState } from "react";
import {
  View, Text, StyleSheet, TextInput, Pressable, ActivityIndicator, KeyboardAvoidingView, Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/src/auth";
import { colors, font, fontSize, spacing, radius, shadow } from "@/src/theme";

export default function PhoneLogin() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { sendOtp, verifyOtp, user } = useAuth();
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (user) {
    router.replace("/(tabs)");
  }

  const doSend = async () => {
    if (!phone.trim().startsWith("+")) {
      setError("Enter your number in international format, e.g. +14155552671");
      return;
    }
    setBusy(true); setError("");
    try {
      await sendOtp(phone.trim());
      setStep("code");
    } catch (e: any) {
      setError(e.message || "Could not send code");
    } finally {
      setBusy(false);
    }
  };

  const doVerify = async () => {
    if (code.trim().length < 4) { setError("Enter the code you received"); return; }
    setBusy(true); setError("");
    try {
      await verifyOtp(phone.trim(), code.trim(), name.trim() || undefined);
      router.replace("/(tabs)");
    } catch (e: any) {
      setError(e.message || "Invalid code");
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="phone-back" onPress={() => (step === "code" ? setStep("phone") : router.back())} hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>{step === "phone" ? "Sign in with phone" : "Enter code"}</Text>
        <View style={{ width: 26 }} />
      </View>

      <View style={styles.body}>
        <Text style={{ fontSize: 56, textAlign: "center" }}>{step === "phone" ? "📱" : "🔐"}</Text>
        {step === "phone" ? (
          <>
            <Text style={styles.hint}>We&apos;ll text you a verification code.</Text>
            <Text style={styles.label}>Your name (optional)</Text>
            <TextInput testID="phone-name-input" style={styles.input} value={name} onChangeText={setName} placeholder="Alex" placeholderTextColor={colors.onSurfaceTertiary} />
            <Text style={styles.label}>Phone number</Text>
            <TextInput
              testID="phone-number-input"
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="+14155552671"
              placeholderTextColor={colors.onSurfaceTertiary}
              keyboardType="phone-pad"
              autoFocus
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Pressable testID="send-code-button" onPress={doSend} disabled={busy} style={styles.cta}>
              {busy ? <ActivityIndicator color={colors.onBrandPrimary} /> : <Text style={styles.ctaText}>Send code</Text>}
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.hint}>Enter the 6-digit code sent to {phone}</Text>
            <TextInput
              testID="otp-input"
              style={[styles.input, styles.otpInput]}
              value={code}
              onChangeText={setCode}
              placeholder="123456"
              placeholderTextColor={colors.onSurfaceTertiary}
              keyboardType="number-pad"
              maxLength={8}
              autoFocus
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Pressable testID="verify-code-button" onPress={doVerify} disabled={busy} style={styles.cta}>
              {busy ? <ActivityIndicator color={colors.onBrandPrimary} /> : <Text style={styles.ctaText}>Verify & continue</Text>}
            </Pressable>
            <Pressable testID="resend-code" onPress={doSend} disabled={busy}>
              <Text style={styles.resend}>Resend code</Text>
            </Pressable>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerTitle: { fontFamily: font.display, fontSize: fontSize.xl, color: colors.onSurface },
  body: { padding: spacing.xl, gap: spacing.md },
  hint: { fontFamily: font.text, fontSize: fontSize.lg, color: colors.onSurfaceSecondary, textAlign: "center", marginBottom: spacing.md },
  label: { fontFamily: font.textBold, fontSize: fontSize.base, color: colors.onSurfaceSecondary },
  input: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.lg, fontFamily: font.text, fontSize: fontSize.lg, color: colors.onSurface },
  otpInput: { fontSize: 28, textAlign: "center", letterSpacing: 8, fontFamily: font.display },
  error: { fontFamily: font.textMedium, color: colors.error, fontSize: fontSize.base },
  cta: { backgroundColor: colors.brandPrimary, paddingVertical: spacing.lg, borderRadius: radius.pill, alignItems: "center", marginTop: spacing.sm, ...shadow.card },
  ctaText: { fontFamily: font.textBold, fontSize: fontSize.lg, color: colors.onBrandPrimary },
  resend: { fontFamily: font.textBold, fontSize: fontSize.base, color: colors.brandPrimary, textAlign: "center", marginTop: spacing.md },
});
