import { create } from "zustand";
import {
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  limit,
  getDocs,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { ChatMessage } from "../utils/types";
import { buildSpendingSummary } from "../utils/insightEngine";
import { Expense } from "../utils/types";
import { GROQ_API_KEY, GROQ_MODEL, GROQ_URL } from "../config/openai";

const SYSTEM_PROMPT =
  "You are FinCap AI, a friendly and practical financial advisor. " +
  "Answer in concise, actionable bullet points. " +
  "Focus on helping the user reduce spending, build savings, and understand their habits. " +
  "Always respond in the same language the user writes in. " +
  "Keep answers short (3-5 bullet points unless a longer explanation is clearly needed).";

interface AIChatState {
  messages: ChatMessage[];
  loading: boolean;
  thinking: boolean;
  subscribe: (userId: string) => () => void;
  sendMessage: (
    userId: string,
    userText: string,
    expenses: Expense[],
  ) => Promise<void>;
  clearHistory: (userId: string) => Promise<void>;
}

async function callGroq(
  systemPrompt: string,
  conversationHistory: { role: string; content: string }[],
): Promise<string> {
  if (!GROQ_API_KEY) {
    return "⚠️ No Groq API key found. Add EXPO_PUBLIC_GROQ_API_KEY to your .env file. Get a free key at https://console.groq.com";
  }

  const messages = [
    { role: "system", content: systemPrompt },
    ...conversationHistory.filter((m) => m.role !== "system"),
  ];

  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages,
      max_tokens: 512,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error(
        "Rate limit reached. Please wait a moment and try again.",
      );
    }
    const err = await response.text();
    throw new Error(`Groq error ${response.status}: ${err}`);
  }

  const data = await response.json();
  return (
    data.choices?.[0]?.message?.content?.trim() ??
    "Sorry, I couldn't generate a response."
  );
}

export const useAIChatStore = create<AIChatState>((set, get) => ({
  messages: [],
  loading: true,
  thinking: false,

  subscribe: (userId: string) => {
    const ref = collection(db, "users", userId, "aiChats");
    const q = query(ref, orderBy("timestamp", "asc"), limit(60));
    const unsub = onSnapshot(
      q,
      (snap) => {
        // Auto-delete stale error messages so they never show on screen load
        snap.docs.forEach((d) => {
          const content = (d.data() as ChatMessage).content;
          if (content.startsWith("⚠️")) {
            void deleteDoc(doc(db, "users", userId, "aiChats", d.id));
          }
        });
        const messages: ChatMessage[] = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, "id">) }))
          .filter((m) => !m.content.startsWith("⚠️"));
        set({ messages, loading: false });
      },
      (err) => {
        console.error("AI chat subscription error:", err.message);
        set({ loading: false });
      },
    );
    return unsub;
  },

  sendMessage: async (userId, userText, expenses) => {
    if (!userText.trim()) return;

    // Capture existing messages BEFORE persisting the new user message
    // to avoid duplicating it when building the history for the API.
    const { messages: existingMessages } = get();

    const ref = collection(db, "users", userId, "aiChats");

    // Persist user message to Firestore
    const userMsg: Omit<ChatMessage, "id"> = {
      role: "user",
      content: userText.trim(),
      timestamp: Date.now(),
    };
    await addDoc(ref, userMsg);

    set({ thinking: true });

    try {
      const spendingContext = buildSpendingSummary(expenses);

      const history: { role: string; content: string }[] = [
        {
          role: "system",
          content: `Current user financial context:\n${spendingContext}`,
        },
        // Use last 4 messages to minimise token usage on the free tier
        ...existingMessages
          .filter((m) => !m.content.startsWith("⚠️")) // skip old error messages
          .slice(-4)
          .map((m) => ({
          role: m.role,
          content: m.content,
        })),
        { role: "user", content: userText.trim() },
      ];

      const reply = await callGroq(SYSTEM_PROMPT, history);

      // Persist assistant reply
      const assistantMsg: Omit<ChatMessage, "id"> = {
        role: "assistant",
        content: reply,
        timestamp: Date.now(),
      };
      await addDoc(ref, assistantMsg);
    } catch (e: any) {
      // Show error in local state only — never persist to Firestore
      // so it won't reappear on the next app load.
      const errMsg: ChatMessage = {
        id: `err_${Date.now()}`,
        role: "assistant",
        content: `⚠️ ${e.message}`,
        timestamp: Date.now(),
      };
      set((s) => ({ messages: [...s.messages, errMsg] }));
    } finally {
      set({ thinking: false });
    }
  },

  clearHistory: async (userId: string) => {
    const ref = collection(db, "users", userId, "aiChats");
    const snap = await getDocs(ref);
    await Promise.all(snap.docs.map((d) => deleteDoc(doc(ref, d.id))));
    set({ messages: [] });
  },
}));
