import React, { useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import {
  UtensilsCrossed,
  Home as HomeIcon,
  Car,
  ShoppingBag,
  Package,
  BarChart3,
  Wallet,
  Plus,
  Repeat2,
} from "lucide-react-native";
import { useExpenseStore } from "../stores/expenseStore";
import { useLimitsStore } from "../stores/limitsStore";
import { useAuthStore } from "../stores/authStore";
import { useRecurringStore } from "../stores/recurringStore";
import { useQuickExpenseStore } from "../stores/quickExpenseStore";
import { getSpendingSummary } from "../utils/limitChecker";
import { calculateInsights } from "../utils/insightEngine";
import ProgressBar from "../components/ProgressBar";
import InsightCards from "../components/InsightCards";
import QuickAddPanel from "../components/QuickAddPanel";
import { Expense } from "../utils/types";

function formatDate(ts: number) {
  const d = new Date(ts);
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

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

export default function DashboardScreen() {
  const { expenses, loading: expLoading } = useExpenseStore();
  const { limits, loading: limLoading } = useLimitsStore();
  const user = useAuthStore((s) => s.user);
  const { subscribe: subRecurring, processRecurring } = useRecurringStore();
  const { subscribe: subQuick } = useQuickExpenseStore();
  const navigation = useNavigation<any>();

  // Subscribe to recurring + quick expense collections
  useEffect(() => {
    if (!user) return;
    const unsubRecurring = subRecurring(user.uid);
    const unsubQuick = subQuick(user.uid);
    return () => {
      unsubRecurring();
      unsubQuick();
    };
  }, [user?.uid]);

  // Auto-process recurring expenses once on mount
  useEffect(() => {
    if (!user) return;
    processRecurring(user.uid).catch((e) =>
      console.error("processRecurring error:", e.message),
    );
  }, [user?.uid]);

  if (expLoading || limLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  const { dailySpent, weeklySpent, monthlySpent } =
    getSpendingSummary(expenses);

  const insights = calculateInsights(expenses, limits);

  const renderExpense = ({ item }: { item: Expense }) => {
    const meta = categoryMeta[item.category] || categoryMeta.Other;
    const CatIcon = meta.icon;
    return (
      <View style={styles.expenseRow}>
        <View style={[styles.emojiCircle, { backgroundColor: meta.bg }]}>
          <CatIcon size={18} color={meta.color} strokeWidth={1.5} />
        </View>
        <View style={styles.expenseInfo}>
          <View style={styles.expenseTopRow}>
            <Text style={styles.expenseCategory}>{item.category}</Text>
            {item.isRecurring && (
              <View style={styles.recurringBadge}>
                <Repeat2 size={10} color="#7BA3CF" strokeWidth={2} />
                <Text style={styles.recurringLabel}>Auto</Text>
              </View>
            )}
            {item.isQuick && (
              <View style={styles.quickBadge}>
                <Text style={styles.quickLabel}>Quick</Text>
              </View>
            )}
          </View>
          {item.note ? (
            <Text style={styles.expenseNote} numberOfLines={1}>
              {item.note}
            </Text>
          ) : null}
          <Text style={styles.expenseDate}>{formatDate(item.createdAt)}</Text>
        </View>
        <Text style={styles.expenseAmount}>-₹{item.amount.toFixed(0)}</Text>
      </View>
    );
  };

  const Header = () => (
    <View>
      {/* Summary Cards */}
      <View style={styles.cardsRow}>
        {[
          { label: "Today", value: dailySpent, accent: "#D4A054" },
          { label: "Week", value: weeklySpent, accent: "#7BA3CF" },
          { label: "Month", value: monthlySpent, accent: "#5CB88A" },
        ].map((c) => (
          <View
            key={c.label}
            style={[
              styles.card,
              { borderLeftWidth: 2, borderLeftColor: c.accent },
            ]}
          >
            <Text style={styles.cardLabel}>{c.label}</Text>
            <Text style={styles.cardValue}>₹{c.value.toFixed(0)}</Text>
          </View>
        ))}
      </View>

      {/* Insight Cards */}
      {insights.length > 0 && <InsightCards insights={insights} />}

      {/* Progress Section */}
      {(limits.dailyLimit !== null ||
        limits.weeklyLimit !== null ||
        limits.monthlyLimit !== null) && (
        <View style={styles.progressSection}>
          <Text style={styles.sectionLabel}>Budget Progress</Text>
          <ProgressBar
            label="Daily"
            spent={dailySpent}
            limit={limits.dailyLimit}
          />
          <ProgressBar
            label="Weekly"
            spent={weeklySpent}
            limit={limits.weeklyLimit}
          />
          <ProgressBar
            label="Monthly"
            spent={monthlySpent}
            limit={limits.monthlyLimit}
          />
        </View>
      )}
      {limits.dailyLimit === null &&
        limits.weeklyLimit === null &&
        limits.monthlyLimit === null && (
          <View style={styles.noLimitsCard}>
            <BarChart3
              size={28}
              color="#64748B"
              strokeWidth={1.5}
              style={{ marginBottom: 8 }}
            />
            <Text style={styles.noLimitsText}>
              Set spending limits in the Limits tab to track your budget
            </Text>
          </View>
        )}

      {/* Quick Add Section */}
      <QuickAddPanel />

      <Text style={styles.sectionLabel}>Recent Transactions</Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <FlatList
        style={styles.list}
        contentContainerStyle={styles.listContent}
        data={expenses}
        keyExtractor={(item) => item.id}
        renderItem={renderExpense}
        ListHeaderComponent={Header}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Wallet
              size={40}
              color="#475569"
              strokeWidth={1.5}
              style={{ marginBottom: 12 }}
            />
            <Text style={styles.emptyTitle}>No expenses yet</Text>
            <Text style={styles.emptySubtitle}>
              Tap + to add your first expense
            </Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate("AddExpense")}
        activeOpacity={0.85}
      >
        <Plus size={26} color="#fff" strokeWidth={2.5} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#060910" },
  list: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 100 },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#060910",
  },

  cardsRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  card: {
    flex: 1,
    backgroundColor: "#12151C",
    padding: 16,
    borderRadius: 14,
  },
  cardLabel: {
    fontSize: 11,
    fontWeight: "500",
    color: "#4B5563",
    marginBottom: 4,
  },
  cardValue: { fontSize: 20, fontWeight: "800", color: "#E2E8F0" },

  progressSection: {
    backgroundColor: "#0C1019",
    padding: 18,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 0.5,
    borderColor: "#151C28",
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748B",
    marginBottom: 14,
    letterSpacing: 0.3,
  },

  noLimitsCard: {
    backgroundColor: "#12151C",
    padding: 20,
    borderRadius: 14,
    marginBottom: 16,
    alignItems: "center",
  },
  noLimitsText: {
    fontSize: 13,
    color: "#4B5563",
    textAlign: "center",
    lineHeight: 18,
  },

  expenseRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0C1019",
    padding: 14,
    borderRadius: 12,
    marginBottom: 6,
    borderWidth: 0.5,
    borderColor: "#151C28",
  },
  emojiCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#111827",
    justifyContent: "center",
    alignItems: "center",
  },
  expenseInfo: { flex: 1, marginLeft: 12 },
  expenseCategory: { fontSize: 14, fontWeight: "600", color: "#E2E8F0" },
  expenseTopRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  recurringBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#121A24",
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 5,
  },
  recurringLabel: { fontSize: 9, color: "#7BA3CF", fontWeight: "600" },
  quickBadge: {
    backgroundColor: "#111E17",
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 5,
  },
  quickLabel: { fontSize: 9, color: "#5CB88A", fontWeight: "600" },
  expenseNote: { fontSize: 12, color: "#4B5563", marginTop: 1 },
  expenseDate: { fontSize: 11, color: "#374151", marginTop: 2 },
  expenseAmount: { fontSize: 15, fontWeight: "700", color: "#D97756" },

  emptyBox: { alignItems: "center", paddingVertical: 40 },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: "#64748B" },
  emptySubtitle: { fontSize: 13, color: "#374151", marginTop: 4 },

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
});
