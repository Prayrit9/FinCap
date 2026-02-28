import { create } from "zustand";
import { doc, setDoc, onSnapshot } from "firebase/firestore";
import { db } from "../config/firebase";
import { Limits, DEFAULT_LIMITS } from "../utils/types";

interface LimitsState {
  limits: Limits;
  loading: boolean;
  subscribe: (userId: string) => () => void;
  updateLimits: (userId: string, limits: Limits) => Promise<void>;
}

export const useLimitsStore = create<LimitsState>((set) => ({
  limits: DEFAULT_LIMITS,
  loading: true,

  subscribe: (userId: string) => {
    const ref = doc(db, "users", userId, "limits", "config");
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          set({ limits: snap.data() as Limits, loading: false });
        } else {
          set({ limits: DEFAULT_LIMITS, loading: false });
        }
      },
      (error) => {
        console.error("Limits subscription error:", error.message);
        set({ limits: DEFAULT_LIMITS, loading: false });
      },
    );
    return unsub;
  },

  updateLimits: async (userId, limits) => {
    const ref = doc(db, "users", userId, "limits", "config");
    await setDoc(ref, limits);
  },
}));
