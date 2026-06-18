import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  KeyboardAvoidingView, Platform, ActivityIndicator,
  Image, ScrollView, Pressable, StyleSheet
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useRef, useCallback } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import * as ImagePicker from "expo-image-picker";
import Constants from "expo-constants";
import { Ionicons } from "@expo/vector-icons";

const BASE_URL =
  Constants.expoConfig?.extra?.apiUrl ?? process.env.EXPO_PUBLIC_API_URL ?? "";

const COLORS = {
  primary: "#1B4F72",
  primaryLight: "#2E86C1",
  accent: "#F39C12",
  bg: "#F4F6F8",
  surface: "#FFFFFF",
  botBubble: "#EAF2FF",
  userBubble: "#1B4F72",
  textPrimary: "#1C2833",
  textSecondary: "#7F8C8D",
  border: "#D5D8DC",
  error: "#E74C3C",
};

const LANGUAGES = [
  { code: "fr", flag: "🇫🇷", label: "FR" },
  { code: "en", flag: "🇬🇧", label: "EN" },
  { code: "ar", flag: "🇸🇦", label: "AR" },
  { code: "ff", flag: "🌍", label: "FF" },
  { code: "wo", flag: "🇸🇳", label: "WO" },
];

const QUICK_TOPICS = [
  "Demande d'asile",
  "Préfecture",
  "Santé / AME",
  "Logement",
  "CAF",
  "Impôts",
  "Compte bancaire",
  "Regroupement familial",
];

function formatContent(text: string) {
  return text
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1");
}

function BotMessage({ content }: { content: string }) {
  return (
    <View style={styles.botRow}>
      <View style={styles.botAvatar}>
        <Text style={{ fontSize: 18 }}>🎅</Text>
      </View>
      <View style={[styles.bubble, styles.botBubble]}>
        <Text style={styles.botText}>{formatContent(content)}</Text>
      </View>
    </View>
  );
}

function UserMessage({ content }: { content: string }) {
  return (
    <View style={styles.userRow}>
      <View style={[styles.bubble, styles.userBubble]}>
        <Text style={styles.userText}>{content}</Text>
      </View>
    </View>
  );
}

function TypingIndicator() {
  return (
    <View style={styles.botRow}>
      <View style={styles.botAvatar}>
        <Text style={{ fontSize: 18 }}>🎅</Text>
      </View>
      <View style={[styles.bubble, styles.botBubble]}>
        <Text style={styles.botText}>…</Text>
      </View>
    </View>
  );
}

export default function ChatScreen() {
  const [lang, setLang] = useState("fr");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const { messages, sendMessage, status, input, setInput } = useChat({
    transport: new DefaultChatTransport({ api: `${BASE_URL}api/agent/messages` }),
  });

  const isLoading = status === "streaming" || status === "submitted";

  const handleSend = useCallback(() => {
    const text = input.trim();
    if (!text && !imageUri) return;
    setHasStarted(true);

    const fullText = imageUri
      ? (text ? `[Photo de courrier jointe]\n${text}` : "[Photo de courrier jointe - Pouvez-vous m'expliquer ce document?]")
      : text;

    setImageUri(null);
    sendMessage({ text: fullText });
    setInput("");
  }, [input, imageUri, sendMessage, setInput]);

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
    });
    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handleTopicPress = (topic: string) => {
    setHasStarted(true);
    sendMessage({ text: `Je voudrais de l'aide pour : ${topic}` });
  };

  const allMessages = messages.map((m) => ({
    id: m.id,
    role: m.role,
    content: m.parts
      .filter((p) => p.type === "text")
      .map((p) => (p as { type: "text"; text: string }).text)
      .join(""),
  }));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.primary }} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerAvatar}>
            <Text style={{ fontSize: 20 }}>🎅</Text>
          </View>
          <View>
            <Text style={styles.headerTitle}>Monsieur Noël</Text>
            <Text style={styles.headerSub}>Assistant administratif</Text>
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxWidth: 160 }}>
          <View style={{ flexDirection: "row", gap: 4 }}>
            {LANGUAGES.map((l) => (
              <TouchableOpacity
                key={l.code}
                onPress={() => setLang(l.code)}
                style={[
                  styles.langBtn,
                  lang === l.code && styles.langBtnActive,
                ]}
              >
                <Text style={{ fontSize: 13 }}>{l.flag}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: COLORS.bg }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        {/* Messages */}
        <FlatList
          ref={flatListRef}
          data={allMessages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1 }}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            !hasStarted && messages.length === 0 ? (
              <View style={{ gap: 16 }}>
                {/* Greeting bubble */}
                <View style={styles.botRow}>
                  <View style={styles.botAvatar}>
                    <Text style={{ fontSize: 18 }}>🎅</Text>
                  </View>
                  <View style={[styles.bubble, styles.botBubble, { maxWidth: "80%" }]}>
                    <Text style={styles.botText}>
                      Bonjour 👋 Je suis <Text style={{ fontWeight: "700" }}>Monsieur Noël</Text>, votre assistant pour les démarches administratives en France.{"\n\n"}
                      Je peux vous aider pour la CAF, la préfecture, la demande d'asile, le logement, la santé et bien plus encore. 😊
                    </Text>
                  </View>
                </View>

                {/* Quick topics */}
                <Text style={{ color: COLORS.textSecondary, fontSize: 12, fontWeight: "500" }}>
                  Choisissez un sujet :
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  {QUICK_TOPICS.map((topic) => (
                    <TouchableOpacity
                      key={topic}
                      onPress={() => handleTopicPress(topic)}
                      style={styles.topicChip}
                    >
                      <Text style={styles.topicText}>{topic}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : null
          }
          renderItem={({ item }) =>
            item.role === "user" ? (
              <UserMessage content={item.content} />
            ) : (
              <BotMessage content={item.content} />
            )
          }
          ListFooterComponent={isLoading ? <TypingIndicator /> : null}
        />

        {/* Input bar */}
        <View style={styles.inputContainer}>
          {/* Image preview */}
          {imageUri && (
            <View style={styles.imagePreview}>
              <Image source={{ uri: imageUri }} style={styles.previewImg} />
              <TouchableOpacity
                onPress={() => setImageUri(null)}
                style={styles.removeImg}
              >
                <Ionicons name="close" size={12} color="white" />
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.inputRow}>
            {/* Camera button */}
            <TouchableOpacity onPress={handlePickImage} style={styles.iconBtn}>
              <Ionicons name="attach" size={22} color={COLORS.primaryLight} />
            </TouchableOpacity>

            {/* Text input */}
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Posez votre question..."
              placeholderTextColor={COLORS.textSecondary}
              multiline
              style={styles.textInput}
              editable={!isLoading}
            />

            {/* Send button */}
            <TouchableOpacity
              onPress={handleSend}
              disabled={isLoading || (!input.trim() && !imageUri)}
              style={[
                styles.sendBtn,
                (isLoading || (!input.trim() && !imageUri)) && { opacity: 0.4 },
              ]}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Ionicons name="send" size={18} color="white" />
              )}
            </TouchableOpacity>
          </View>

          <Text style={styles.hint}>
            📸 Joignez une photo de courrier pour que je vous l'explique
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center", justifyContent: "center",
  },
  headerTitle: { color: "white", fontWeight: "700", fontSize: 15 },
  headerSub: { color: "rgba(255,255,255,0.65)", fontSize: 11 },
  langBtn: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center", justifyContent: "center",
  },
  langBtnActive: { backgroundColor: "rgba(255,255,255,0.3)" },

  botRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  userRow: { flexDirection: "row", justifyContent: "flex-end" },
  botAvatar: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: COLORS.primary,
    alignItems: "center", justifyContent: "center",
    flexShrink: 0,
  },
  bubble: {
    maxWidth: "78%", paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 18,
  },
  botBubble: {
    backgroundColor: COLORS.botBubble,
    borderBottomLeftRadius: 4,
  },
  userBubble: {
    backgroundColor: COLORS.userBubble,
    borderBottomRightRadius: 4,
  },
  botText: { color: COLORS.textPrimary, fontSize: 14, lineHeight: 20 },
  userText: { color: "white", fontSize: 14, lineHeight: 20 },

  topicChip: {
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5, borderColor: COLORS.border,
  },
  topicText: { color: COLORS.primary, fontSize: 13, fontWeight: "500" },

  inputContainer: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1, borderTopColor: COLORS.border,
    paddingHorizontal: 12, paddingTop: 10, paddingBottom: 8,
  },
  imagePreview: { marginBottom: 8, position: "relative", alignSelf: "flex-start" },
  previewImg: { width: 56, height: 56, borderRadius: 10 },
  removeImg: {
    position: "absolute", top: -6, right: -6,
    width: 18, height: 18, borderRadius: 9,
    backgroundColor: COLORS.error,
    alignItems: "center", justifyContent: "center",
  },
  inputRow: {
    flexDirection: "row", alignItems: "flex-end", gap: 8,
    backgroundColor: COLORS.bg,
    borderRadius: 20, borderWidth: 1.5, borderColor: COLORS.border,
    paddingHorizontal: 8, paddingVertical: 6,
  },
  iconBtn: { padding: 6 },
  textInput: {
    flex: 1, fontSize: 14, color: COLORS.textPrimary,
    maxHeight: 100, paddingVertical: 4,
  },
  sendBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: "center", justifyContent: "center",
  },
  hint: {
    textAlign: "center", fontSize: 11,
    color: COLORS.textSecondary, marginTop: 6,
  },
});
