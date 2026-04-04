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
import { AlertCircle } from "lucide-react-native";
import { useAuthStore } from "../stores/authStore";
import { signInWithGoogleProxy } from "../utils/googleAuth";

export default function RegisterScreen({ navigation }: any) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [validationError, setValidationError] = useState("");
  const { register, loginWithGoogle, loading, error, clearError } =
    useAuthStore();

  const isValidEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
  const isFormValid = 
    email.trim().length > 0 && 
    password.length >= 6 && 
    confirm.length > 0 && 
    password === confirm &&
    isValidEmail(email);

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
    setValidationError("");
    if (!email.trim()) {
      setValidationError("Please enter your email address");
      return;
    }
    if (!isValidEmail(email)) {
      setValidationError("Please enter a valid email address");
      return;
    }
    if (password.length < 6) {
      setValidationError("Password must be at least 6 characters");
      return;
    }
    if (!confirm) {
      setValidationError("Please confirm your password");
      return;
    }
    if (password !== confirm) {
      setValidationError("Passwords don't match");
      return;
    }
    try {
      await register(email.trim(), password);
    } catch {}
  };

  const handleEmailChange = (t: string) => {
    clearError();
    setValidationError("");
    setEmail(t);
  };

  const handlePasswordChange = (t: string) => {
    clearError();
    setValidationError("");
    setPassword(t);
  };

  const handleConfirmChange = (t: string) => {
    clearError();
    setValidationError("");
    setConfirm(t);
  };

  const displayError = validationError || error;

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
              <AlertCircle size={16} color="#F87171" style={{ marginRight: 8 }} />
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
            onChangeText={handleEmailChange}
          />

          <Text style={styles.label}>PASSWORD</Text>
          <TextInput
            style={styles.input}
            placeholder="Min 6 characters"
            placeholderTextColor="#475569"
            secureTextEntry
            value={password}
            onChangeText={handlePasswordChange}
          />

          <Text style={styles.label}>CONFIRM PASSWORD</Text>
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor="#475569"
            secureTextEntry
            value={confirm}
            onChangeText={handleConfirmChange}
          />

          <TouchableOpacity
            style={[
              styles.primaryBtn,
              (!isFormValid || loading) && styles.primaryBtnDisabled,
            ]}
            onPress={handleRegister}
            disabled={!isFormValid || loading}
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
              setValidationError("");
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
    backgroundColor: "rgba(239, 68, 68, 0.08)",
    borderLeftWidth: 3,
    borderLeftColor: "#EF4444",
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    flexDirection: "row",
    alignItems: "flex-start",
  },
  errorText: { color: "#F87171", fontSize: 13, lineHeight: 18, flex: 1 },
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
  primaryBtnDisabled: {
    backgroundColor: "#2A4A7F",
    opacity: 0.6,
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
