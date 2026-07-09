import { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TextInput, Pressable, KeyboardAvoidingView, Platform, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { usePhotoPicker } from "@/src/usePhotoPicker";
import { colors, font, fontSize, spacing, radius, shadow } from "@/src/theme";
import { SPECIES } from "@/src/petlib";

export default function AddPet() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { pick } = usePhotoPicker();
  const [species, setSpecies] = useState("Dog");
  const [photo, setPhoto] = useState<string | null>(null);
  const [form, setForm] = useState<any>({ name: "", breed: "", gender: "", age: "", weight: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (k: string, v: string) => setForm((f: any) => ({ ...f, [k]: v }));

  const choosePhoto = async () => {
    const uri = await pick();
    if (uri) setPhoto(uri);
  };

  const save = async () => {
    if (!form.name.trim()) { setError("Please enter a name"); return; }
    setSaving(true); setError("");
    try {
      await api.post("/pets", {
        name: form.name.trim(),
        species,
        photo,
        breed: form.breed || null,
        gender: form.gender || null,
        age: form.age ? parseFloat(form.age) : null,
        weight: form.weight ? parseFloat(form.weight) : null,
      });
      router.back();
    } catch (e: any) {
      if (e.status === 402) { router.replace("/paywall"); return; }
      setError(e.message || "Failed to add pet");
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="close-add-pet" onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="close" size={26} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title}>Add Pet</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Pressable testID="pet-photo-picker" onPress={choosePhoto} style={styles.photoPicker}>
          {photo ? (
            <Image source={{ uri: photo }} style={styles.photoImg} contentFit="cover" />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Ionicons name="camera" size={28} color={colors.brandPrimary} />
              <Text style={styles.photoText}>Add Photo</Text>
            </View>
          )}
        </Pressable>

        <Text style={styles.label}>Species</Text>
        <View style={styles.speciesGrid}>
          {SPECIES.map((s) => {
            const locked = !s.free && !user?.premium;
            return (
              <Pressable
                key={s.name}
                testID={`species-${s.name}`}
                onPress={() => (locked ? router.push("/paywall") : setSpecies(s.name))}
                style={[styles.speciesBtn, species === s.name && styles.speciesActive]}
              >
                <Text style={{ fontSize: 26 }}>{s.emoji}</Text>
                <Text style={[styles.speciesLabel, species === s.name && { color: colors.onBrandPrimary }]}>{s.name}</Text>
                {locked && <Ionicons name="lock-closed" size={12} color={colors.onSurfaceTertiary} style={styles.lockIcon} />}
              </Pressable>
            );
          })}
        </View>

        <Field label="Name *" value={form.name} onChange={(v) => set("name", v)} placeholder="e.g. Sparky" testID="input-name" />
        <Field label="Breed" value={form.breed} onChange={(v) => set("breed", v)} placeholder="e.g. Golden Retriever" testID="input-breed" />
        <Field label="Gender" value={form.gender} onChange={(v) => set("gender", v)} placeholder="Male / Female" testID="input-gender" />
        <View style={{ flexDirection: "row", gap: spacing.md }}>
          <View style={{ flex: 1 }}><Field label="Age (yrs)" value={form.age} onChange={(v) => set("age", v)} placeholder="2" keyboardType="numeric" testID="input-age" /></View>
          <View style={{ flex: 1 }}><Field label="Weight (kg)" value={form.weight} onChange={(v) => set("weight", v)} placeholder="12" keyboardType="numeric" testID="input-weight" /></View>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <Pressable testID="save-pet-button" onPress={save} disabled={saving} style={styles.saveBtn}>
          {saving ? <ActivityIndicator color={colors.onBrandPrimary} /> : <Text style={styles.saveText}>Add Pet 🐾</Text>}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function Field({ label, value, onChange, placeholder, keyboardType, testID }: any) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        testID={testID}
        style={styles.input}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.onSurfaceTertiary}
        keyboardType={keyboardType}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { fontFamily: font.display, fontSize: fontSize.xl, color: colors.onSurface },
  label: { fontFamily: font.textBold, fontSize: fontSize.base, color: colors.onSurfaceSecondary, marginBottom: spacing.xs },
  photoPicker: { alignSelf: "center", marginBottom: spacing.lg },
  photoImg: { width: 100, height: 100, borderRadius: 50 },
  photoPlaceholder: { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.brandTertiary, alignItems: "center", justifyContent: "center", gap: 2 },
  photoText: { fontFamily: font.textMedium, fontSize: fontSize.sm, color: colors.brandPrimary },
  speciesGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.lg },
  speciesBtn: { width: "22%", aspectRatio: 1, borderRadius: radius.md, backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center", gap: 2 },
  speciesActive: { backgroundColor: colors.brandPrimary },
  speciesLabel: { fontFamily: font.textMedium, fontSize: fontSize.sm, color: colors.onSurface },
  lockIcon: { position: "absolute", top: 6, right: 6 },
  input: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.md, fontFamily: font.text, fontSize: fontSize.lg, color: colors.onSurface },
  error: { fontFamily: font.textMedium, color: colors.error, marginTop: spacing.sm },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border },
  saveBtn: { backgroundColor: colors.brandPrimary, paddingVertical: spacing.lg, borderRadius: radius.pill, alignItems: "center", ...shadow.card },
  saveText: { fontFamily: font.textBold, fontSize: fontSize.lg, color: colors.onBrandPrimary },
});
