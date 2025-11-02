import { createMaterialTopTabNavigator } from "@react-navigation/material-top-tabs";
import { SafeAreaView } from "react-native-safe-area-context";

// Import your screen components directly
import EntryFormScreen from "../purchase/EntryFormScreen";
import RecentEntriesScreen from "../purchase/RecentEntriesScreen";

const Tab = createMaterialTopTabNavigator();

export default function PurchaseEntryLayout() {
  return (
    // SafeAreaView ensures the content doesn't overlap with the device's notch or status bar
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <Tab.Navigator
        screenOptions={{
          tabBarActiveTintColor: "#007AFF",
          tabBarLabelStyle: { fontSize: 14, fontWeight: "bold" },
          tabBarIndicatorStyle: { backgroundColor: "#007AFF" },
        }}
      >
        <Tab.Screen
          name="RecentEntries"
          component={RecentEntriesScreen} // Point directly to the imported component
          options={{ title: "Recent Entries" }}
        />
        <Tab.Screen
          name="EntryForm"
          component={EntryFormScreen} // Point directly to the imported component
          options={{ title: "New Entry" }}
        />
      </Tab.Navigator>
    </SafeAreaView>
  );
}
