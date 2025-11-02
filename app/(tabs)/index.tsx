import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function DashboardScreen() {
  // Get the current date and time to display
  // We'll make this update in real-time in a future step
  const now = new Date();
  const date = now.toLocaleDateString("en-IN"); // Indian date format
  const time = now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    // The main container view. 'flex: 1' makes it fill the whole screen.
    <SafeAreaView style={styles.container}>
      {/* The main title of the app */}
      <Text style={styles.title}>Shell Laminates Pvt. Ltd.</Text>
      <Text style={styles.title}>Gate Operations</Text>

      {/* A friendly welcome message */}
      <Text style={styles.subtitle}>Welcome, Operator!</Text>

      {/* A card-like view to show the date and time */}
      <View style={styles.card}>
        <Text style={styles.cardText}>Date: {date}</Text>
        <Text style={styles.cardText}>Time: {time}</Text>
      </View>
    </SafeAreaView>
  );
}

// This is where all the styling for our components lives.
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f0f2f5", // A light grey background
    alignItems: "center", // Center items horizontally
    justifyContent: "center", // Center items vertically
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#1c2a48", // A dark blue color
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 20,
    color: "#555",
    marginBottom: 40,
  },
  card: {
    backgroundColor: "#ffffff", // White background for the card
    borderRadius: 10,
    padding: 20,
    width: "90%",
    alignItems: "center",
    // Add a subtle shadow for depth
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardText: {
    fontSize: 18,
    color: "#333",
    marginVertical: 5,
  },
});
