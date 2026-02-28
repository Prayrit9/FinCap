import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { View, Text, StyleSheet, Platform } from "react-native";
import { Home, BarChart3, User } from "lucide-react-native";
import DashboardScreen from "../screens/DashboardScreen";
import AddExpenseScreen from "../screens/AddExpenseScreen";
import SetLimitsScreen from "../screens/SetLimitsScreen";
import ProfileScreen from "../screens/ProfileScreen";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function DashboardStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: "#060910" },
        headerTintColor: "#E2E8F0",
        headerTitleStyle: { fontWeight: "700", fontSize: 17 },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: "#060910" },
      }}
    >
      <Stack.Screen
        name="DashboardHome"
        component={DashboardScreen}
        options={{
          headerTitle: () => (
            <Text style={ts.logoMark}>
              <Text style={ts.logoFin}>fin</Text>
              <Text style={ts.logoCap}>cap</Text>
            </Text>
          ),
        }}
      />
      <Stack.Screen
        name="AddExpense"
        component={AddExpenseScreen}
        options={{ title: "Add Expense" }}
      />
    </Stack.Navigator>
  );
}

const tabIcons: Record<string, React.ComponentType<any>> = {
  Home,
  Limits: BarChart3,
  Profile: User,
};

export default function AppNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused }) => {
          const Icon = tabIcons[route.name] || Home;
          return (
            <View style={ts.iconOuter}>
              <View style={[ts.iconWrap, focused && ts.iconWrapActive]}>
                <Icon
                  size={20}
                  color={focused ? "#5A8AC0" : "#475569"}
                  strokeWidth={2}
                />
              </View>
              {focused && <View style={ts.activeDot} />}
            </View>
          );
        },
        tabBarLabel: () => null,
        tabBarStyle: {
          backgroundColor: "#080B12",
          borderTopWidth: 0.5,
          borderTopColor: "#151C28",
          height: Platform.OS === "ios" ? 84 : 60,
          paddingTop: 6,
        },
      })}
    >
      <Tab.Screen name="Home" component={DashboardStack} />
      <Tab.Screen
        name="Limits"
        component={SetLimitsScreen}
        options={{
          headerShown: true,
          headerStyle: { backgroundColor: "#060910" },
          headerShadowVisible: false,
          headerTitleStyle: {
            fontWeight: "700",
            color: "#E2E8F0",
            fontSize: 17,
          },
          title: " ",
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ headerShown: false }}
      />
    </Tab.Navigator>
  );
}

const ts = StyleSheet.create({
  iconOuter: { alignItems: "center" },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  iconWrapActive: { backgroundColor: "#121824" },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#5A8AC0",
    marginTop: 4,
  },
  logoMark: { fontSize: 26, letterSpacing: -0.8 },
  logoFin: { fontWeight: "300", color: "#64748B" },
  logoCap: { fontWeight: "800", color: "#E2E8F0" },
});
