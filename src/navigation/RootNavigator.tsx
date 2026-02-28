import React, { useEffect } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { ActivityIndicator, View } from "react-native";
import { useAuthStore } from "../stores/authStore";
import { useExpenseStore } from "../stores/expenseStore";
import { useLimitsStore } from "../stores/limitsStore";
import AuthNavigator from "./AuthNavigator";
import AppNavigator from "./AppNavigator";

export default function RootNavigator() {
  const { user, loading, listen } = useAuthStore();

  // Listen for auth state changes
  useEffect(() => {
    const unsub = listen();
    return unsub;
  }, []);

  // Subscribe to Firestore when user is authenticated
  useEffect(() => {
    if (!user) return;
    const unsubExpenses = useExpenseStore.getState().subscribe(user.uid);
    const unsubLimits = useLimitsStore.getState().subscribe(user.uid);
    return () => {
      unsubExpenses();
      unsubLimits();
    };
  }, [user?.uid]);

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#060910",
        }}
      >
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {user ? <AppNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
