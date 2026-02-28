import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useAuthStore } from "../stores/authStore";
import { signInWithGoogleProxy } from "../utils/googleAuth";

export default function RegisterScreen({ navigation }: any) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const { register, loginWithGoogle, loading, error, clearError } =
    useAuthStore();
  const [localError, setLocalError] = useState("");

  const handleGoogleSignIn = async () => {
    try {
      const idToken = await signInWithGoogleProxy();
      if (idToken) {
        await loginWithGoogle(idToken);
      }
    } catch (e) {
      console.error("Google sign-in error:", e);
    }
  };

  const handleRegister = async () => {
    setLocalError("");
    if (!email.trim() || !password) {
      setLocalError("Please fill all fields.");
      return;
    }
    if (password.length < 6) {
      setLocalError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setLocalError("Passwords don't match.");
      return;
    }
    try {
      await register(email.trim(), password);
    } catch {}
  };

  const displayError = localError || error;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <Text style={styles.logoMark}>
            <Text style={styles.logoFin}>fin</Text>
            <Text style={styles.logoCap}>cap</Text>
          </Text>
          <Text style={styles.subtitle}>Start tracking your expenses</Text>
        </View>

        <View style={styles.formCard}>
          {displayError && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{displayError}</Text>
            </View>
          )}

          <Text style={styles.label}>EMAIL</Text>
          <TextInput
            style={styles.input}
            placeholder="you@example.com"
            placeholderTextColor="#475569"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={(t) => {
              clearError();
              setLocalError("");
              setEmail(t);
            }}
          />

          <Text style={styles.label}>PASSWORD</Text>
          <TextInput
            style={styles.input}
            placeholder="Min 6 characters"
            placeholderTextColor="#475569"
            secureTextEntry
            value={password}
            onChangeText={(t) => {
              clearError();
              setLocalError("");
              setPassword(t);
            }}
          />

          <Text style={styles.label}>CONFIRM PASSWORD</Text>
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor="#475569"
            secureTextEntry
            value={confirm}
            onChangeText={(t) => {
              setLocalError("");
              setConfirm(t);
            }}
          />

          <TouchableOpacity
            style={[styles.primaryBtn, loading && { opacity: 0.7 }]}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryBtnText}>Create Account</Text>
            )}
          </TouchableOpacity>

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or continue with</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity
            style={styles.googleBtn}
            onPress={handleGoogleSignIn}
            disabled={loading}
            activeOpacity={0.7}
          >
            <Text style={styles.googleG}>G</Text>
            <Text style={styles.googleLabel}>Google</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.testBtn}
            onPress={() => {
              clearError();
              setLocalError("");
              setEmail("test@fincap.com");
              setPassword("test123456");
              setConfirm("test123456");
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.testBtnText}>Fill Test Credentials</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.bottomBar}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.linkText}>
              Already have an account?{" "}
              <Text style={styles.linkBold}>Log in</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#060910" },
  scrollContent: { flexGrow: 1 },
  hero: { alignItems: "center", paddingTop: 64, paddingBottom: 28 },
  logoMark: { fontSize: 34, letterSpacing: -1.2, marginBottom: 4 },
  logoFin: { fontWeight: "300", color: "#64748B" },
  logoCap: { fontWeight: "800", color: "#E2E8F0" },
  subtitle: { fontSize: 14, color: "#374151", marginTop: 2 },
  formCard: {
    backgroundColor: "#0C1019",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 8,
  },
  errorBox: {
    backgroundColor: "#120E10",
    borderLeftWidth: 2,
    borderLeftColor: "#EF4444",
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  errorText: { color: "#F87171", fontSize: 13, lineHeight: 18 },
  label: {
    fontSize: 11,
    fontWeight: "700",
    color: "#4B5563",
    marginBottom: 6,
    marginTop: 14,
    letterSpacing: 0.8,
  },
  input: {
    backgroundColor: "#090D15",
    borderWidth: 0.5,
    borderColor: "#151C28",
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    color: "#E2E8F0",
  },
  primaryBtn: {
    backgroundColor: "#4A7FBF",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 24,
  },
  primaryBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 20,
  },
  dividerLine: { flex: 1, height: 0.5, backgroundColor: "#151C28" },
  dividerText: { marginHorizontal: 12, color: "#374151", fontSize: 12 },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#090D15",
    padding: 14,
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: "#151C28",
    gap: 10,
  },
  googleG: { fontSize: 16, fontWeight: "bold", color: "#4285F4" },
  googleLabel: { fontSize: 14, fontWeight: "600", color: "#64748B" },
  testBtn: { alignItems: "center", padding: 12, marginTop: 8 },
  testBtnText: {
    fontSize: 12,
    color: "#374151",
    textDecorationLine: "underline",
  },
  bottomBar: {
    backgroundColor: "#0C1019",
    paddingBottom: 40,
    alignItems: "center",
  },
  linkText: { fontSize: 13, color: "#4B5563" },
  linkBold: { color: "#5A8AC0", fontWeight: "700" },
});
