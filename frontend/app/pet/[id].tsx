import { useState, useCallback } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, TextInput, ActivityIndicator, Share,
} from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { LineChart } from "react-native-gifted-charts";
import { api } from "@/src/api";
import { colors, font, fontSize, spacing, radius, shadow } from "@/src/theme";
import { Pet } from "@/src/petlib";

const TABS = ["Health", "Meds", "Vet", "Training"];
const SPECIES_IMG: Record<string, string> = {
  Dog: "https://images.unsplash.com/photo-1611250282006-4484dd3fba6b?w=800",
  Cat: "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=800",
};

export default function PetDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [pet, setPet] = useState<Pet | null>(null);
  const [tab, setTab] = useState("Health");
  const [weights, setWeights] = useState<any[]>([]);
  const [meds, setMeds] = useState<any[]>([]);
  const [appts, setAppts] = useState<any[]>([]);
  const [training, setTraining] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // inputs
  const [newWeight, setNewWeight] = useState("");
  const [medName, setMedName] = useState("");
  const [checkResult, setCheckResult] = useState<any>(null);
  const [apptTitle, setApptTitle] = useState("");
  const [skill, setSkill] = useState("");

  const load = useCallback(async () => {
    try {
      const [p, w, m, a, t] = await Promise.all([
        api.get(`/pets/${id}`), api.get(`/weights/${id}`), api.get(`/medications/${id}`),
        api.get(`/appointments/${id}`), api.get(`/training/${id}`),
      ]);
      setPet(p); setWeights(w); setMeds(m); setAppts(a); setTraining(t);
    } finally { setLoading(false); }
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const addWeight = async () => {
    if (!newWeight) return;
    await api.post("/weights", { pet_id: id, weight: parseFloat(newWeight) });
    setNewWeight(""); load();
  };
  const addMed = async () => {
    if (!medName.trim()) return;
    setCheckResult(await api.post("/medications/check", { current_meds: meds.map((m) => m.name), new_med: medName.trim() }));
    await api.post("/medications", { pet_id: id, name: medName.trim() });
    setMedName(""); load();
  };
  const delMed = async (mid: string) => { await api.del(`/medications/${mid}`); load(); };
  const addAppt = async () => {
    if (!apptTitle.trim()) return;
    await api.post("/appointments", { pet_id: id, title: apptTitle.trim(), date: Date.now() + 7 * 86400000 });
    setApptTitle(""); load();
  };
  const delAppt = async (aid: string) => { await api.del(`/appointments/${aid}`); load(); };
  const addSkill = async () => {
    if (!skill.trim()) return;
    await api.post("/training", { pet_id: id, skill: skill.trim(), level: 25 });
    setSkill(""); load();
  };
  const bumpSkill = async (t: any) => {
    await api.post("/training", { pet_id: id, skill: t.skill, level: Math.min(100, t.level + 25) });
    load();
  };

  const exportSummary = async () => {
    if (!pet) return;
    const text = `🐾 StatPaw Health Summary — ${pet.name}\n\nSpecies: ${pet.species}\nBreed: ${pet.breed || "—"}\nAge: ${pet.age || "—"}\nWeight: ${pet.weight || "—"} kg\nAllergies: ${pet.allergies || "None"}\n\nMedications:\n${meds.map((m) => `• ${m.name}`).join("\n") || "None"}\n\nUpcoming Vet Visits:\n${appts.map((a) => `• ${a.title} — ${new Date(a.date).toLocaleDateString()}`).join("\n") || "None"}`;
    try { await Share.share({ message: text, title: `${pet.name} Health Summary` }); } catch {}
  };

  const removePet = async () => { await api.del(`/pets/${id}`); router.back(); };

  if (loading || !pet) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.brandPrimary} /></View>;
  }

  const chartData = weights.map((w) => ({ value: w.weight, label: new Date(w.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }) }));

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={styles.hero}>
          <Image source={{ uri: pet.photo || SPECIES_IMG[pet.species] || SPECIES_IMG.Dog }} style={styles.heroImg} contentFit="cover" />
          <LinearGradient colors={["transparent", "rgba(45,42,38,0.9)"]} style={styles.heroScrim} />
          <Pressable testID="back-button" onPress={() => router.back()} style={[styles.iconBtn, { top: insets.top + 8, left: spacing.lg }]}>
            <Ionicons name="chevron-back" size={24} color={colors.onSurface} />
          </Pressable>
          <Pressable testID="export-button" onPress={exportSummary} style={[styles.iconBtn, { top: insets.top + 8, right: spacing.lg }]}>
            <Ionicons name="share-outline" size={22} color={colors.onSurface} />
          </Pressable>
          <View style={styles.heroText}>
            <Text style={styles.petName}>{pet.name}</Text>
            <View style={styles.chips}>
              <View style={styles.chip}><Text style={styles.chipText}>{pet.breed || pet.species}</Text></View>
              {pet.age ? <View style={styles.chip}><Text style={styles.chipText}>{pet.age}y</Text></View> : null}
              {pet.gender ? <View style={styles.chip}><Text style={styles.chipText}>{pet.gender}</Text></View> : null}
            </View>
          </View>
        </View>

        {/* Vital stats */}
        <View style={styles.vitals}>
          <Vital label="Weight" value={pet.weight ? `${pet.weight}kg` : "—"} icon="fitness" />
          <Vital label="Microchip" value={pet.microchip ? "Yes" : "—"} icon="hardware-chip" />
          <Vital label="Meds" value={String(meds.length)} icon="medkit" />
        </View>

        {/* Tabs */}
        <View style={styles.tabBar}>
          {TABS.map((t) => (
            <Pressable key={t} testID={`tab-${t}`} onPress={() => setTab(t)} style={[styles.tabBtn, tab === t && styles.tabActive]}>
              <Text style={[styles.tabText, tab === t && { color: colors.onBrandPrimary }]}>{t}</Text>
            </Pressable>
          ))}
        </View>

        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          {tab === "Health" && (
            <>
              <Text style={styles.sectionTitle}>Weight Trend</Text>
              <View style={styles.card}>
                {chartData.length >= 2 ? (
                  <LineChart data={chartData} color={colors.brandPrimary} thickness={3} curved
                    hideRules dataPointsColor={colors.brandPrimary} yAxisTextStyle={{ color: colors.onSurfaceTertiary }}
                    xAxisLabelTextStyle={{ color: colors.onSurfaceTertiary, fontSize: 9 }} height={140}
                    initialSpacing={20} noOfSections={4} />
                ) : (
                  <Text style={styles.muted}>Log at least 2 weights to see a trend.</Text>
                )}
                <View style={styles.inlineRow}>
                  <TextInput testID="weight-input" style={styles.inlineInput} value={newWeight} onChangeText={setNewWeight} placeholder="Weight (kg)" placeholderTextColor={colors.onSurfaceTertiary} keyboardType="numeric" />
                  <Pressable testID="add-weight" onPress={addWeight} style={styles.addBtn}><Text style={styles.addBtnText}>Add</Text></Pressable>
                </View>
              </View>
            </>
          )}

          {tab === "Meds" && (
            <>
              <Text style={styles.sectionTitle}>Medications & Interaction Checker</Text>
              <View style={styles.card}>
                <View style={styles.inlineRow}>
                  <TextInput testID="med-input" style={styles.inlineInput} value={medName} onChangeText={setMedName} placeholder="Add & check medication" placeholderTextColor={colors.onSurfaceTertiary} />
                  <Pressable testID="add-med" onPress={addMed} style={styles.addBtn}><Text style={styles.addBtnText}>Check</Text></Pressable>
                </View>
                {checkResult && (
                  <View testID="interaction-result" style={[styles.resultBox, { backgroundColor: checkResult.severity === "danger" ? "#FFE5E6" : checkResult.severity === "caution" ? "#FFF4D6" : "#E4F8EF" }]}>
                    <Text style={[styles.resultMsg, { color: checkResult.severity === "danger" ? colors.error : checkResult.severity === "caution" ? colors.onWarning : "#1B7A50" }]}>
                      {checkResult.severity === "danger" ? "⛔ " : checkResult.severity === "caution" ? "⚠️ " : "✅ "}{checkResult.message}
                    </Text>
                    {checkResult.details ? <Text style={styles.resultDetail}>{checkResult.details}</Text> : null}
                  </View>
                )}
                {meds.map((m) => (
                  <View key={m.id} style={styles.listItem}>
                    <Text style={styles.listText}>💊 {m.name}</Text>
                    <Pressable testID={`del-med-${m.id}`} onPress={() => delMed(m.id)} hitSlop={10}><Ionicons name="trash-outline" size={18} color={colors.error} /></Pressable>
                  </View>
                ))}
                {meds.length === 0 && <Text style={styles.muted}>No medications yet.</Text>}
              </View>
            </>
          )}

          {tab === "Vet" && (
            <>
              <Text style={styles.sectionTitle}>Appointments</Text>
              <View style={styles.card}>
                <View style={styles.inlineRow}>
                  <TextInput testID="appt-input" style={styles.inlineInput} value={apptTitle} onChangeText={setApptTitle} placeholder="e.g. Annual checkup" placeholderTextColor={colors.onSurfaceTertiary} />
                  <Pressable testID="add-appt" onPress={addAppt} style={styles.addBtn}><Text style={styles.addBtnText}>Add</Text></Pressable>
                </View>
                {appts.map((a) => (
                  <View key={a.id} style={styles.listItem}>
                    <Text style={styles.listText}>🩺 {a.title} · {new Date(a.date).toLocaleDateString()}</Text>
                    <Pressable testID={`del-appt-${a.id}`} onPress={() => delAppt(a.id)} hitSlop={10}><Ionicons name="trash-outline" size={18} color={colors.error} /></Pressable>
                  </View>
                ))}
                {appts.length === 0 && <Text style={styles.muted}>No appointments scheduled.</Text>}
              </View>
            </>
          )}

          {tab === "Training" && (
            <>
              <Text style={styles.sectionTitle}>Training Progress</Text>
              <View style={styles.card}>
                <View style={styles.inlineRow}>
                  <TextInput testID="skill-input" style={styles.inlineInput} value={skill} onChangeText={setSkill} placeholder="e.g. Sit, Stay, Fetch" placeholderTextColor={colors.onSurfaceTertiary} />
                  <Pressable testID="add-skill" onPress={addSkill} style={styles.addBtn}><Text style={styles.addBtnText}>Add</Text></Pressable>
                </View>
                {training.map((t) => (
                  <Pressable key={t.id} testID={`skill-${t.id}`} onPress={() => bumpSkill(t)} style={styles.skillItem}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.listText}>🎓 {t.skill}</Text>
                      <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${t.level}%` }]} /></View>
                    </View>
                    <Text style={styles.skillPct}>{t.level}%</Text>
                  </Pressable>
                ))}
                {training.length === 0 && <Text style={styles.muted}>Add a skill and tap to level it up!</Text>}
              </View>
            </>
          )}

          <Pressable testID="delete-pet" onPress={removePet} style={styles.deleteBtn}>
            <Ionicons name="trash-outline" size={18} color={colors.error} />
            <Text style={styles.deleteText}>Delete {pet.name}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

function Vital({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <View style={styles.vital}>
      <Ionicons name={icon as any} size={18} color={colors.brandPrimary} />
      <Text style={styles.vitalValue}>{value}</Text>
      <Text style={styles.vitalLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface },
  hero: { height: 300 },
  heroImg: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  heroScrim: { position: "absolute", left: 0, right: 0, bottom: 0, height: "60%" },
  iconBtn: { position: "absolute", width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", ...shadow.card },
  heroText: { position: "absolute", left: spacing.lg, bottom: spacing.lg },
  petName: { fontFamily: font.display, fontSize: 34, color: "#fff" },
  chips: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  chip: { backgroundColor: "rgba(255,255,255,0.25)", paddingHorizontal: spacing.md, paddingVertical: 4, borderRadius: radius.pill },
  chipText: { fontFamily: font.textMedium, fontSize: fontSize.sm, color: "#fff" },
  vitals: { flexDirection: "row", gap: spacing.sm, padding: spacing.lg },
  vital: { flex: 1, backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, padding: spacing.md, alignItems: "center", gap: 2 },
  vitalValue: { fontFamily: font.display, fontSize: fontSize.lg, color: colors.onSurface },
  vitalLabel: { fontFamily: font.text, fontSize: fontSize.sm, color: colors.onSurfaceTertiary },
  tabBar: { flexDirection: "row", gap: spacing.xs, marginHorizontal: spacing.lg, backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, padding: 4 },
  tabBtn: { flex: 1, paddingVertical: spacing.sm, alignItems: "center", borderRadius: radius.sm },
  tabActive: { backgroundColor: colors.brandPrimary },
  tabText: { fontFamily: font.textBold, fontSize: fontSize.base, color: colors.onSurfaceSecondary },
  sectionTitle: { fontFamily: font.display, fontSize: fontSize.lg, color: colors.onSurface },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, ...shadow.card },
  muted: { fontFamily: font.text, fontSize: fontSize.base, color: colors.onSurfaceTertiary, textAlign: "center", paddingVertical: spacing.sm },
  inlineRow: { flexDirection: "row", gap: spacing.sm },
  inlineInput: { flex: 1, backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.md, fontFamily: font.text, fontSize: fontSize.base, color: colors.onSurface },
  addBtn: { backgroundColor: colors.brandPrimary, paddingHorizontal: spacing.lg, justifyContent: "center", borderRadius: radius.md },
  addBtnText: { fontFamily: font.textBold, fontSize: fontSize.base, color: colors.onBrandPrimary },
  resultBox: { borderRadius: radius.md, padding: spacing.md, gap: 4 },
  resultMsg: { fontFamily: font.textBold, fontSize: fontSize.base },
  resultDetail: { fontFamily: font.text, fontSize: fontSize.sm, color: colors.onSurfaceSecondary },
  listItem: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  listText: { fontFamily: font.textMedium, fontSize: fontSize.base, color: colors.onSurface },
  skillItem: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm },
  progressTrack: { height: 8, backgroundColor: colors.surfaceTertiary, borderRadius: 4, marginTop: 6, overflow: "hidden" },
  progressFill: { height: 8, backgroundColor: colors.success, borderRadius: 4 },
  skillPct: { fontFamily: font.textBold, fontSize: fontSize.base, color: colors.success },
  deleteBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, paddingVertical: spacing.md, marginTop: spacing.sm },
  deleteText: { fontFamily: font.textBold, fontSize: fontSize.base, color: colors.error },
});
