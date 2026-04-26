import { create } from "zustand";
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  getDocs,
  query,
  orderBy,
  onSnapshot,
  writeBatch,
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
  deleteExpense: (userId: string, expenseId: string) => Promise<void>;
  clearAllExpenses: (userId: string) => Promise<number>;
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

  deleteExpense: async (userId, expenseId) => {
    const ref = doc(db, "users", userId, "expenses", expenseId);
    await deleteDoc(ref);
  },

  clearAllExpenses: async (userId) => {
    const ref = collection(db, "users", userId, "expenses");
    const snap = await getDocs(ref);
    const total = snap.size;

    if (total === 0) return 0;

    // Firestore batch limit is 500, so chunk if needed
    const docs = snap.docs;
    for (let i = 0; i < docs.length; i += 500) {
      const chunk = docs.slice(i, i + 500);
      const batch = writeBatch(db);
      chunk.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }

    return total;
  },
}));
