import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Switch,
  Modal,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import {
  RepeatIcon,
  Plus,
  Trash2,
  UtensilsCrossed,
  Home as HomeIcon,
  Car,
  ShoppingBag,
  Package,
  CalendarClock,
  Pencil,
  TrendingUp,
} from "lucide-react-native";
import { useAuthStore } from "../stores/authStore";
import { useRecurringStore } from "../stores/recurringStore";
import { getPeriodStarts } from "../utils/dateHelpers";
import {
  RecurringExpense,
  RecurringFrequency,
  Category,
  CATEGORIES,
} from "../utils/types";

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

const frequencyLabels: Record<RecurringFrequency, string> = {
  daily: "Every Day",
  weekly: "Every Week",
  monthly: "Every Month",
};

const frequencyColors: Record<RecurringFrequency, string> = {
  daily: "#5CB88A",
  weekly: "#7BA3CF",
  monthly: "#C87DA0",
};

/** Monthly cost equivalent: daily×30, weekly×4.33, monthly×1 */
function monthlyEquivalent(item: RecurringExpense): number {
  switch (item.frequency) {
    case "daily":   return item.amount * 30;
    case "weekly":  return item.amount * 4.33;
    case "monthly": return item.amount;
  }
}

/** Human-readable label for when the expense will next be processed. */
function getNextDueLabel(item: RecurringExpense): string {
  if (!item.active) return "Paused";
  const { dayStart, weekStart, monthStart } = getPeriodStarts();
  const MS_DAY  = 86_400_000;
  const MS_WEEK = 7 * MS_DAY;

  const nextMonthStart = new Date(
    new Date(monthStart).getFullYear(),
    new Date(monthStart).getMonth() + 1,
    1,
  ).getTime();

  let nextTs: number;
  const last = item.lastProcessed ?? item.startDate - 1;

  switch (item.frequency) {
    case "daily":
      if (last < dayStart) return "Due today";
      nextTs = dayStart + MS_DAY;
      break;
    case "weekly":
      if (last < weekStart) return "Due this week";
      nextTs = weekStart + MS_WEEK;
      break;
    case "monthly":
      if (last < monthStart) return "Due this month";
      nextTs = nextMonthStart;
      break;
    default:
      return "";
  }

  const days = Math.ceil((nextTs - Date.now()) / MS_DAY);
  if (days <= 1) return "Due tomorrow";
  if (days < 7)  return `Due in ${days} days`;
  const d = new Date(nextTs);
  return `Due ${d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
}

export default function RecurringExpensesScreen() {
  const user = useAuthStore((s) => s.user);
  const { recurringExpenses, loading, subscribe, addRecurring, editRecurring, toggleActive, deleteRecurring, processRecurring } =
    useRecurringStore();

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<RecurringExpense | null>(null);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [category, setCategory] = useState<Category>("Food");
  const [frequency, setFrequency] = useState<RecurringFrequency>("monthly");
  const [saving, setSaving] = useState(false);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!user) return;
    const unsub = subscribe(user.uid);
    return unsub;
  }, [user?.uid]);

  const openAdd = () => {
    setEditingItem(null);
    resetForm();
    setShowModal(true);
  };

  const openEdit = (item: RecurringExpense) => {
    setEditingItem(item);
    setTitle(item.title);
    setAmount(String(item.amount));
    setNote(item.note ?? "");
    setCategory(item.category);
    setFrequency(item.frequency);
    setShowModal(true);
  };

  const handleSave = async () => {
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
      if (editingItem) {
        await editRecurring(user.uid, editingItem.id, {
          title: title.trim(),
          amount: amt,
          category,
          frequency,
          note: note.trim() || undefined,
        });
      } else {
        await addRecurring(user.uid, {
          title: title.trim(),
          amount: amt,
          category,
          frequency,
          note: note.trim() || undefined,
          startDate: Date.now(),
          active: true,
        });
      }
      setShowModal(false);
      resetForm();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setTitle("");
    setAmount("");
    setNote("");
    setCategory("Food");
    setFrequency("monthly");
    setEditingItem(null);
  };

  const handleDelete = (item: RecurringExpense) => {
    if (!user) return;
    Alert.alert(
      "Delete Recurring Expense",
      `Remove "${item.title}"? This won't delete past expenses.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteRecurring(user.uid, item.id),
        },
      ],
    );
  };

  const handleProcessNow = async () => {
    if (!user) return;
    setProcessing(true);
    try {
      await processRecurring(user.uid);
      Alert.alert("Done", "Due recurring expenses have been processed.");
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setProcessing(false);
    }
  };

  // Sort: active first, then by monthly equivalent descending
  const sortedExpenses = [...recurringExpenses].sort((a, b) => {
    if (a.active !== b.active) return a.active ? -1 : 1;
    return monthlyEquivalent(b) - monthlyEquivalent(a);
  });

  const totalMonthly = recurringExpenses
    .filter((e) => e.active)
    .reduce((sum, e) => sum + monthlyEquivalent(e), 0);

  const renderItem = ({ item }: { item: RecurringExpense }) => {
    const meta = categoryMeta[item.category] || categoryMeta.Other;
    const CatIcon = meta.icon;
    const freqColor = frequencyColors[item.frequency];
    const nextDue = getNextDueLabel(item);
    const isDueNow = nextDue === "Due today" || nextDue === "Due this week" || nextDue === "Due this month";
    return (
      <TouchableOpacity
        style={[styles.card, !item.active && styles.cardInactive]}
        onPress={() => openEdit(item)}
        activeOpacity={0.75}
      >
        <View style={[styles.cardIcon, { backgroundColor: meta.bg }]}>
          <CatIcon size={18} color={meta.color} strokeWidth={1.5} />
        </View>
        <View style={styles.cardBody}>
          <View style={styles.cardTitleRow}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Pencil size={12} color="#374151" strokeWidth={1.5} style={{ marginLeft: 6 }} />
          </View>
          {item.note ? (
            <Text style={styles.cardNote} numberOfLines={1}>{item.note}</Text>
          ) : null}
          <View style={styles.cardMeta}>
            <View
              style={[styles.freqBadge, { backgroundColor: `${freqColor}18`, borderColor: `${freqColor}40` }]}
            >
              <Text style={[styles.freqText, { color: freqColor }]}>
                {frequencyLabels[item.frequency]}
              </Text>
            </View>
            <Text style={[styles.nextDueText, isDueNow && styles.nextDueSoon]}>
              {nextDue}
            </Text>
          </View>
        </View>
        <View style={styles.cardRight}>
          <Text style={styles.cardAmount}>₹{item.amount}</Text>
          {item.frequency !== "monthly" && (
            <Text style={styles.cardMonthly}>≈ ₹{Math.round(monthlyEquivalent(item))}/mo</Text>
          )}
          <View style={styles.cardActions}>
            <Switch
              value={item.active}
              onValueChange={(val) => {
                if (user) void toggleActive(user.uid, item.id, val);
              }}
              trackColor={{ false: "#1C2333", true: "#1A3A2A" }}
              thumbColor={item.active ? "#5CB88A" : "#374151"}
              ios_backgroundColor="#1C2333"
              style={{ transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }] }}
            />
            <TouchableOpacity
              onPress={() => handleDelete(item)}
              style={styles.deleteBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Trash2 size={14} color="#4B5563" strokeWidth={1.5} />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={sortedExpenses}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            {/* Summary card */}
            {recurringExpenses.length > 0 && (
              <View style={styles.summaryCard}>
                <View style={styles.summaryLeft}>
                  <TrendingUp size={15} color="#7BA3CF" strokeWidth={1.5} />
                  <View>
                    <Text style={styles.summaryLabel}>Monthly commitment</Text>
                    <Text style={styles.summaryAmount}>
                      ₹{Math.round(totalMonthly).toLocaleString("en-IN")}
                    </Text>
                  </View>
                </View>
                <View style={styles.summaryRight}>
                  <Text style={styles.summaryCount}>
                    {recurringExpenses.filter((e) => e.active).length} active
                  </Text>
                  <TouchableOpacity
                    style={[styles.processBtn, processing && { opacity: 0.6 }]}
                    onPress={handleProcessNow}
                    disabled={processing}
                  >
                    {processing ? (
                      <ActivityIndicator size="small" color="#5CB88A" />
                    ) : (
                      <Text style={styles.processBtnText}>Run now</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}
            <View style={styles.infoCard}>
              <CalendarClock size={16} color="#7BA3CF" strokeWidth={1.5} />
              <Text style={styles.infoText}>
                Expenses are auto-added at the start of each period. Tap a card to edit. Toggle to pause.
              </Text>
            </View>
          </>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.center}>
              <ActivityIndicator color="#5A8AC0" />
            </View>
          ) : (
            <View style={styles.emptyState}>
              <RepeatIcon
                size={36}
                color="#374151"
                strokeWidth={1.5}
                style={{ marginBottom: 12 }}
              />
              <Text style={styles.emptyTitle}>No recurring expenses</Text>
              <Text style={styles.emptySub}>
                Add recurring bills like rent, metro passes, or subscriptions.
              </Text>
            </View>
          )
        }
      />

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={openAdd}
        activeOpacity={0.85}
      >
        <Plus size={24} color="#fff" strokeWidth={2.5} />
      </TouchableOpacity>

      {/* Add Modal */}
      <Modal
        visible={showModal}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setShowModal(false);
          resetForm();
        }}
      >
        <View style={styles.overlay}>
          <ScrollView>
            <View style={styles.modal}>
              <Text style={styles.modalTitle}>
                {editingItem ? "Edit Recurring Expense" : "New Recurring Expense"}
              </Text>

              <Text style={styles.inputLabel}>TITLE</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Monthly Rent, Daily Metro"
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

              <Text style={styles.inputLabel}>NOTE (optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. ICICI auto-debit, account #4520"
                placeholderTextColor="#374151"
                value={note}
                onChangeText={setNote}
              />

              <Text style={styles.inputLabel}>FREQUENCY</Text>
              <View style={styles.chipRow}>
                {(["daily", "weekly", "monthly"] as RecurringFrequency[]).map(
                  (f) => {
                    const active = frequency === f;
                    const col = frequencyColors[f];
                    return (
                      <TouchableOpacity
                        key={f}
                        style={[
                          styles.chip,
                          active && {
                            backgroundColor: `${col}18`,
                            borderColor: `${col}60`,
                          },
                        ]}
                        onPress={() => setFrequency(f)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            active && { color: col },
                          ]}
                        >
                          {frequencyLabels[f]}
                        </Text>
                      </TouchableOpacity>
                    );
                  },
                )}
              </View>

              <Text style={[styles.inputLabel, { marginTop: 16 }]}>
                CATEGORY
              </Text>
              <View style={styles.chipRow}>
                {CATEGORIES.map((c) => {
                  const meta = categoryMeta[c];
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

              <View style={[styles.chipRow, { marginTop: 28 }]}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                  onPress={handleSave}
                  disabled={saving}
                >
                  <Text style={styles.saveText}>
                    {saving ? "Saving..." : editingItem ? "Save Changes" : "Add Recurring"}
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
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: "#64748B",
    lineHeight: 18,
  },

  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#12151C",
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    gap: 12,
  },
  cardInactive: { opacity: 0.5 },
  cardIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: 14, fontWeight: "600", color: "#E2E8F0" },
  cardMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  freqBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  freqText: { fontSize: 11, fontWeight: "600" },
  cardCategory: { fontSize: 11, color: "#4B5563" },

  cardRight: { alignItems: "flex-end", gap: 4 },
  cardAmount: { fontSize: 15, fontWeight: "700", color: "#5CB88A" },
  cardMonthly: { fontSize: 10, color: "#374151", fontWeight: "500" },
  cardActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  deleteBtn: {
    padding: 4,
  },
  cardTitleRow: { flexDirection: "row", alignItems: "center" },
  cardNote: { fontSize: 11, color: "#4B5563", marginTop: 1, marginBottom: 2 },
  nextDueText: { fontSize: 11, color: "#4B5563" },
  nextDueSoon: { color: "#F59E0B" },

  summaryCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#0D1A2D",
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    borderWidth: 0.5,
    borderColor: "#1E3A5F",
  },
  summaryLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  summaryRight: { alignItems: "flex-end", gap: 6 },
  summaryLabel: { fontSize: 11, color: "#64748B", fontWeight: "600", letterSpacing: 0.5 },
  summaryAmount: { fontSize: 20, fontWeight: "800", color: "#E2E8F0" },
  summaryCount: { fontSize: 11, color: "#4B5563" },
  processBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#111E17",
    borderWidth: 0.5,
    borderColor: "#5CB88A40",
  },
  processBtnText: { fontSize: 12, fontWeight: "700", color: "#5CB88A" },

  emptyState: { alignItems: "center", paddingTop: 60, paddingHorizontal: 32 },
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
    backgroundColor: "#12151C",
  },
  chipActive: { backgroundColor: "#162035", borderColor: "#2F5A8F" },
  chipText: { fontSize: 12, fontWeight: "600", color: "#64748B" },
  chipTextActive: { color: "#93C5FD" },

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
