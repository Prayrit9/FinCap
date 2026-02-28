import React from "react";
import { View, Text, StyleSheet } from "react-native";

interface ProgressBarProps {
  label: string;
  spent: number;
  limit: number | null;
}

export default function ProgressBar({ label, spent, limit }: ProgressBarProps) {
  if (limit === null) return null;

  const pct = Math.min((spent / limit) * 100, 100);
  const remaining = Math.max(limit - spent, 0);
  const color = pct >= 100 ? "#D97756" : pct >= 80 ? "#D4A054" : "#5CB88A";
  const bgTint = pct >= 100 ? "#1C1210" : pct >= 80 ? "#1F1A12" : "#111E17";

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.pctBadge, { color, backgroundColor: bgTint }]}>
          {pct.toFixed(0)}%
        </Text>
      </View>
      <View style={styles.track}>
        <View
          style={[styles.fill, { width: `${pct}%`, backgroundColor: color }]}
        />
      </View>
      <View style={styles.footer}>
        <Text style={styles.spent}>₹{spent.toFixed(0)} spent</Text>
        <Text style={styles.remaining}>
          ₹{remaining.toFixed(0)} left of ₹{limit}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 16 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  label: { fontSize: 13, fontWeight: "600", color: "#64748B" },
  pctBadge: {
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: "hidden",
  },
  track: {
    height: 6,
    backgroundColor: "#141820",
    borderRadius: 3,
    overflow: "hidden",
  },
  fill: { height: 6, borderRadius: 3 },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
  spent: { fontSize: 11, color: "#64748B", fontWeight: "500" },
  remaining: { fontSize: 11, color: "#374151" },
});
