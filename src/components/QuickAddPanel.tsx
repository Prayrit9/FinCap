import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  ScrollView,
  Alert,
  ToastAndroid,
  Platform,
} from "react-native";
import {
  Plus,
  Zap,
  Trash2,
  UtensilsCrossed,
  Home as HomeIcon,
  Car,
  ShoppingBag,
  Package,
} from "lucide-react-native";
import { useAuthStore } from "../stores/authStore";
import { useQuickExpenseStore } from "../stores/quickExpenseStore";
import { useExpenseStore } from "../stores/expenseStore";
import { useLimitsStore } from "../stores/limitsStore";
import { QuickExpense, Category, CATEGORIES } from "../utils/types";

const categoryMeta: Record<
  string,
  { icon: React.ComponentType<any>; color: string; bg: string }
> = {
  Food: { icon: UtensilsCrossed, color: "#D4A054", bg: "#1F1A12" },
  Rent: { icon: HomeIcon, color: "#7BA3CF", bg: "#121A24" },
  Transport: { icon: Car, color: "#5CB88A", bg: "#111E17" },
  Shopping: { icon: ShoppingBag, color: "#C87DA0", bg: "#1C1220" },
  Other: { icon: Package, color: "#8891A1", bg: "#16181E" },
};

function showToast(msg: string) {
  if (Platform.OS === "android") {
    ToastAndroid.show(msg, ToastAndroid.SHORT);
  }
}

export default function QuickAddPanel() {
  const user = useAuthStore((s) => s.user);
  const { quickExpenses, tapQuickExpense, addQuickButton, deleteQuickButton } =
    useQuickExpenseStore();
  const expenses = useExpenseStore((s) => s.expenses);
  const limits = useLimitsStore((s) => s.limits);

  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<Category>("Food");
  const [saving, setSaving] = useState(false);
  const [tapping, setTapping] = useState<string | null>(null);

  const handleTap = async (quick: QuickExpense) => {
    if (!user || tapping) return;
    setTapping(quick.id);
    try {
      const { allowed, warnings } = await tapQuickExpense(
        user.uid,
        quick,
        expenses,
        limits,
      );
      if (!allowed) {
        Alert.alert(
          "Limit Exceeded",
          warnings.join("\n"),
          [{ text: "OK" }],
        );
      } else {
        showToast(`✓ ₹${quick.amount} added for ${quick.title}`);
        if (warnings.length > 0) {
          Alert.alert("Added with Warning", warnings.join("\n"));
        }
      }
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setTapping(null);
    }
  };

  const handleCreate = async () => {
    const amt = parseFloat(amount);
    if (!title.trim()) {
      Alert.alert("Missing title", "Please enter a title.");
      return;
    }
    if (isNaN(amt) || amt <= 0) {
      Alert.alert("Invalid amount", "Please enter a valid amount.");
      return;
    }
    if (!user) return;
    setSaving(true);
    try {
      await addQuickButton(user.uid, {
        title: title.trim(),
        amount: amt,
        category: selectedCategory,
      });
      setShowModal(false);
      setTitle("");
      setAmount("");
      setSelectedCategory("Food");
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (quick: QuickExpense) => {
    if (!user) return;
    Alert.alert(
      "Delete Quick Button",
      `Remove "${quick.title}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteQuickButton(user.uid, quick.id),
        },
      ],
    );
  };

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Zap size={14} color="#D4A054" strokeWidth={2} />
          <Text style={styles.sectionLabel}>QUICK ADD</Text>
        </View>
        <TouchableOpacity
          onPress={() => setShowModal(true)}
          style={styles.addBtn}
          activeOpacity={0.7}
        >
          <Plus size={13} color="#5A8AC0" strokeWidth={2.5} />
          <Text style={styles.addBtnText}>New</Text>
        </TouchableOpacity>
      </View>

      {quickExpenses.length === 0 ? (
        <TouchableOpacity
          style={styles.emptyCard}
          onPress={() => setShowModal(true)}
          activeOpacity={0.7}
        >
          <Plus size={18} color="#374151" strokeWidth={1.5} />
          <Text style={styles.emptyText}>
            Tap + New to create your first quick button
          </Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.grid}>
          {quickExpenses.map((q) => {
            const meta = categoryMeta[q.category] || categoryMeta.Other;
            const CatIcon = meta.icon;
            const isActive = tapping === q.id;
            return (
              <TouchableOpacity
                key={q.id}
                style={[styles.quickBtn, isActive && styles.quickBtnActive]}
                onPress={() => handleTap(q)}
                onLongPress={() => handleDelete(q)}
                activeOpacity={0.75}
                delayLongPress={600}
              >
                <View
                  style={[
                    styles.quickBtnIcon,
                    { backgroundColor: meta.bg },
                  ]}
                >
                  <CatIcon size={14} color={meta.color} strokeWidth={1.5} />
                </View>
                <Text style={styles.quickBtnTitle} numberOfLines={1}>
                  {q.title}
                </Text>
                <Text style={styles.quickBtnAmount}>₹{q.amount}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Create Modal */}
      <Modal
        visible={showModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>New Quick Button</Text>

            <Text style={styles.inputLabel}>TITLE</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Metro, Coffee, Lunch"
              placeholderTextColor="#374151"
              value={title}
              onChangeText={setTitle}
              autoFocus
            />

            <Text style={styles.inputLabel}>AMOUNT (₹)</Text>
            <TextInput
              style={styles.input}
              placeholder="0"
              placeholderTextColor="#374151"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />

            <Text style={styles.inputLabel}>CATEGORY</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginBottom: 20 }}
            >
              <View style={styles.chipRow}>
                {CATEGORIES.map((c) => {
                  const meta = categoryMeta[c];
                  const CatIcon = meta.icon;
                  const active = selectedCategory === c;
                  return (
                    <TouchableOpacity
                      key={c}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setSelectedCategory(c)}
                      activeOpacity={0.7}
                    >
                      <CatIcon
                        size={13}
                        color={active ? "#93C5FD" : "#64748B"}
                        strokeWidth={1.5}
                      />
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {c}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => {
                  setShowModal(false);
                  setTitle("");
                  setAmount("");
                }}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                onPress={handleCreate}
                disabled={saving}
              >
                <Text style={styles.saveText}>
                  {saving ? "Saving..." : "Create"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 16 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 6 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#4B5563",
    letterSpacing: 1.2,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: "#12151C",
    borderRadius: 8,
  },
  addBtnText: { fontSize: 12, fontWeight: "600", color: "#5A8AC0" },

  emptyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#12151C",
    padding: 14,
    borderRadius: 12,
  },
  emptyText: { fontSize: 13, color: "#374151", flex: 1 },

  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  quickBtn: {
    width: "47%",
    backgroundColor: "#12151C",
    borderRadius: 12,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  quickBtnActive: { opacity: 0.6 },
  quickBtnIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  quickBtnTitle: { flex: 1, fontSize: 13, fontWeight: "600", color: "#E2E8F0" },
  quickBtnAmount: { fontSize: 12, fontWeight: "700", color: "#5CB88A" },

  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "flex-end",
  },
  modal: {
    backgroundColor: "#0C1019",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 36,
    borderWidth: 0.5,
    borderColor: "#151C28",
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#E2E8F0",
    marginBottom: 20,
    textAlign: "center",
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#4B5563",
    letterSpacing: 1,
    marginBottom: 6,
    marginTop: 2,
  },
  input: {
    backgroundColor: "#060910",
    borderWidth: 0.5,
    borderColor: "#151C28",
    borderRadius: 10,
    padding: 14,
    color: "#E2E8F0",
    fontSize: 15,
    marginBottom: 16,
  },
  chipRow: { flexDirection: "row", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: "#12151C",
  },
  chipActive: { backgroundColor: "#162035", borderColor: "#2F5A8F" },
  chipText: { fontSize: 12, fontWeight: "600", color: "#64748B" },
  chipTextActive: { color: "#93C5FD" },

  modalButtons: { flexDirection: "row", gap: 10, marginTop: 4 },
  cancelBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: "#0D1118",
    alignItems: "center",
    borderWidth: 0.5,
    borderColor: "#151C28",
  },
  cancelText: { color: "#64748B", fontWeight: "600", fontSize: 14 },
  saveBtn: {
    flex: 2,
    padding: 14,
    borderRadius: 12,
    backgroundColor: "#4A7FBF",
    alignItems: "center",
  },
  saveText: { color: "#fff", fontWeight: "700", fontSize: 14 },
});
