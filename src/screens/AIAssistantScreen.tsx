import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { Send, Bot, User, Sparkles, Trash2 } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuthStore } from "../stores/authStore";
import { useAIChatStore } from "../stores/aiChatStore";
import { useExpenseStore } from "../stores/expenseStore";
import { ChatMessage } from "../utils/types";

const SUGGESTED_PROMPTS = [
  "Where am I overspending?",
  "How can I save 20% monthly?",
  "How can I reduce food expenses?",
  "Summarize my spending habits",
];

export default function AIAssistantScreen() {
  const [input, setInput] = useState("");
  const listRef = useRef<FlatList>(null);
  const insets = useSafeAreaInsets();

  const user = useAuthStore((s) => s.user);
  const { messages, loading, thinking, subscribe, sendMessage, clearHistory } = useAIChatStore();
  const expenses = useExpenseStore((s) => s.expenses);

  const handleClear = () => {
    if (user) clearHistory(user.uid);
  };

  useEffect(() => {
    if (!user) return;
    const unsub = subscribe(user.uid);
    return unsub;
  }, [user?.uid]);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(
        () => listRef.current?.scrollToEnd({ animated: true }),
        120,
      );
    }
  }, [messages.length, thinking]);

  const handleSend = async (text?: string) => {
    const msgText = text ?? input.trim();
    if (!msgText || !user) return;
    setInput("");
    await sendMessage(user.uid, msgText, expenses);
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isUser = item.role === "user";
    return (
      <View
        style={[styles.msgRow, isUser ? styles.msgRowUser : styles.msgRowBot]}
      >
        {!isUser && (
          <View style={styles.botAvatar}>
            <Bot size={14} color="#5A8AC0" strokeWidth={2} />
          </View>
        )}
        <View
          style={[
            styles.bubble,
            isUser ? styles.bubbleUser : styles.bubbleBot,
          ]}
        >
          <Text
            style={[
              styles.bubbleText,
              isUser ? styles.bubbleTextUser : styles.bubbleTextBot,
            ]}
          >
            {item.content}
          </Text>
        </View>
        {isUser && (
          <View style={styles.userAvatar}>
            <User size={14} color="#D4A054" strokeWidth={2} />
          </View>
        )}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={90}
    >
      {/* Header */}
      <View style={[styles.topBar, { paddingTop: insets.top + 10 }]}>
        <View style={styles.topBarInner}>
          <View style={styles.topBarIcon}>
            <Sparkles size={18} color="#D4A054" strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.topBarTitle}>FinCap AI</Text>
            <Text style={styles.topBarSub}>Your personal finance advisor</Text>
          </View>
          {messages.length > 0 && (
            <TouchableOpacity
              onPress={handleClear}
              style={styles.clearBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Trash2 size={16} color="#4B5563" strokeWidth={1.5} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Messages */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#5A8AC0" />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            messages.length === 0 ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyIcon}>
                  <Sparkles size={32} color="#D4A054" strokeWidth={1.5} />
                </View>
                <Text style={styles.emptyTitle}>Ask me anything</Text>
                <Text style={styles.emptySub}>
                  I'll analyze your spending and give personalized advice.
                </Text>
                <View style={styles.suggestedList}>
                  {SUGGESTED_PROMPTS.map((p) => (
                    <TouchableOpacity
                      key={p}
                      style={styles.suggestedChip}
                      onPress={() => handleSend(p)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.suggestedText}>{p}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : null
          }
          ListFooterComponent={
            thinking ? (
              <View style={styles.thinkingRow}>
                <View style={styles.botAvatar}>
                  <Bot size={14} color="#5A8AC0" strokeWidth={2} />
                </View>
                <View style={[styles.bubble, styles.bubbleBot, styles.thinkingBubble]}>
                  <ActivityIndicator size="small" color="#5A8AC0" />
                  <Text style={styles.thinkingText}>Analyzing your finances...</Text>
                </View>
              </View>
            ) : null
          }
        />
      )}

      {/* Suggested prompts (when there are messages) */}
      {messages.length > 0 && !thinking && (
        <View style={styles.suggestionsBar}>
          <FlatList
            horizontal
            data={SUGGESTED_PROMPTS}
            keyExtractor={(p) => p}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.suggestedChipSmall}
                onPress={() => handleSend(item)}
                activeOpacity={0.7}
              >
                <Text style={styles.suggestedTextSmall}>{item}</Text>
              </TouchableOpacity>
            )}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
          />
        </View>
      )}

      {/* Input bar */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.textInput}
          placeholder="Ask about your finances..."
          placeholderTextColor="#374151"
          value={input}
          onChangeText={setInput}
          multiline
          maxLength={500}
          returnKeyType="send"
          onSubmitEditing={() => handleSend()}
          blurOnSubmit
        />
        <TouchableOpacity
          style={[
            styles.sendBtn,
            (!input.trim() || thinking) && styles.sendBtnDisabled,
          ]}
          onPress={() => handleSend()}
          disabled={!input.trim() || thinking}
          activeOpacity={0.8}
        >
          <Send size={17} color="#fff" strokeWidth={2} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#060910" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },

  topBar: {
    backgroundColor: "#080B12",
    borderBottomWidth: 0.5,
    borderBottomColor: "#151C28",
    padding: 16,
    paddingTop: 10, // overridden inline with safe area inset
  },
  topBarInner: { flexDirection: "row", alignItems: "center", gap: 12 },
  topBarIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#1A1500",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 0.5,
    borderColor: "#3D2E00",
  },
  topBarTitle: { fontSize: 16, fontWeight: "800", color: "#E2E8F0" },
  topBarSub: { fontSize: 12, color: "#4B5563", marginTop: 1 },
  clearBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: "#0D1118",
  },

  listContent: { padding: 16, paddingBottom: 8 },

  emptyState: { alignItems: "center", paddingTop: 40, paddingHorizontal: 16 },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: "#1A1500",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 0.5,
    borderColor: "#3D2E00",
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#E2E8F0",
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 24,
  },
  suggestedList: { width: "100%", gap: 8 },
  suggestedChip: {
    backgroundColor: "#0C1019",
    borderRadius: 12,
    padding: 12,
    borderWidth: 0.5,
    borderColor: "#151C28",
  },
  suggestedText: { fontSize: 13, color: "#93C5FD", fontWeight: "500" },

  msgRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginBottom: 10,
    gap: 8,
  },
  msgRowUser: { justifyContent: "flex-end" },
  msgRowBot: { justifyContent: "flex-start" },

  botAvatar: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#0D1A2D",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 0.5,
    borderColor: "#1E3A5F",
    flexShrink: 0,
  },
  userAvatar: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#1A1500",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 0.5,
    borderColor: "#3D2E00",
    flexShrink: 0,
  },

  bubble: {
    maxWidth: "78%",
    padding: 12,
    borderRadius: 14,
  },
  bubbleUser: {
    backgroundColor: "#162035",
    borderBottomRightRadius: 4,
    borderWidth: 0.5,
    borderColor: "#2F5A8F",
  },
  bubbleBot: {
    backgroundColor: "#0C1019",
    borderBottomLeftRadius: 4,
    borderWidth: 0.5,
    borderColor: "#151C28",
  },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  bubbleTextUser: { color: "#CBD5E1" },
  bubbleTextBot: { color: "#E2E8F0" },

  thinkingRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    marginBottom: 10,
  },
  thinkingBubble: { flexDirection: "row", gap: 8, alignItems: "center" },
  thinkingText: { fontSize: 13, color: "#4B5563" },

  suggestionsBar: { paddingVertical: 8 },
  suggestedChipSmall: {
    backgroundColor: "#0C1019",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 0.5,
    borderColor: "#151C28",
  },
  suggestedTextSmall: { fontSize: 12, color: "#5A8AC0", fontWeight: "500" },

  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    padding: 12,
    paddingBottom: Platform.OS === "ios" ? 28 : 12,
    backgroundColor: "#080B12",
    borderTopWidth: 0.5,
    borderTopColor: "#151C28",
  },
  textInput: {
    flex: 1,
    backgroundColor: "#0C1019",
    borderRadius: 14,
    padding: 12,
    color: "#E2E8F0",
    fontSize: 14,
    borderWidth: 0.5,
    borderColor: "#151C28",
    maxHeight: 100,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#4A7FBF",
    justifyContent: "center",
    alignItems: "center",
  },
  sendBtnDisabled: { backgroundColor: "#1E2D3D", opacity: 0.5 },
});
