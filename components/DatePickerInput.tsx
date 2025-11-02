// DatePickerInput.tsx
import { FontAwesome } from "@expo/vector-icons"; // Assuming you use expo-icons
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import React, { useState } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface DatePickerInputProps {
  onDateChange: (date: Date) => void;
}

const DatePickerInput: React.FC<DatePickerInputProps> = ({ onDateChange }) => {
  // Set the default date to the current date
  const [date, setDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);

  const handleDateChange = (
    event: DateTimePickerEvent,
    selectedDate?: Date
  ) => {
    // We must hide the picker first on Android
    setShowPicker(Platform.OS === "ios");

    if (event.type === "set" && selectedDate) {
      const currentDate = selectedDate;
      setDate(currentDate);
      onDateChange(currentDate); // Pass the selected date to the parent component
    }
  };

  const showDatepicker = () => {
    setShowPicker(true);
  };

  return (
    <View>
      <TouchableOpacity
        onPress={showDatepicker}
        style={styles.datePickerButton}
      >
        <FontAwesome name="calendar" size={20} color="#333" />
        <Text style={styles.datePickerText}>
          {/* This acts as the placeholder and displays the selected date */}
          {date.toLocaleDateString()}
        </Text>
      </TouchableOpacity>

      {showPicker && (
        <DateTimePicker
          testID="dateTimePicker"
          value={date}
          mode="date"
          is24Hour={true}
          display="default"
          onChange={handleDateChange}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  datePickerButton: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ccc",
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 5,
    backgroundColor: "#f9f9f9",
  },
  datePickerText: {
    marginLeft: 10,
    fontSize: 16,
    color: "#333",
  },
});

export default DatePickerInput;
