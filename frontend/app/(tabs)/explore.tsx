import { useState, useEffect, useCallback } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, Modal, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { colors, font, fontSize, spacing, radius, shadow } from "@/src/theme";

type Guide = { id: string; category: string; title: string; premium: boolean; image: string; summary: string; body: string };
const CATS = ["All", "Dogs", "Cats", "Training", "Health", "Birds"];

export default function Explore() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const [guides, setGuides] = useState<Guide[]>([]);
  const [loading, setLoading] = useState(true);
  const [cat, setCat] = useState("All");
  const [selected, setSelected] = useState<Guide | null>(null);

  const load = useCallback(async () => {
    try {
      setGuides(await api.get<Guide[]>("/explore"));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const filtered = cat === "All" ? guides : guides.filter((g) => g.category === cat);

  const openGuide = (g: Guide) => {
    if (g.premium && !user?.premium) {
      router.push("/paywall");
      return;
    }
    setSelected(g);
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Text style={styles.title}>Explore</Text>
        <Text style={styles.sub}>Care guides & pet wisdom</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {CATS.map((c) => (
            <Pressable
              key={c}
              testID={`cat-chip-${c}`}
              onPress={() => setCat(c)}
              style={[styles.chip, cat === c && styles.chipActive]}
            >
              <Text style={[styles.chipText, cat === c && styles.chipTextActive]}>{c}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.brandPrimary} size="large" /></View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
          {filtered.map((g) => (
            <Pressable key={g.id} testID={`guide-${g.id}`} onPress={() => openGuide(g)} style={styles.card}>
              <Image source={{ uri: g.image }} style={styles.cardImg} contentFit="cover" />
              <LinearGradient colors={["transparent", "rgba(45,42,38,0.85)"]} style={styles.scrim} />
              {g.premium && !user?.premium && (
                <View style={styles.lockBadge}>
                  <Ionicons name="lock-closed" size={12} color="#fff" />
                  <Text style={styles.lockText}>PREMIUM</Text>
                </View>
              )}
              <View style={styles.cardText}>
                <Text style={styles.cardCat}>{g.category}</Text>
                <Text style={styles.cardTitle}>{g.title}</Text>
                <Text style={styles.cardSummary}>{g.summary}</Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}

      <Modal visible={!!selected} animationType="slide" onRequestClose={() => setSelected(null)}>
        {selected && (
          <View style={styles.modalRoot}>
            <Image source={{ uri: selected.image }} style={styles.modalImg} contentFit="cover" />
            <Pressable testID="close-guide" onPress={() => setSelected(null)} style={[styles.closeBtn, { top: insets.top + 8 }]}>
              <Ionicons name="close" size={24} color={colors.onSurface} />
            </Pressable>
            <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingBottom: 60 }}>
              <Text style={styles.modalCat}>{selected.category}</Text>
              <Text style={styles.modalTitle}>{selected.title}</Text>
              <Text style={styles.modalBody}>{selected.body}</Text>
            </ScrollView>
          </View>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { fontFamily: font.display, fontSize: fontSize["3xl"], color: colors.onSurface },
  sub: { fontFamily: font.text, fontSize: fontSize.base, color: colors.onSurfaceSecondary, marginBottom: spacing.md },
  chipRow: { gap: spacing.sm, paddingBottom: spacing.sm },
  chip: { flexShrink: 0, paddingHorizontal: spacing.md, height: 36, justifyContent: "center", borderRadius: radius.pill, backgroundColor: colors.surfaceSecondary },
  chipActive: { backgroundColor: colors.brandPrimary },
  chipText: { fontFamily: font.textMedium, fontSize: fontSize.sm, color: colors.onSurfaceSecondary },
  chipTextActive: { color: colors.onBrandPrimary },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  card: { height: 200, borderRadius: radius.lg, overflow: "hidden", ...shadow.card },
  cardImg: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  scrim: { position: "absolute", left: 0, right: 0, bottom: 0, height: "70%" },
  cardText: { position: "absolute", left: 0, right: 0, bottom: 0, padding: spacing.lg },
  cardCat: { fontFamily: font.textBold, fontSize: fontSize.sm, color: colors.brandSecondary },
  cardTitle: { fontFamily: font.display, fontSize: fontSize.xl, color: "#fff" },
  cardSummary: { fontFamily: font.text, fontSize: fontSize.base, color: "rgba(255,255,255,0.85)", marginTop: 2 },
  lockBadge: { position: "absolute", top: 12, right: 12, flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: colors.brandPrimary, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  lockText: { fontFamily: font.textBold, fontSize: 10, color: "#fff" },
  modalRoot: { flex: 1, backgroundColor: colors.surface },
  modalImg: { width: "100%", height: 260 },
  closeBtn: { position: "absolute", right: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", ...shadow.card },
  modalCat: { fontFamily: font.textBold, fontSize: fontSize.sm, color: colors.brandPrimary },
  modalTitle: { fontFamily: font.display, fontSize: fontSize["2xl"], color: colors.onSurface, marginBottom: spacing.md },
  modalBody: { fontFamily: font.text, fontSize: fontSize.lg, color: colors.onSurfaceSecondary, lineHeight: 26 },
});
