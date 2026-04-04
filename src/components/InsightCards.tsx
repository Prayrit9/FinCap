import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  LayoutAnimation,
  Platform,
  UIManager,
} from "react-native";
import { X, Info, AlertTriangle, AlertCircle } from "lucide-react-native";
import { Insight } from "../utils/types";

if (Platform.OS === "android") {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

interface Props {
  insights: Insight[];
}

const typeMeta: Record<
  Insight["type"],
  { bg: string; border: string; icon: React.ComponentType<any>; iconColor: string; textColor: string }
> = {
  info: {
    bg: "#0D1A2D",
    border: "#1E3A5F",
    icon: Info,
    iconColor: "#5A8AC0",
    textColor: "#93C5FD",
  },
  warning: {
    bg: "#1A1500",
    border: "#3D2E00",
    icon: AlertTriangle,
    iconColor: "#D4A054",
    textColor: "#FCD34D",
  },
  danger: {
    bg: "#200A0A",
    border: "#4A1212",
    icon: AlertCircle,
    iconColor: "#F87171",
    textColor: "#FCA5A5",
  },
};

export default function InsightCards({ insights }: Props) {
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const visible = insights.filter((i) => !dismissed.has(i.id));

  if (visible.length === 0) return null;

  const dismiss = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setDismissed((prev) => new Set([...prev, id]));
  };

  return (
    <View style={styles.container}>
      {visible.map((insight) => {
        const meta = typeMeta[insight.type];
        const Icon = meta.icon;
        return (
          <View
            key={insight.id}
            style={[
              styles.card,
              { backgroundColor: meta.bg, borderColor: meta.border },
            ]}
          >
            <Icon
              size={16}
              color={meta.iconColor}
              strokeWidth={2}
              style={styles.icon}
            />
            <Text style={[styles.message, { color: meta.textColor }]}>
              {insight.message}
            </Text>
            <TouchableOpacity
              onPress={() => dismiss(insight.id)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={14} color="#4B5563" strokeWidth={2} />
            </TouchableOpacity>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6, marginBottom: 16 },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 12,
    borderRadius: 12,
    borderWidth: 0.5,
    gap: 10,
  },
  icon: { marginTop: 1, flexShrink: 0 },
  message: { flex: 1, fontSize: 13, lineHeight: 18, fontWeight: "500" },
});
