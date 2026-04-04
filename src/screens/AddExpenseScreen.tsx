import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import {
  UtensilsCrossed,
  Home as HomeIcon,
  Car,
  ShoppingBag,
  Package,
  Ban,
  AlertTriangle,
  CreditCard,
} from "lucide-react-native";
import { useAuthStore } from "../stores/authStore";
import { useExpenseStore } from "../stores/expenseStore";
import { useLimitsStore } from "../stores/limitsStore";
import { usePaymentStore } from "../stores/paymentStore";
import { checkLimits } from "../utils/limitChecker";
import { CATEGORIES, Category } from "../utils/types";
import { initiateUPIPayment } from "../services/paymentService";

const categoryMeta: Record<
  string,
  { icon: React.ComponentType<any>; bg: string; color: string }
> = {
  Food: { icon: UtensilsCrossed, bg: "#1F1A12", color: "#D4A054" },
  Rent: { icon: HomeIcon, bg: "#121A24", color: "#7BA3CF" },
  Transport: { icon: Car, bg: "#111E17", color: "#5CB88A" },
  Shopping: { icon: ShoppingBag, bg: "#1C1220", color: "#C87DA0" },
  Other: { icon: Package, bg: "#16181E", color: "#8891A1" },
};

export default function AddExpenseScreen({ navigation }: any) {
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<Category>("Food");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [payingUPI, setPayingUPI] = useState(false);
  const [showBlock, setShowBlock] = useState(false);
  const [blockMsg, setBlockMsg] = useState<string[]>([]);
  const [showWarning, setShowWarning] = useState(false);
  const [warningMsg, setWarningMsg] = useState<string[]>([]);

  const user = useAuthStore((s) => s.user);
  const expenses = useExpenseStore((s) => s.expenses);
  const addExpense = useExpenseStore((s) => s.addExpense);
  const limits = useLimitsStore((s) => s.limits);
  const { confirmPayment } = usePaymentStore();

  const handleSave = async () => {
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) {
      Alert.alert("Invalid amount", "Please enter a valid positive number.");
      return;
    }
    if (!user) return;

    setSaving(true);

    const result = checkLimits(expenses, limits, amt);

    if (!result.allowed) {
      setBlockMsg(result.warnings);
      setShowBlock(true);
      setSaving(false);
      return;
    }

    try {
      await addExpense(user.uid, amt, category, note.trim());

      if (result.warnings.length > 0) {
        setWarningMsg(result.warnings);
        setShowWarning(true);
      } else {
        navigation.goBack();
      }
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setSaving(false);
    }
  };

  // NEW: Handle UPI payment
  const handlePayViaUPI = async () => {
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) {
      Alert.alert("Invalid amount", "Please enter a valid positive number.");
      return;
    }
    if (!user) return;

    const result = checkLimits(expenses, limits, amt);
    if (!result.allowed) {
      setBlockMsg(result.warnings);
      setShowBlock(true);
      return;
    }

    setPayingUPI(true);
    try {
      // Initiate UPI payment
      const paymentResult = await initiateUPIPayment({
        amount: amt,
        description: `Expense: ${category}`,
        userEmail: user.email || "user@fincap.app",
        userName: user.displayName || "User",
      });

      if (paymentResult.success && paymentResult.paymentId) {
        // Log expense as paid via UPI
        await confirmPayment(user.uid, paymentResult.paymentId, {
          amount: amt,
          category,
          note: note.trim(),
          createdAt: Date.now(),
        });

        Alert.alert(
          "Success",
          "Payment confirmed! Expense logged automatically.",
          [{ text: "OK", onPress: () => navigation.goBack() }],
        );
      } else {
        Alert.alert(
          "Payment Failed",
          paymentResult.error || "Please try again.",
        );
      }
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setPayingUPI(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.inner}
        showsVerticalScrollIndicator={false}
      >
        {/* Amount Section */}
        <View style={styles.amountCard}>
          <Text style={styles.currencyLabel}>₹</Text>
          <TextInput
            style={styles.amountInput}
            placeholder="0"
            placeholderTextColor="#475569"
            keyboardType="numeric"
            value={amount}
            onChangeText={setAmount}
            autoFocus
          />
        </View>

        {/* Category Chips */}
        <Text style={styles.sectionLabel}>CATEGORY</Text>
        <View style={styles.categoryRow}>
          {CATEGORIES.map((c) => {
            const meta = categoryMeta[c] || categoryMeta.Other;
            const CatIcon = meta.icon;
            const active = category === c;
            return (
              <TouchableOpacity
                key={c}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setCategory(c)}
                activeOpacity={0.7}
              >
                <CatIcon
                  size={15}
                  color={active ? "#93C5FD" : "#64748B"}
                  strokeWidth={1.5}
                />
                <Text
                  style={[styles.chipText, active && styles.chipTextActive]}
                >
                  {c}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Note */}
        <Text style={styles.sectionLabel}>NOTE</Text>
        <TextInput
          style={styles.noteInput}
          placeholder="What was this for?"
          placeholderTextColor="#475569"
          value={note}
          onChangeText={setNote}
          multiline
        />

        {/* Dual Buttons: Manual + UPI */}
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.button, styles.buttonOutline, saving && { opacity: 0.7 }]}
            onPress={handleSave}
            disabled={saving || payingUPI}
            activeOpacity={0.85}
          >
            <Text style={[styles.buttonText, styles.buttonOutlineText]}>
              {saving ? "Saving..." : "Add Manually"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, payingUPI && { opacity: 0.7 }]}
            onPress={handlePayViaUPI}
            disabled={payingUPI || saving}
            activeOpacity={0.85}
          >
            <CreditCard size={16} color="#fff" strokeWidth={2} style={{ marginRight: 6 }} />
            <Text style={styles.buttonText}>
              {payingUPI ? "Processing..." : "Pay via UPI"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Block Modal (strictMode) */}
      <Modal visible={showBlock} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <View style={[styles.modalBadge, { backgroundColor: "#2A1215" }]}>
              <Ban size={28} color="#F87171" strokeWidth={2} />
            </View>
            <Text style={styles.modalTitle}>Limit Exceeded</Text>
            <Text style={styles.modalSub}>
              This expense exceeds your budget.
            </Text>
            {blockMsg.map((m, i) => (
              <Text key={i} style={styles.modalWarn}>
                {m}
              </Text>
            ))}
            <TouchableOpacity
              style={[styles.modalBtn, { backgroundColor: "#EF4444" }]}
              onPress={() => setShowBlock(false)}
            >
              <Text style={styles.modalBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Warning Modal (non-strict) */}
      <Modal visible={showWarning} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <View style={[styles.modalBadge, { backgroundColor: "#2D2416" }]}>
              <AlertTriangle size={28} color="#FBBF24" strokeWidth={2} />
            </View>
            <Text style={styles.modalTitle}>Saved with Warning</Text>
            <Text style={styles.modalSub}>You've gone over your limits:</Text>
            {warningMsg.map((m, i) => (
              <Text key={i} style={[styles.modalWarn, { color: "#B45309" }]}>
                {m}
              </Text>
            ))}
            <TouchableOpacity
              style={[styles.modalBtn, { backgroundColor: "#F59E0B" }]}
              onPress={() => {
                setShowWarning(false);
                navigation.goBack();
              }}
            >
              <Text style={styles.modalBtnText}>Got It</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#060910" },
  inner: { padding: 20, paddingBottom: 40 },

  amountCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0C1019",
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    borderWidth: 0.5,
    borderColor: "#151C28",
  },
  currencyLabel: {
    fontSize: 36,
    fontWeight: "300",
    color: "#374151",
    marginRight: 4,
  },
  amountInput: {
    fontSize: 44,
    fontWeight: "800",
    color: "#E2E8F0",
    minWidth: 100,
    textAlign: "center",
    padding: 0,
  },

  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#4B5563",
    letterSpacing: 1.2,
    marginBottom: 10,
    marginTop: 4,
    marginLeft: 2,
  },
  categoryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 20,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: "#0C1019",
    borderWidth: 0.5,
    borderColor: "#151C28",
  },
  chipActive: { backgroundColor: "#162035", borderColor: "#2F5A8F" },
  chipText: { fontSize: 13, fontWeight: "600", color: "#64748B" },
  chipTextActive: { color: "#93C5FD" },

  noteInput: {
    backgroundColor: "#0C1019",
    borderWidth: 0.5,
    borderColor: "#151C28",
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    color: "#E2E8F0",
    minHeight: 70,
    textAlignVertical: "top",
    marginBottom: 28,
  },

  buttonRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  button: {
    flex: 1,
    backgroundColor: "#4A7FBF",
    padding: 18,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  buttonText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  buttonOutline: {
    backgroundColor: "#12151C",
    borderWidth: 1,
    borderColor: "#4A7FBF",
  },
  buttonOutlineText: {
    color: "#4A7FBF",
  },

  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center",
    padding: 24,
  },
  modal: {
    backgroundColor: "#0C1019",
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    borderWidth: 0.5,
    borderColor: "#151C28",
  },
  modalBadge: {
    width: 64,
    height: 64,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#E2E8F0",
    marginBottom: 4,
  },
  modalSub: {
    fontSize: 13,
    color: "#4B5563",
    marginBottom: 12,
    textAlign: "center",
  },
  modalWarn: {
    fontSize: 13,
    color: "#F87171",
    marginBottom: 4,
    textAlign: "center",
  },
  modalBtn: {
    paddingHorizontal: 40,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 16,
  },
  modalBtnText: { color: "#fff", fontWeight: "700", fontSize: 14 },
});
