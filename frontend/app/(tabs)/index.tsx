import { useState, useCallback, useRef } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, RefreshControl, ActivityIndicator,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth";
import { colors, font, fontSize, spacing, radius, shadow } from "@/src/theme";
import { ACTIVITIES, timeAgo, isOverdue, Pet } from "@/src/petlib";

export default function Home() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const scrollRef = useRef<ScrollView>(null);
  const petPositions = useRef<Record<string, number>>({});
  const [pets, setPets] = useState<Pet[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setError("");
      const [data, s] = await Promise.all([api.get<Pet[]>("/pets"), api.get("/stats").catch(() => null)]);
      setPets(data);
      setStats(s);
    } catch (e: any) {
      setError(e.message || "Failed to load");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const logActivity = async (pet: Pet, activity: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const field = ACTIVITIES.find((a) => a.key === activity)?.field;
    setPets((prev) =>
      prev.map((p) => (p.id === pet.id && field ? { ...p, [field]: Date.now() } : p))
    );
    try {
      await api.post("/activities", { pet_id: pet.id, activity });
      api.get("/stats").then(setStats).catch(() => {});
    } catch {
      load();
    }
  };

  const scrollToPet = (petId: string) => {
    Haptics.selectionAsync();
    const y = petPositions.current[petId];
    if (y != null) scrollRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
  };

  let overdueCount = 0;
  let dueToday = 0;
  for (const p of pets) {
    for (const a of ACTIVITIES) {
      const ts = p[a.field];
      if (isOverdue(ts, a.hours)) overdueCount++;
      else if (ts && Date.now() - ts > a.hours * 3600000 * 0.8) dueToday++;
    }
  }

  const firstName = (user?.name || "there").split(" ")[0];

  return (
    <View style={styles.root}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ paddingTop: insets.top + spacing.md, paddingBottom: 120 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.brandPrimary} />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hi {firstName}! 👋</Text>
            <Text style={styles.subGreeting}>Let&apos;s take care of your crew</Text>
          </View>
          {stats?.streak > 0 ? (
            <View style={styles.streakBadge} testID="streak-badge">
              <Text style={{ fontSize: 16 }}>🔥</Text>
              <Text style={styles.streakText}>{stats.streak}d</Text>
            </View>
          ) : user?.premium ? (
            <View style={styles.premiumBadge}>
              <Ionicons name="star" size={12} color={colors.onWarning} />
              <Text style={styles.premiumText}>PREMIUM</Text>
            </View>
          ) : null}
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <StatCard value={pets.length} label="Pets" color={colors.brandPrimary} />
          <StatCard value={overdueCount} label="Overdue" color={overdueCount > 0 ? colors.error : colors.success} highlight={overdueCount > 0} />
          <StatCard value={dueToday} label="Due Soon" color={colors.warning} />
        </View>

        {stats?.badges?.length > 0 && (
          <View style={styles.badgesRow} testID="badges-row">
            {stats.badges.map((b: any) => (
              <View key={b.id} style={styles.badgeChip}>
                <Text style={{ fontSize: 12 }}>{b.icon}</Text>
                <Text style={styles.badgeLabel}>{b.label}</Text>
              </View>
            ))}
          </View>
        )}

        {stats && Object.keys(stats.weekly || {}).length > 0 && (
          <View style={styles.digest} testID="weekly-digest">
            <Text style={styles.digestTitle}>This week</Text>
            <View style={styles.digestRow}>
              {ACTIVITIES.filter((a) => stats.weekly[a.key]).map((a) => (
                <View key={a.key} style={styles.digestItem}>
                  <Text style={{ fontSize: 16 }}>{a.emoji}</Text>
                  <Text style={styles.digestCount}>{stats.weekly[a.key]}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {loading ? (
          <View style={styles.center}><ActivityIndicator color={colors.brandPrimary} size="large" /></View>
        ) : error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>🪢 Oops, got tangled up.</Text>
            <Pressable onPress={load} style={styles.retryBtn} testID="retry-button">
              <Text style={styles.retryText}>Tap to retry</Text>
            </Pressable>
          </View>
        ) : pets.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={{ fontSize: 64 }}>🛏️</Text>
            <Text style={styles.emptyTitle}>No pets yet</Text>
            <Text style={styles.emptySub}>Add your first pet to start the fun!</Text>
            <Pressable testID="empty-add-pet" onPress={() => router.push("/add-pet")} style={styles.primaryCta}>
              <Text style={styles.primaryCtaText}>+ Add Your First Pet</Text>
            </Pressable>
          </View>
        ) : (
          <View style={{ gap: spacing.lg }}>
            {pets.length > 1 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.petSelector}>
                {pets.map((p) => (
                  <Pressable key={p.id} testID={`pet-chip-${p.id}`} onPress={() => scrollToPet(p.id)} style={styles.petChip}>
                    {p.photo ? (
                      <Image source={{ uri: p.photo }} style={styles.petChipAvatar} contentFit="cover" />
                    ) : (
                      <View style={[styles.petChipAvatar, styles.petAvatarFallback]}>
                        <Text style={{ fontSize: 20 }}>{speciesEmoji(p.species)}</Text>
                      </View>
                    )}
                    <Text style={styles.petChipName} numberOfLines={1}>{p.name}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}
            <Text style={styles.sectionTitle}>Your Pets</Text>
            {pets.map((pet) => (
              <View
                key={pet.id}
                style={styles.petCard}
                onLayout={(e) => { petPositions.current[pet.id] = e.nativeEvent.layout.y; }}
              >
                <Pressable
                  testID={`pet-card-${pet.id}`}
                  style={styles.petHeader}
                  onPress={() => router.push(`/pet/${pet.id}`)}
                >
                  {pet.photo ? (
                    <Image source={{ uri: pet.photo }} style={styles.petAvatar} contentFit="cover" />
                  ) : (
                    <View style={[styles.petAvatar, styles.petAvatarFallback]}>
                      <Text style={{ fontSize: 26 }}>{speciesEmoji(pet.species)}</Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.petName}>{pet.name}</Text>
                    <Text style={styles.petMeta}>
                      {pet.breed || pet.species}{pet.age ? ` · ${pet.age}y` : ""}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={colors.onSurfaceTertiary} />
                </Pressable>

                <View style={styles.actionsGrid}>
                  {ACTIVITIES.map((a) => {
                    const ts = pet[a.field];
                    const overdue = isOverdue(ts, a.hours);
                    return (
                      <Pressable
                        key={a.key}
                        testID={`log-${a.key.toLowerCase()}-${pet.id}`}
                        onPress={() => logActivity(pet, a.key)}
                        style={({ pressed }) => [styles.actionBtn, pressed && { transform: [{ scale: 0.94 }] }]}
                      >
                        {overdue && <View style={styles.overdueDot} />}
                        <Text style={{ fontSize: 22 }}>{a.emoji}</Text>
                        <Text style={styles.actionLabel}>{a.label}</Text>
                        <Text style={[styles.actionTime, overdue && { color: colors.error }]}>{timeAgo(ts)}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}

            {!user?.premium && (
              <Pressable testID="premium-upsell" onPress={() => router.push("/paywall")} style={styles.upsell}>
                <Text style={styles.upsellTitle}>⭐ Get StatPaw Premium — $5</Text>
                <Text style={styles.upsellSub}>Unlimited pets · All animals · Exclusive guides</Text>
              </Pressable>
            )}
          </View>
        )}
      </ScrollView>

      {pets.length > 0 && (
        <Pressable
          testID="add-pet-fab"
          onPress={() => router.push("/add-pet")}
          style={[styles.fab, { bottom: 100 }]}
        >
          <Ionicons name="add" size={30} color={colors.onBrandPrimary} />
        </Pressable>
      )}
    </View>
  );
}

function StatCard({ value, label, color, highlight }: { value: number; label: string; color: string; highlight?: boolean }) {
  return (
    <View style={[styles.statCard, highlight && { backgroundColor: "#FFEDED" }]}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function speciesEmoji(s: string) {
  const map: Record<string, string> = { Dog: "🐶", Cat: "🐱", Bird: "🐦", Rabbit: "🐰", Hamster: "🐹", Fish: "🐠", Reptile: "🦎", Horse: "🐴" };
  return map[s] || "🐾";
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface, paddingHorizontal: spacing.lg },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.lg },
  greeting: { fontFamily: font.display, fontSize: fontSize["2xl"], color: colors.onSurface },
  subGreeting: { fontFamily: font.text, fontSize: fontSize.base, color: colors.onSurfaceSecondary, marginTop: 2 },
  premiumBadge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: colors.warning, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  premiumText: { fontFamily: font.textBold, fontSize: 10, color: colors.onWarning },
  streakBadge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#FFF0E8", paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
  streakText: { fontFamily: font.display, fontSize: fontSize.lg, color: colors.brandPrimary },
  badgesRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.md },
  badgeChip: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: colors.brandTertiary, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill },
  badgeLabel: { fontFamily: font.textBold, fontSize: fontSize.sm, color: colors.onBrandTertiary },
  digest: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.lg },
  digestTitle: { fontFamily: font.textBold, fontSize: fontSize.sm, color: colors.onSurfaceTertiary, marginBottom: spacing.sm },
  digestRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.lg },
  digestItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  digestCount: { fontFamily: font.display, fontSize: fontSize.lg, color: colors.onSurface },
  petSelector: { gap: spacing.md, paddingVertical: spacing.xs },
  petChip: { alignItems: "center", gap: 4, width: 60 },
  petChipAvatar: { width: 52, height: 52, borderRadius: 26 },
  petChipName: { fontFamily: font.textMedium, fontSize: 11, color: colors.onSurfaceSecondary, maxWidth: 60 },
  statsRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.xl },
  statCard: { flex: 1, backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, paddingVertical: spacing.md, alignItems: "center" },
  statValue: { fontFamily: font.display, fontSize: fontSize["2xl"] },
  statLabel: { fontFamily: font.textMedium, fontSize: fontSize.sm, color: colors.onSurfaceTertiary },
  sectionTitle: { fontFamily: font.display, fontSize: fontSize.xl, color: colors.onSurface },
  center: { paddingVertical: 60, alignItems: "center" },
  petCard: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, ...shadow.card },
  petHeader: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: spacing.md },
  petAvatar: { width: 52, height: 52, borderRadius: radius.pill },
  petAvatarFallback: { backgroundColor: colors.brandTertiary, alignItems: "center", justifyContent: "center" },
  petName: { fontFamily: font.display, fontSize: fontSize.xl, color: colors.onSurface },
  petMeta: { fontFamily: font.text, fontSize: fontSize.base, color: colors.onSurfaceSecondary },
  actionsGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  actionBtn: {
    width: "31.5%", backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, paddingVertical: spacing.md,
    alignItems: "center", gap: 2,
  },
  overdueDot: { position: "absolute", top: 8, right: 8, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.error },
  actionLabel: { fontFamily: font.textBold, fontSize: fontSize.sm, color: colors.onSurface },
  actionTime: { fontFamily: font.text, fontSize: 10, color: colors.onSurfaceTertiary },
  upsell: { backgroundColor: colors.brandTertiary, borderRadius: radius.lg, padding: spacing.lg, alignItems: "center", marginTop: spacing.sm },
  upsellTitle: { fontFamily: font.display, fontSize: fontSize.lg, color: colors.onBrandTertiary },
  upsellSub: { fontFamily: font.text, fontSize: fontSize.sm, color: colors.onBrandTertiary, marginTop: 2 },
  emptyBox: { alignItems: "center", paddingVertical: 40, gap: spacing.sm },
  emptyTitle: { fontFamily: font.display, fontSize: fontSize.xl, color: colors.onSurface },
  emptySub: { fontFamily: font.text, fontSize: fontSize.base, color: colors.onSurfaceSecondary, marginBottom: spacing.md },
  primaryCta: { backgroundColor: colors.brandPrimary, paddingHorizontal: spacing.xl, paddingVertical: spacing.lg, borderRadius: radius.pill, ...shadow.card },
  primaryCtaText: { fontFamily: font.textBold, fontSize: fontSize.lg, color: colors.onBrandPrimary },
  errorBox: { alignItems: "center", paddingVertical: 40, gap: spacing.md },
  errorText: { fontFamily: font.textMedium, fontSize: fontSize.lg, color: colors.onSurfaceSecondary },
  retryBtn: { backgroundColor: colors.brandPrimary, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: radius.pill },
  retryText: { fontFamily: font.textBold, color: colors.onBrandPrimary },
  fab: {
    position: "absolute", right: spacing.lg, width: 60, height: 60, borderRadius: 30,
    backgroundColor: colors.brandPrimary, alignItems: "center", justifyContent: "center", ...shadow.card,
  },
});
