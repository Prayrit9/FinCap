import { create } from "zustand";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  onSnapshot,
  writeBatch,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { RecurringExpense, Category } from "../utils/types";
import { getPeriodStarts } from "../utils/dateHelpers";

interface RecurringState {
  recurringExpenses: RecurringExpense[];
  loading: boolean;
  /** Start real-time listener. Returns unsubscribe fn. */
  subscribe: (userId: string) => () => void;
  /** Process due recurring entries and insert expense docs. */
  processRecurring: (userId: string) => Promise<void>;
  addRecurring: (
    userId: string,
    data: Omit<RecurringExpense, "id">,
  ) => Promise<void>;
  editRecurring: (
    userId: string,
    id: string,
    updates: Partial<Pick<RecurringExpense, "title" | "amount" | "category" | "frequency" | "note">>,
  ) => Promise<void>;
  toggleActive: (userId: string, id: string, active: boolean) => Promise<void>;
  deleteRecurring: (userId: string, id: string) => Promise<void>;
}

/** Returns true if the recurring entry is due based on its frequency / lastProcessed. */
function isDue(entry: RecurringExpense): boolean {
  const now = Date.now();
  const last = entry.lastProcessed ?? entry.startDate - 1;
  if (!entry.active) return false;

  const { dayStart, weekStart, monthStart } = getPeriodStarts();

  switch (entry.frequency) {
    case "daily":
      return last < dayStart;
    case "weekly":
      return last < weekStart;
    case "monthly":
      return last < monthStart;
    default:
      return false;
  }
}

export const useRecurringStore = create<RecurringState>((set, get) => ({
  recurringExpenses: [],
  loading: true,

  subscribe: (userId: string) => {
    const ref = collection(db, "users", userId, "recurringExpenses");
    const q = query(ref, orderBy("title", "asc"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const recurringExpenses: RecurringExpense[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RecurringExpense, "id">),
        }));
        set({ recurringExpenses, loading: false });
      },
      (err) => {
        console.error("Recurring subscription error:", err.message);
        set({ loading: false });
      },
    );
    return unsub;
  },

  processRecurring: async (userId: string) => {
    const { recurringExpenses } = get();
    const due = recurringExpenses.filter(isDue);
    if (due.length === 0) return;

    const batch = writeBatch(db);
    const now = Date.now();

    for (const entry of due) {
      // Add an expense document
      const expRef = doc(collection(db, "users", userId, "expenses"));
      batch.set(expRef, {
        amount: entry.amount,
        category: entry.category,
        note: entry.note ? `${entry.title} — ${entry.note}` : entry.title,
        createdAt: now,
        isRecurring: true,
      });

      // Update lastProcessed on the recurring record
      const recRef = doc(
        db,
        "users",
        userId,
        "recurringExpenses",
        entry.id,
      );
      batch.update(recRef, { lastProcessed: now });
    }

    await batch.commit();
  },

  addRecurring: async (userId, data) => {
    const ref = collection(db, "users", userId, "recurringExpenses");
    await addDoc(ref, data);
  },

  editRecurring: async (userId, id, updates) => {
    const ref = doc(db, "users", userId, "recurringExpenses", id);
    await updateDoc(ref, updates as Record<string, unknown>);
  },

  toggleActive: async (userId, id, active) => {
    const ref = doc(db, "users", userId, "recurringExpenses", id);
    await updateDoc(ref, { active });
  },

  deleteRecurring: async (userId, id) => {
    const ref = doc(db, "users", userId, "recurringExpenses", id);
    await deleteDoc(ref);
  },
}));
