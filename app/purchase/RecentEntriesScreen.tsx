import { FontAwesome } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../../lib/supabase";

// Define the type for a purchase entry to match your table
type PurchaseEntry = {
  id: number;
  created_at: string;
  category: string;
  date_of_entry: string;
  supplier_name: string;
  vehicle_number: string;
  invoice_number: string;
  status: string;
};

const EntryCard = ({
  item,
  onUpdate,
}: {
  item: PurchaseEntry;
  onUpdate: (id: number) => void;
}) => {
  const statusStyle =
    item.status === "Completed" ? styles.statusCompleted : styles.statusPending;
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>
          {item.category} - {item.vehicle_number || "N/A"}
        </Text>
        <View style={[styles.statusBadge, statusStyle]}>
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.detailText}>
          <FontAwesome name="user" /> {item.supplier_name}
        </Text>
        <Text style={styles.detailText}>
          <FontAwesome name="calendar" />{" "}
          {new Date(item.date_of_entry).toLocaleDateString()}
        </Text>
        <Text style={styles.detailText}>
          <FontAwesome name="file-text-o" />{" "}
          {item.invoice_number || "No Invoice #"}
        </Text>
      </View>
      <TouchableOpacity
        style={styles.updateButton}
        onPress={() => onUpdate(item.id)}
      >
        <Text style={styles.updateButtonText}>Update Details</Text>
      </TouchableOpacity>
    </View>
  );
};

export default function RecentEntriesScreen() {
  const [entries, setEntries] = useState<PurchaseEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const fetchEntries = async () => {
    try {
      // 1. Calculate the date for 3 days ago
      const threeDaysAgo = new Date();
      threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
      const threeDaysAgoISOString = threeDaysAgo.toISOString().split("T")[0]; // Format: YYYY-MM-DD

      // 2. Modify the Supabase query with new filters
      const { data, error } = await supabase
        .from("purchase_entry")
        .select("*")
        .eq("status", "Pending Exit") // Filter 1: Only pending entries
        .gte("date_of_entry", threeDaysAgoISOString) // Filter 2: Not older than 3 days
        .order("created_at", { ascending: false }) // Show newest first
        .limit(50);

      if (error) throw error;
      setEntries(data || []);
    } catch (error: any) {
      Alert.alert("Error", "Failed to fetch recent entries.");
      console.error(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // useFocusEffect runs every time the screen comes into view
  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchEntries();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchEntries();
  };

  const handleUpdate = (id: number) => {
    // Navigate to the form screen, passing the ID of the entry to edit
    router.push({ pathname: "/purchase/EntryFormScreen", params: { id } });
  };

  if (loading) {
    return <ActivityIndicator size="large" style={styles.centered} />;
  }

  if (entries.length === 0) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyText}>
          No pending entries found from the last 3 days.
        </Text>
        <Text style={styles.emptySubText}>Pull down to refresh.</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={entries}
      keyExtractor={(item) => item.id.toString()}
      renderItem={({ item }) => (
        <EntryCard item={item} onUpdate={handleUpdate} />
      )}
      style={styles.container}
      contentContainerStyle={{ paddingVertical: 10 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    />
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F7F9FC",
  },
  container: { flex: 1, backgroundColor: "#F7F9FC" },
  emptyText: {
    fontSize: 18,
    color: "#666",
    textAlign: "center",
    paddingHorizontal: 20,
  },
  emptySubText: { fontSize: 14, color: "#999", marginTop: 8 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 20,
    marginHorizontal: 15,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  cardTitle: { fontSize: 18, fontWeight: "600", color: "#333" },
  cardBody: { marginBottom: 15 },
  detailText: { fontSize: 15, color: "#555", marginBottom: 5 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusPending: { backgroundColor: "#FFF3CD" },
  statusCompleted: { backgroundColor: "#D4EDDA" },
  statusText: { fontSize: 12, fontWeight: "bold", color: "#555" },
  updateButton: {
    backgroundColor: "#007AFF",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  updateButtonText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
});
