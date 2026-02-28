export type Category = "Food" | "Rent" | "Transport" | "Shopping" | "Other";

export interface Expense {
  id: string;
  amount: number;
  category: Category;
  note: string;
  createdAt: number; // Unix timestamp in ms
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
