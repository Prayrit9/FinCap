import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Alert,
  ScrollView,
} from "react-native";
import { Sun, Calendar, CalendarDays, RotateCcw } from "lucide-react-native";
import { useAuthStore } from "../stores/authStore";
import { useLimitsStore } from "../stores/limitsStore";
import { Limits, DEFAULT_LIMITS } from "../utils/types";

const limitFields = [
  {
    key: "daily",
    label: "Daily",
    icon: Sun,
    color: "#D4A054",
    placeholder: "500",
    desc: "Per day spending cap",
  },
  {
    key: "weekly",
    label: "Weekly",
    icon: Calendar,
    color: "#7BA3CF",
    placeholder: "3,000",
    desc: "Per week spending cap",
  },
  {
    key: "monthly",
    label: "Monthly",
    icon: CalendarDays,
    color: "#5CB88A",
    placeholder: "10,000",
    desc: "Per month spending cap",
  },
] as const;

export default function SetLimitsScreen() {
  const user = useAuthStore((s) => s.user);
  const { limits, updateLimits } = useLimitsStore();

  const [daily, setDaily] = useState(
    limits.dailyLimit !== null ? String(limits.dailyLimit) : "",
  );
  const [weekly, setWeekly] = useState(
    limits.weeklyLimit !== null ? String(limits.weeklyLimit) : "",
  );
  const [monthly, setMonthly] = useState(
    limits.monthlyLimit !== null ? String(limits.monthlyLimit) : "",
  );
  const [strict, setStrict] = useState(limits.strictMode);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDaily(limits.dailyLimit !== null ? String(limits.dailyLimit) : "");
    setWeekly(limits.weeklyLimit !== null ? String(limits.weeklyLimit) : "");
    setMonthly(limits.monthlyLimit !== null ? String(limits.monthlyLimit) : "");
    setStrict(limits.strictMode);
  }, [limits]);

  const parseLimit = (val: string): number | null => {
    if (!val.trim()) return null;
    const n = parseFloat(val);
    return isNaN(n) || n <= 0 ? null : n;
  };

  const vals = { daily, weekly, monthly };
  const setters = { daily: setDaily, weekly: setWeekly, monthly: setMonthly };

  const hasLimits =
    daily.trim() !== "" || weekly.trim() !== "" || monthly.trim() !== "" || strict;

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const newLimits: Limits = {
      dailyLimit: parseLimit(daily),
      weeklyLimit: parseLimit(weekly),
      monthlyLimit: parseLimit(monthly),
      strictMode: strict,
    };
    try {
      await updateLimits(user.uid, newLimits);
      Alert.alert("Saved", "Your spending limits have been updated.");
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleResetAll = () => {
    if (!user) return;

    Alert.alert(
      "Reset All Limits?",
      "This will clear all spending limits and disable strict mode.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: async () => {
            setSaving(true);
            try {
              await updateLimits(user.uid, DEFAULT_LIMITS);
              setDaily("");
              setWeekly("");
              setMonthly("");
              setStrict(false);
              Alert.alert("Reset", "All limits have been cleared.");
            } catch (e: any) {
              Alert.alert("Error", e.message);
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.heading}>Spending Limits</Text>
      <Text style={styles.sub}>
        Leave blank to disable. Set strict mode to hard-block overshooting.
      </Text>

      {limitFields.map((f) => {
        const LimitIcon = f.icon;
        return (
          <View
            key={f.key}
            style={[
              styles.limitCard,
              { borderLeftWidth: 2, borderLeftColor: f.color + "33" },
            ]}
          >
            <View style={styles.limitHeader}>
              <View style={styles.limitIconCircle}>
                <LimitIcon size={18} color={f.color} strokeWidth={1.5} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.limitLabel}>{f.label} Limit</Text>
                <Text style={styles.limitDesc}>{f.desc}</Text>
              </View>
            </View>
            <View style={styles.inputRow}>
              <Text style={styles.rupee}>₹</Text>
              <TextInput
                style={styles.input}
                placeholder={f.placeholder}
                placeholderTextColor="#475569"
                keyboardType="numeric"
                value={vals[f.key]}
                onChangeText={setters[f.key]}
              />
            </View>
          </View>
        );
      })}

      {/* Strict Mode Toggle */}
      <View style={styles.strictCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.strictLabel}>Strict Mode</Text>
          <Text style={styles.strictDesc}>
            When enabled, expenses exceeding limits will be blocked entirely.
          </Text>
        </View>
        <Switch
          value={strict}
          onValueChange={setStrict}
          trackColor={{ false: "#1E293B", true: "#1D4ED8" }}
          thumbColor={strict ? "#3B82F6" : "#475569"}
        />
      </View>

      <TouchableOpacity
        style={[styles.button, saving && { opacity: 0.7 }]}
        onPress={handleSave}
        disabled={saving}
        activeOpacity={0.85}
      >
        <Text style={styles.buttonText}>
          {saving ? "Saving..." : "Save Limits"}
        </Text>
      </TouchableOpacity>

      {/* Reset All Limits */}
      {hasLimits && (
        <TouchableOpacity
          style={styles.resetBtn}
          onPress={handleResetAll}
          activeOpacity={0.75}
        >
          <RotateCcw size={14} color="#F87171" strokeWidth={2} />
          <Text style={styles.resetText}>Reset All Limits</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#060910" },
  content: { padding: 20, paddingBottom: 40 },
  heading: {
    fontSize: 22,
    fontWeight: "800",
    color: "#E2E8F0",
    marginBottom: 4,
  },
  sub: { fontSize: 13, color: "#4B5563", marginBottom: 24, lineHeight: 18 },

  limitCard: {
    backgroundColor: "#0C1019",
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    borderWidth: 0.5,
    borderColor: "#151C28",
  },
  limitHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 14,
  },
  limitIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#141820",
    justifyContent: "center",
    alignItems: "center",
  },

  limitLabel: { fontSize: 14, fontWeight: "700", color: "#E2E8F0" },
  limitDesc: { fontSize: 12, color: "#4B5563", marginTop: 1 },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#090D15",
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: "#151C28",
    paddingHorizontal: 14,
  },
  rupee: { fontSize: 18, fontWeight: "600", color: "#374151", marginRight: 4 },
  input: {
    flex: 1,
    fontSize: 18,
    fontWeight: "700",
    color: "#E2E8F0",
    padding: 14,
  },

  strictCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0C1019",
    borderRadius: 14,
    padding: 16,
    marginBottom: 28,
    marginTop: 4,
    borderWidth: 0.5,
    borderColor: "#151C28",
  },
  strictLabel: { fontSize: 14, fontWeight: "700", color: "#E2E8F0" },
  strictDesc: {
    fontSize: 12,
    color: "#4B5563",
    marginTop: 2,
    lineHeight: 16,
    paddingRight: 12,
  },

  button: {
    backgroundColor: "#4A7FBF",
    padding: 18,
    borderRadius: 14,
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontSize: 15, fontWeight: "700" },

  resetBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 16,
    padding: 14,
    borderRadius: 12,
    backgroundColor: "#161012",
    borderWidth: 0.5,
    borderColor: "#2A1A1E",
  },
  resetText: {
    color: "#F87171",
    fontSize: 14,
    fontWeight: "600",
  },
});
