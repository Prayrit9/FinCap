import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Mail, Lock, Fingerprint, LogOut, Repeat2, ChevronRight, Zap } from "lucide-react-native";
import { useAuthStore } from "../stores/authStore";
import { useNavigation } from "@react-navigation/native";

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();
  const navigation = useNavigation<any>();
  const initial = user?.email?.charAt(0).toUpperCase() || "U";
  const email = user?.email || "";

  return (
    <View style={styles.screen}>
      {/* Hero */}
      <View style={styles.hero}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <Text style={styles.emailText}>{email}</Text>
        <Text style={styles.memberSince}>FinCap Member</Text>
      </View>

      {/* Info Cards */}
      <View style={styles.body}>
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <View style={[styles.iconCircle, { backgroundColor: "#121A24" }]}>
              <Mail size={16} color="#7BA3CF" strokeWidth={1.5} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Email</Text>
              <Text style={styles.infoValue}>{email}</Text>
            </View>
          </View>
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <View style={[styles.iconCircle, { backgroundColor: "#1F1A12" }]}>
              <Lock size={16} color="#D4A054" strokeWidth={1.5} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Authentication</Text>
              <Text style={styles.infoValue}>
                {user?.providerData?.[0]?.providerId === "google.com"
                  ? "Google"
                  : "Email & Password"}
              </Text>
            </View>
          </View>
        </View>



        {/* Recurring Expenses */}
        <TouchableOpacity
          style={styles.infoCard}
          onPress={() => navigation.navigate("RecurringExpenses")}
          activeOpacity={0.75}
        >
          <View style={styles.infoRow}>
            <View style={[styles.iconCircle, { backgroundColor: "#121A24" }]}>
              <Repeat2 size={16} color="#7BA3CF" strokeWidth={1.5} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>MANAGE</Text>
              <Text style={styles.infoValue}>Recurring Expenses</Text>
            </View>
            <ChevronRight size={16} color="#374151" strokeWidth={1.5} />
          </View>
        </TouchableOpacity>

        {/* Quick Buttons */}
        <TouchableOpacity
          style={styles.infoCard}
          onPress={() => navigation.navigate("QuickButtons")}
          activeOpacity={0.75}
        >
          <View style={styles.infoRow}>
            <View style={[styles.iconCircle, { backgroundColor: "#1A130A" }]}>
              <Zap size={16} color="#D4A054" strokeWidth={1.5} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>MANAGE</Text>
              <Text style={styles.infoValue}>Quick Buttons</Text>
            </View>
            <ChevronRight size={16} color="#374151" strokeWidth={1.5} />
          </View>
        </TouchableOpacity>

        {/* Logout */}
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={logout}
          activeOpacity={0.85}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <LogOut size={16} color="#F87171" strokeWidth={1.5} />
            <Text style={styles.logoutText}>Log Out</Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#060910" },
  hero: {
    backgroundColor: "#12151C",
    paddingTop: 48,
    paddingBottom: 32,
    alignItems: "center",
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: "#162035",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#243551",
  },
  avatarText: { color: "#8AACC8", fontSize: 30, fontWeight: "800" },
  emailText: { color: "#E2E8F0", fontSize: 15, fontWeight: "600" },
  memberSince: { color: "#374151", fontSize: 12, marginTop: 4 },

  body: { padding: 20, marginTop: 4 },
  infoCard: {
    backgroundColor: "#12151C",
    borderRadius: 14,
    padding: 16,
    marginBottom: 8,
  },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },

  infoLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#4B5563",
    letterSpacing: 0.5,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#E2E8F0",
    marginTop: 1,
  },

  logoutBtn: {
    backgroundColor: "#161012",
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 24,
    borderWidth: 0.5,
    borderColor: "#2A1A1E",
  },
  logoutText: { color: "#D97756", fontSize: 15, fontWeight: "700" },
});
