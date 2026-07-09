import { useState, useRef, useEffect, useCallback } from "react";
import {
  View, Text, StyleSheet, ScrollView, TextInput, Pressable, KeyboardAvoidingView,
  Platform, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, font, fontSize, spacing, radius, shadow } from "@/src/theme";

type Msg = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "What foods are toxic to dogs?",
  "How often should I walk my dog?",
  "Tips to stop my cat scratching furniture",
  "How do I litter-train a kitten?",
];

export default function Sparky() {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const loadHistory = useCallback(async () => {
    try {
      const h = await api.get<Msg[]>("/sparky/history");
      setMessages(h.map((m: any) => ({ role: m.role, content: m.content })));
    } catch {}
  }, []);

  useEffect(() => { loadHistory(); }, [loadHistory]);

  const scrollToEnd = () => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);

  const send = async (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg || streaming) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: msg }, { role: "assistant", content: "" }]);
    setStreaming(true);
    scrollToEnd();

    const token = await api.getToken();
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${api.baseUrl}/api/sparky/chat`);
    xhr.setRequestHeader("Content-Type", "application/json");
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    let lastLen = 0;
    xhr.onprogress = () => {
      const chunk = xhr.responseText.substring(lastLen);
      lastLen = xhr.responseText.length;
      setMessages((m) => {
        const copy = [...m];
        copy[copy.length - 1] = { role: "assistant", content: copy[copy.length - 1].content + chunk };
        return copy;
      });
      scrollToEnd();
    };
    xhr.onload = () => { setStreaming(false); scrollToEnd(); };
    xhr.onerror = () => {
      setStreaming(false);
      setMessages((m) => {
        const copy = [...m];
        copy[copy.length - 1] = { role: "assistant", content: "Sorry, I couldn't respond. Please try again." };
        return copy;
      });
    };
    xhr.send(JSON.stringify({ message: msg }));
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={0}
    >
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.avatarSm}><Text style={{ fontSize: 20 }}>🐶</Text></View>
        <View>
          <Text style={styles.headerTitle}>Sparky</Text>
          <Text style={styles.headerSub}>Your AI pet-care buddy</Text>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.lg }}
        showsVerticalScrollIndicator={false}
      >
        {messages.length === 0 ? (
          <View style={styles.emptyChat}>
            <Text style={{ fontSize: 56 }}>🐾</Text>
            <Text style={styles.emptyTitle}>Ask me anything about your pets!</Text>
          </View>
        ) : (
          messages.map((m, i) => (
            <View
              key={i}
              testID={`chat-msg-${i}`}
              style={[styles.bubble, m.role === "user" ? styles.userBubble : styles.aiBubble]}
            >
              {m.role === "assistant" && m.content === "" && streaming ? (
                <ActivityIndicator color={colors.brandPrimary} size="small" />
              ) : (
                <Text style={[styles.bubbleText, m.role === "user" && { color: colors.onBrandPrimary }]}>
                  {m.content}
                </Text>
              )}
            </View>
          ))
        )}
      </ScrollView>

      <View style={{ paddingBottom: 92 }}>
        {messages.length === 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {SUGGESTIONS.map((s) => (
              <Pressable key={s} testID="suggestion-chip" onPress={() => send(s)} style={styles.chip}>
                <Text style={styles.chipText}>{s}</Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
        <View style={styles.inputRow}>
          <TextInput
            testID="chat-input"
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Ask Sparky..."
            placeholderTextColor={colors.onSurfaceTertiary}
            multiline
          />
          <Pressable testID="send-button" onPress={() => send()} disabled={streaming} style={styles.sendBtn}>
            <Ionicons name="arrow-up" size={22} color={colors.onBrandPrimary} />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  avatarSm: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.brandTertiary, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontFamily: font.display, fontSize: fontSize.xl, color: colors.onSurface },
  headerSub: { fontFamily: font.text, fontSize: fontSize.sm, color: colors.onSurfaceSecondary },
  emptyChat: { alignItems: "center", paddingTop: 80, gap: spacing.md },
  emptyTitle: { fontFamily: font.displayMedium, fontSize: fontSize.lg, color: colors.onSurfaceSecondary, textAlign: "center", paddingHorizontal: spacing.xl },
  bubble: { maxWidth: "84%", padding: spacing.md, borderRadius: radius.md },
  userBubble: { alignSelf: "flex-end", backgroundColor: colors.brandPrimary, borderBottomRightRadius: 4 },
  aiBubble: { alignSelf: "flex-start", backgroundColor: colors.surfaceSecondary, borderBottomLeftRadius: 4 },
  bubbleText: { fontFamily: font.text, fontSize: fontSize.lg, color: colors.onSurface, lineHeight: 22 },
  chipRow: { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingBottom: spacing.sm },
  chip: { backgroundColor: colors.brandTertiary, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.pill },
  chipText: { fontFamily: font.textMedium, fontSize: fontSize.sm, color: colors.onBrandTertiary },
  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  input: {
    flex: 1, backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, paddingHorizontal: spacing.md,
    paddingVertical: spacing.md, fontFamily: font.text, fontSize: fontSize.lg, color: colors.onSurface, maxHeight: 120,
  },
  sendBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.brandPrimary, alignItems: "center", justifyContent: "center", ...shadow.card },
});
