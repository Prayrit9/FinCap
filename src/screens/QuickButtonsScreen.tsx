import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Modal,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import {
  Zap,
  Plus,
  Trash2,
  UtensilsCrossed,
  Home as HomeIcon,
  Car,
  ShoppingBag,
  Package,
} from "lucide-react-native";
import { useAuthStore } from "../stores/authStore";
import { useQuickExpenseStore } from "../stores/quickExpenseStore";
import { QuickExpense, Category, CATEGORIES } from "../utils/types";

const categoryMeta: Record<
  string,
  { icon: React.ComponentType<any>; color: string; bg: string }
> = {
  Food:      { icon: UtensilsCrossed, color: "#D4A054", bg: "#1F1A12" },
  Rent:      { icon: HomeIcon,        color: "#7BA3CF", bg: "#121A24" },
  Transport: { icon: Car,             color: "#5CB88A", bg: "#111E17" },
  Shopping:  { icon: ShoppingBag,     color: "#C87DA0", bg: "#1C1220" },
  Other:     { icon: Package,         color: "#8891A1", bg: "#16181E" },
};

export default function QuickButtonsScreen() {
  const user = useAuthStore((s) => s.user);
  const { quickExpenses, loading, subscribe, addQuickButton, deleteQuickButton } =
    useQuickExpenseStore();

  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<Category>("Food");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    const unsub = subscribe(user.uid);
    return unsub;
  }, [user?.uid]);

  const openModal = () => {
    setTitle("");
    setAmount("");
    setCategory("Food");
    setShowModal(true);
  };

  const handleCreate = async () => {
    const amt = parseFloat(amount);
    if (!title.trim()) {
      Alert.alert("Missing title", "Please enter a title for the button.");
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
        category,
      });
      setShowModal(false);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: QuickExpense) => {
    if (!user) return;
    Alert.alert(
      "Remove Button",
      `Remove "${item.title}"? The button will disappear from the home screen.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => deleteQuickButton(user.uid, item.id),
        },
      ],
    );
  };

  const renderItem = ({ item }: { item: QuickExpense }) => {
    const meta = categoryMeta[item.category] || categoryMeta.Other;
    const CatIcon = meta.icon;
    return (
      <View style={styles.row}>
        {/* Preview — looks exactly like the button on the home screen */}
        <View style={styles.previewBtn}>
          <View style={[styles.previewIcon, { backgroundColor: meta.bg }]}>
            <CatIcon size={14} color={meta.color} strokeWidth={1.5} />
          </View>
          <Text style={styles.previewTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.previewAmount}>₹{item.amount}</Text>
        </View>

        {/* Delete */}
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={() => handleDelete(item)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Trash2 size={16} color="#4B5563" strokeWidth={1.5} />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={quickExpenses}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.infoCard}>
            <Zap size={15} color="#D4A054" strokeWidth={2} />
            <Text style={styles.infoText}>
              Quick buttons appear on the home screen. Tap one to instantly log that expense — no forms needed.
            </Text>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.center}>
              <ActivityIndicator color="#5A8AC0" />
            </View>
          ) : (
            <View style={styles.empty}>
              <Zap size={36} color="#374151" strokeWidth={1.5} style={{ marginBottom: 12 }} />
              <Text style={styles.emptyTitle}>No quick buttons yet</Text>
              <Text style={styles.emptySub}>
                Create buttons for expenses you log often — coffee, metro, lunch, etc.
              </Text>
            </View>
          )
        }
      />

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={openModal} activeOpacity={0.85}>
        <Plus size={24} color="#fff" strokeWidth={2.5} />
      </TouchableOpacity>

      {/* Create Modal */}
      <Modal
        visible={showModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.overlay}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <View style={styles.modal}>
              <Text style={styles.modalTitle}>New Quick Button</Text>

              <Text style={styles.inputLabel}>BUTTON LABEL</Text>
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

              <Text style={styles.inputLabel}>EXPENSE TYPE</Text>
              <View style={styles.chipRow}>
                {CATEGORIES.map((c) => {
                  const meta = categoryMeta[c];
                  const CatIcon = meta.icon;
                  const active = category === c;
                  return (
                    <TouchableOpacity
                      key={c}
                      style={[styles.chip, active && { backgroundColor: `${meta.color}18`, borderColor: `${meta.color}50` }]}
                      onPress={() => setCategory(c)}
                      activeOpacity={0.7}
                    >
                      <CatIcon size={13} color={active ? meta.color : "#64748B"} strokeWidth={1.5} />
                      <Text style={[styles.chipText, active && { color: meta.color }]}>{c}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Live preview */}
              {title.trim() !== "" && amount !== "" && (
                <View style={styles.previewSection}>
                  <Text style={styles.previewLabel}>PREVIEW</Text>
                  <View style={styles.previewBtnLarge}>
                    <View style={[styles.previewIcon, { backgroundColor: categoryMeta[category].bg }]}>
                      {React.createElement(categoryMeta[category].icon, {
                        size: 16,
                        color: categoryMeta[category].color,
                        strokeWidth: 1.5,
                      })}
                    </View>
                    <Text style={styles.previewTitle} numberOfLines={1}>
                      {title.trim()}
                    </Text>
                    <Text style={styles.previewAmount}>
                      ₹{parseFloat(amount) > 0 ? parseFloat(amount).toFixed(0) : "0"}
                    </Text>
                  </View>
                </View>
              )}

              <View style={[styles.chipRow, { marginTop: 28 }]}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setShowModal(false)}
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                  onPress={handleCreate}
                  disabled={saving}
                >
                  <Text style={styles.saveText}>
                    {saving ? "Creating..." : "Create Button"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#060910" },
  listContent: { padding: 16, paddingBottom: 100 },
  center: { paddingTop: 60, alignItems: "center" },

  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: "#12151C",
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderWidth: 0.5,
    borderColor: "#3D2A0A",
  },
  infoText: { flex: 1, fontSize: 13, color: "#64748B", lineHeight: 18 },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 8,
  },
  previewBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#12151C",
    borderRadius: 12,
    padding: 14,
  },
  previewIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  previewTitle: { flex: 1, fontSize: 13, fontWeight: "600", color: "#E2E8F0" },
  previewAmount: { fontSize: 13, fontWeight: "700", color: "#5CB88A" },
  deleteBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#0C1019",
    borderWidth: 0.5,
    borderColor: "#151C28",
    justifyContent: "center",
    alignItems: "center",
  },

  empty: { alignItems: "center", paddingTop: 60, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: "#64748B" },
  emptySub: {
    fontSize: 13,
    color: "#374151",
    marginTop: 6,
    textAlign: "center",
    lineHeight: 18,
  },

  fab: {
    position: "absolute",
    bottom: 24,
    right: 24,
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: "#4A7FBF",
    justifyContent: "center",
    alignItems: "center",
  },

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
    paddingBottom: 44,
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
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#0D1118",
    borderWidth: 0.5,
    borderColor: "#151C28",
  },
  chipText: { fontSize: 12, fontWeight: "600", color: "#64748B" },

  previewSection: { marginTop: 20 },
  previewLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#4B5563",
    letterSpacing: 1,
    marginBottom: 8,
  },
  previewBtnLarge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#060910",
    borderRadius: 12,
    padding: 14,
    borderWidth: 0.5,
    borderColor: "#2F5A8F",
  },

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
