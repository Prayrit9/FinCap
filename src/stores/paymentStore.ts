import { create } from "zustand";
import { collection, addDoc, updateDoc, doc, writeBatch } from "firebase/firestore";
import { db } from "../config/firebase";
import { Expense } from "../utils/types";

interface PaymentState {
  // Payment processing state
  processing: boolean;
  currentPaymentId: string | null;

  // Store pending payment (before webhook confirmation)
  initializePayment: (expenseData: Omit<Expense, "id">) => void;

  // Called when webhook confirms payment (from your backend)
  confirmPayment: (
    userId: string,
    paymentId: string,
    expenseData: Omit<Expense, "id">,
  ) => Promise<void>;

  // Called if payment is initiated but user cancels
  cancelPayment: () => void;

  // For manual entry (no UPI)
  addManualExpense: (userId: string, expenseData: Omit<Expense, "id">) => Promise<void>;
}

export const usePaymentStore = create<PaymentState>((set) => ({
  processing: false,
  currentPaymentId: null,

  initializePayment: (expenseData) => {
    set({ processing: true });
    // This prepares the app for UPI payment
    // The actual expense is NOT created yet
  },

  confirmPayment: async (userId, paymentId, expenseData) => {
    try {
      const ref = collection(db, "users", userId, "expenses");

      // Only now create the expense with payment confirmed
      await addDoc(ref, {
        ...expenseData,
        paymentMethod: "upi" as const,
        paymentId,
        paymentStatus: "completed" as const,
        paymentDate: Date.now(),
        isQuick: expenseData.isQuick ?? false,
      });

      set({ processing: false, currentPaymentId: null });
    } catch (e: any) {
      console.error("confirmPayment error:", e.message);
      set({ processing: false });
      throw e;
    }
  },

  cancelPayment: () => {
    set({ processing: false, currentPaymentId: null });
  },

  addManualExpense: async (userId, expenseData) => {
    try {
      const ref = collection(db, "users", userId, "expenses");
      await addDoc(ref, {
        ...expenseData,
        paymentMethod: "manual" as const,
        paymentStatus: "completed" as const,
      });
    } catch (e: any) {
      console.error("addManualExpense error:", e.message);
      throw e;
    }
  },
}));
