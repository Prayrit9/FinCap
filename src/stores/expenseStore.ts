import { create } from "zustand";
import {
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  Timestamp,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { Expense, Category } from "../utils/types";

interface ExpenseState {
  expenses: Expense[];
  loading: boolean;
  subscribe: (userId: string) => () => void;
  addExpense: (
    userId: string,
    amount: number,
    category: Category,
    note: string,
  ) => Promise<void>;
}

export const useExpenseStore = create<ExpenseState>((set) => ({
  expenses: [],
  loading: true,

  subscribe: (userId: string) => {
    const ref = collection(db, "users", userId, "expenses");
    const q = query(ref, orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const expenses: Expense[] = snap.docs.map((doc) => ({
          id: doc.id,
          ...(doc.data() as Omit<Expense, "id">),
        }));
        set({ expenses, loading: false });
      },
      (error) => {
        console.error("Expenses subscription error:", error.message);
        set({ expenses: [], loading: false });
      },
    );
    return unsub;
  },

  addExpense: async (userId, amount, category, note) => {
    const ref = collection(db, "users", userId, "expenses");
    await addDoc(ref, {
      amount,
      category,
      note: note || "",
      createdAt: Date.now(),
    });
  },
}));
