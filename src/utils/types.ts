export type Category = "Food" | "Rent" | "Transport" | "Shopping" | "Other";

export type RecurringFrequency = "daily" | "weekly" | "monthly";

export interface Expense {
  id: string;
  amount: number;
  category: Category;
  note: string;
  createdAt: number; // Unix timestamp in ms
  isRecurring?: boolean;
  isQuick?: boolean;
  // Payment tracking
  paymentMethod?: "manual" | "upi"; // How it was logged
  paymentId?: string; // Razorpay payment ID
  paymentStatus?: "pending" | "completed" | "failed"; // UPI payment status
  paymentDate?: number; // When payment was confirmed
}

export interface RecurringExpense {
  id: string;
  title: string;
  amount: number;
  category: Category;
  frequency: RecurringFrequency;
  startDate: number; // Unix ms
  active: boolean;
  note?: string; // optional description / account detail
  lastProcessed?: number; // Unix ms – timestamp of last auto-inserted expense
}

export interface QuickExpense {
  id: string;
  title: string;
  amount: number;
  category: Category;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

export interface Insight {
  id: string;
  type: "info" | "warning" | "danger";
  message: string;
}

export interface Limits {
  dailyLimit: number | null;
  weeklyLimit: number | null;
  monthlyLimit: number | null;
  strictMode: boolean;
}

export const CATEGORIES: Category[] = [
  "Food",
  "Rent",
  "Transport",
  "Shopping",
  "Other",
];

export const DEFAULT_LIMITS: Limits = {
  dailyLimit: null,
  weeklyLimit: null,
  monthlyLimit: null,
  strictMode: false,
};
