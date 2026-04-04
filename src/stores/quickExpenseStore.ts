import { create } from "zustand";
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { QuickExpense, Category, Limits, Expense } from "../utils/types";
import { checkLimits } from "../utils/limitChecker";

interface QuickExpenseState {
  quickExpenses: QuickExpense[];
  loading: boolean;
  subscribe: (userId: string) => () => void;
  addQuickButton: (
    userId: string,
    data: Omit<QuickExpense, "id">,
  ) => Promise<void>;
  deleteQuickButton: (userId: string, id: string) => Promise<void>;
  /**
   * One-tap: immediately insert an expense from a quick button.
   * Respects limit checks; returns { allowed, warnings }.
   */
  tapQuickExpense: (
    userId: string,
    quick: QuickExpense,
    currentExpenses: Expense[],
    limits: Limits,
  ) => Promise<{ allowed: boolean; warnings: string[] }>;
}

export const useQuickExpenseStore = create<QuickExpenseState>((set) => ({
  quickExpenses: [],
  loading: true,

  subscribe: (userId: string) => {
    const ref = collection(db, "users", userId, "quickExpenses");
    const q = query(ref, orderBy("title", "asc"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const quickExpenses: QuickExpense[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<QuickExpense, "id">),
        }));
        set({ quickExpenses, loading: false });
      },
      (err) => {
        console.error("Quick expenses subscription error:", err.message);
        set({ loading: false });
      },
    );
    return unsub;
  },

  addQuickButton: async (userId, data) => {
    const ref = collection(db, "users", userId, "quickExpenses");
    await addDoc(ref, data);
  },

  deleteQuickButton: async (userId, id) => {
    const ref = doc(db, "users", userId, "quickExpenses", id);
    await deleteDoc(ref);
  },

  tapQuickExpense: async (userId, quick, currentExpenses, limits) => {
    const result = checkLimits(currentExpenses, limits, quick.amount);

    if (!result.allowed) {
      return { allowed: false, warnings: result.warnings };
    }

    const ref = collection(db, "users", userId, "expenses");
    await addDoc(ref, {
      amount: quick.amount,
      category: quick.category,
      note: quick.title,
      createdAt: Date.now(),
      isQuick: true,
    });

    return { allowed: true, warnings: result.warnings };
  },
}));
