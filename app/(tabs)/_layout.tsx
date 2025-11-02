import { FontAwesome } from "@expo/vector-icons"; // Import an icon library
import { Tabs } from "expo-router";
import React from "react";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "#1E90FF", // A nice blue color for the active tab
        headerShown: false, // We will create our own header in the screen
      }}
    >
      <Tabs.Screen
        name="index" // This is the file name: index.tsx
        options={{
          title: "Dashboard", // This is the name shown in the tab bar
          tabBarIcon: ({ color }) => (
            <FontAwesome size={28} name="home" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="purchaseEntryScreen" // This is the file name: purchaseEntryScreen.tsx
        options={{
          title: "Purchase", // This is the name shown in the tab bar
          tabBarIcon: ({ color }) => (
            <FontAwesome size={28} name="truck" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="attendance" // This is the file name: attendance.tsx
        options={{
          title: "Attendance", // This is the name shown in the tab bar
          tabBarIcon: ({ color }) => (
            <FontAwesome size={28} name="check-circle" color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
