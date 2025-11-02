import { FontAwesome } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import { createMaterialTopTabNavigator } from "@react-navigation/material-top-tabs";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "../../lib/supabase";

// --- TYPESCRIPT TYPES ---
type Employee = {
  id: number;
  name: string;
  department: string;
  default_shift: string;
  payroll: string; // The new payroll column
};

type DailyAttendance = {
  id: number;
  employee_id: number;
  attendance_date: string;
  status: "Present" | "On Break";
  punch_in: string;
  punch_out: string | null;
};

type AttendanceBreak = {
  id: number;
  attendance_id: number;
  break_start: string;
  break_end: string | null;
};

type DisplayEmployee = Employee & {
  attendance_id: number | null;
  active_break_id: number | null;
  current_status: "in" | "out" | "break";
};

const Tab = createMaterialTopTabNavigator();
const today = new Date().toISOString().split("T")[0];

// --- REUSABLE ATTENDANCE LIST COMPONENT ---
// This component contains the logic for a single attendance list.
// It will be rendered inside each tab.
function PayrollAttendanceList({ payrollType }: { payrollType: string }) {
  const [masterEmployees, setMasterEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [todaysAttendance, setTodaysAttendance] = useState<
    Map<number, DailyAttendance>
  >(new Map());
  const [activeBreaks, setActiveBreaks] = useState<
    Map<number, AttendanceBreak>
  >(new Map());

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDept, setSelectedDept] = useState<string | null>(null);
  const [selectedShift, setSelectedShift] = useState("Day");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchData = async () => {
    try {
      // 1. Fetch employees filtered by the payrollType for this tab
      const { data: employeesData, error: employeesError } = await supabase
        .from("employees")
        .select("*")
        .eq("is_active", true)
        .eq("payroll", payrollType);

      if (employeesError) throw employeesError;
      const employees: Employee[] = employeesData || [];
      setMasterEmployees(employees);

      // 2. Get unique departments for this payroll type
      const uniqueDepts = [
        ...new Set(employees.map((e) => e.department)),
      ].sort();
      setDepartments(uniqueDepts);
      if (uniqueDepts.length > 0 && !selectedDept) {
        setSelectedDept(uniqueDepts[0]);
      }

      const employeeIds = employees.map((e) => e.id);
      if (employeeIds.length === 0) {
        setLoading(false);
        setRefreshing(false);
        return; // No employees, no need to fetch attendance
      }

      // 3. Fetch attendance only for these employees on this date
      const { data: attendanceData, error: attendanceError } = await supabase
        .from("daily_attendance")
        .select("*")
        .eq("attendance_date", today)
        .in("employee_id", employeeIds);

      if (attendanceError) throw attendanceError;

      const attendanceMap = new Map<number, DailyAttendance>();
      (attendanceData || []).forEach((att) =>
        attendanceMap.set(att.employee_id, att)
      );
      setTodaysAttendance(attendanceMap);

      // 4. Fetch active breaks for today's attendance
      const todaysAttendanceIds = (attendanceData || []).map((att) => att.id);
      if (todaysAttendanceIds.length > 0) {
        const { data: breaksData, error: breaksError } = await supabase
          .from("attendance_breaks")
          .select("*")
          .in("attendance_id", todaysAttendanceIds)
          .is("break_end", null);

        if (breaksError) throw breaksError;

        const breaksMap = new Map<number, AttendanceBreak>();
        (breaksData || []).forEach((brk) =>
          breaksMap.set(brk.attendance_id, brk)
        );
        setActiveBreaks(breaksMap);
      } else {
        setActiveBreaks(new Map());
      }
    } catch (error: any) {
      Alert.alert("Error", "Failed to fetch data.");
      console.error(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchData();
    }, [payrollType])
  );
  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  // This logic is now filtered by payrollType from the start
  const filteredAndCombinedEmployees = useMemo((): DisplayEmployee[] => {
    return masterEmployees
      .filter(
        (emp) =>
          (selectedDept ? emp.department === selectedDept : true) &&
          emp.default_shift === selectedShift &&
          emp.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
      .map((emp) => {
        const attendanceRecord = todaysAttendance.get(emp.id);
        const activeBreakRecord = attendanceRecord
          ? activeBreaks.get(attendanceRecord.id)
          : null;

        let current_status: "in" | "out" | "break" = "out";
        if (attendanceRecord) {
          if (attendanceRecord.punch_out) {
            current_status = "out";
          } else if (activeBreakRecord) {
            current_status = "break";
          } else {
            current_status = "in";
          }
        }
        return {
          ...emp,
          attendance_id: attendanceRecord?.id || null,
          active_break_id: activeBreakRecord?.id || null,
          current_status,
        };
      });
  }, [
    masterEmployees,
    todaysAttendance,
    activeBreaks,
    selectedDept,
    selectedShift,
    searchQuery,
  ]);

  // --- (All handlePunchIn, handlePunchOut, handleStartBreak, handleEndBreak functions are identical to before) ---
  const handlePunchIn = async (employeeId: number) => {
    try {
      const { data, error } = await supabase
        .from("daily_attendance")
        .insert({
          employee_id: employeeId,
          attendance_date: today,
          status: "Present",
          punch_in: new Date().toISOString(),
        })
        .select()
        .single();
      if (error) throw error;
      setTodaysAttendance((prev) => new Map(prev).set(employeeId, data));
    } catch (error: any) {
      Alert.alert("Error", "Failed to punch in.");
    }
  };
  const handlePunchOut = async (employeeId: number, attendanceId: number) => {
    if (activeBreaks.has(attendanceId)) {
      Alert.alert(
        "Action Denied",
        "Please end the current break before punching out."
      );
      return;
    }
    try {
      const { data, error } = await supabase
        .from("daily_attendance")
        .update({ punch_out: new Date().toISOString(), status: "Present" })
        .eq("id", attendanceId)
        .select()
        .single();
      if (error) throw error;
      setTodaysAttendance((prev) => new Map(prev).set(employeeId, data));
    } catch (error: any) {
      Alert.alert("Error", "Failed to punch out.");
    }
  };
  const handleStartBreak = async (employeeId: number, attendanceId: number) => {
    try {
      const [breakRes, attendanceRes] = await Promise.all([
        supabase
          .from("attendance_breaks")
          .insert({
            attendance_id: attendanceId,
            break_start: new Date().toISOString(),
          })
          .select()
          .single(),
        supabase
          .from("daily_attendance")
          .update({ status: "On Break" })
          .eq("id", attendanceId)
          .select()
          .single(),
      ]);
      if (breakRes.error) throw breakRes.error;
      if (attendanceRes.error) throw attendanceRes.error;
      setActiveBreaks((prev) => new Map(prev).set(attendanceId, breakRes.data));
      setTodaysAttendance((prev) =>
        new Map(prev).set(employeeId, attendanceRes.data)
      );
    } catch (error: any) {
      Alert.alert("Error", "Failed to start break.");
    }
  };
  const handleEndBreak = async (
    employeeId: number,
    attendanceId: number,
    breakId: number
  ) => {
    try {
      const [breakRes, attendanceRes] = await Promise.all([
        supabase
          .from("attendance_breaks")
          .update({ break_end: new Date().toISOString() })
          .eq("id", breakId),
        supabase
          .from("daily_attendance")
          .update({ status: "Present" })
          .eq("id", attendanceId)
          .select()
          .single(),
      ]);
      if (breakRes.error) throw breakRes.error;
      if (attendanceRes.error) throw attendanceRes.error;
      setActiveBreaks((prev) => {
        const newMap = new Map(prev);
        newMap.delete(attendanceId);
        return newMap;
      });
      setTodaysAttendance((prev) =>
        new Map(prev).set(employeeId, attendanceRes.data)
      );
    } catch (error: any) {
      Alert.alert("Error", "Failed to end break.");
    }
  };

  if (loading) {
    return <ActivityIndicator size="large" style={styles.centered} />;
  }

  return (
    <View style={styles.container}>
      {/* Filters (Pickers and Search) */}
      <View style={styles.filtersContainer}>
        <View style={styles.pickerWrapper}>
          <Picker
            selectedValue={selectedDept}
            onValueChange={(itemValue) => setSelectedDept(itemValue)}
          >
            <Picker.Item label="All Departments" value={null} />
            {departments.map((dept) => (
              <Picker.Item key={dept} label={dept} value={dept} />
            ))}
          </Picker>
        </View>
        <View style={styles.pickerWrapper}>
          <Picker
            selectedValue={selectedShift}
            onValueChange={(itemValue) => setSelectedShift(itemValue)}
          >
            <Picker.Item label="Day Shift" value="A" />
            <Picker.Item label="Night Shift" value="B" />
          </Picker>
        </View>
      </View>
      <View style={styles.searchContainer}>
        <FontAwesome
          name="search"
          size={18}
          color="#999"
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search employee name..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Employee List */}
      <FlatList
        data={filteredAndCombinedEmployees}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <View style={styles.employeeCard}>
            <View>
              <Text style={styles.employeeName}>{item.name}</Text>
              <Text style={styles.employeeDept}>{item.department}</Text>
            </View>
            <View style={styles.buttonContainer}>
              {item.current_status === "out" && (
                <TouchableOpacity
                  style={[styles.button, styles.punchInButton]}
                  onPress={() => handlePunchIn(item.id)}
                >
                  <FontAwesome name="sign-in" size={16} color="#fff" />
                  <Text style={styles.buttonText}>Punch In</Text>
                </TouchableOpacity>
              )}
              {item.current_status === "in" && (
                <>
                  <TouchableOpacity
                    style={[styles.button, styles.punchOutButton]}
                    onPress={() => handlePunchOut(item.id, item.attendance_id!)}
                  >
                    <FontAwesome name="sign-out" size={16} color="#fff" />
                    <Text style={styles.buttonText}>Punch Out</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.button, styles.breakStartButton]}
                    onPress={() =>
                      handleStartBreak(item.id, item.attendance_id!)
                    }
                  >
                    <FontAwesome name="coffee" size={16} color="#fff" />
                    <Text style={styles.buttonText}>Start Break</Text>
                  </TouchableOpacity>
                </>
              )}
              {item.current_status === "break" && (
                <TouchableOpacity
                  style={[styles.button, styles.breakEndButton]}
                  onPress={() =>
                    handleEndBreak(
                      item.id,
                      item.attendance_id!,
                      item.active_break_id!
                    )
                  }
                >
                  <FontAwesome name="play" size={16} color="#fff" />
                  <Text style={styles.buttonText}>End Break</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <Text style={styles.emptyListText}>
            No employees found for this filter.
          </Text>
        }
      />
    </View>
  );
}

// --- MAIN ATTENDANCE SCREEN (NOW A TAB NAVIGATOR) ---
export default function AttendanceScreenLayout() {
  const [payrollTypes, setPayrollTypes] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPayrollTypes = async () => {
      try {
        // Fetch distinct payroll types from the employees table
        const { data, error } = await supabase
          .from("employees")
          .select("payroll", { count: "exact", head: false })
          .neq("payroll", null);

        if (error) throw error;

        // Get unique, sorted payroll types
        const uniqueTypes = [
          ...new Set((data || []).map((item) => item.payroll)),
        ].sort();

        // Ensure "COMPANY" is always first if it exists
        const companyIndex = uniqueTypes.indexOf("COMPANY");
        if (companyIndex > 0) {
          uniqueTypes.splice(companyIndex, 1);
          uniqueTypes.unshift("COMPANY");
        }

        setPayrollTypes(uniqueTypes);
      } catch (error: any) {
        Alert.alert("Error", "Failed to load payroll types.");
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchPayrollTypes();
  }, []);

  if (loading) {
    return <ActivityIndicator size="large" style={styles.centered} />;
  }

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <Tab.Navigator
        screenOptions={{
          tabBarActiveTintColor: "#007AFF",
          tabBarLabelStyle: { fontSize: 13, fontWeight: "bold" },
          tabBarIndicatorStyle: { backgroundColor: "#007AFF" },
          tabBarScrollEnabled: true, // Allow tabs to scroll if many
          tabBarItemStyle: { width: "auto", paddingHorizontal: 15 }, // Fit content
        }}
      >
        {payrollTypes.map((payrollType) => (
          <Tab.Screen
            key={payrollType}
            name={payrollType}
            options={{
              title: payrollType.replace("_", " ").toLocaleUpperCase(),
            }}
          >
            {/* Pass the payrollType as a prop to the list component */}
            {() => <PayrollAttendanceList payrollType={payrollType} />}
          </Tab.Screen>
        ))}
      </Tab.Navigator>
    </SafeAreaView>
  );
}

// --- STYLESHEET (remains the same) ---
const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  container: { flex: 1, backgroundColor: "#F7F9FC" },
  filtersContainer: {
    flexDirection: "row",
    padding: 10,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  pickerWrapper: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    marginHorizontal: 5,
    justifyContent: "center",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    margin: 15,
    borderRadius: 8,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: "#eee",
  },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, height: 45, fontSize: 16 },
  employeeCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 15,
    marginHorizontal: 15,
    marginBottom: 10,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  employeeName: { fontSize: 18, fontWeight: "600", color: "#333" },
  employeeDept: { fontSize: 14, color: "#777", marginTop: 4 },
  buttonContainer: { flexDirection: "row", alignItems: "center" },
  button: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginLeft: 8,
  },
  buttonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
    marginLeft: 6,
  },
  punchInButton: { backgroundColor: "#28a745" },
  punchOutButton: { backgroundColor: "#dc3545" },
  breakStartButton: { backgroundColor: "#ffc107" },
  breakEndButton: { backgroundColor: "#17a2b8" },
  emptyListText: {
    textAlign: "center",
    marginTop: 50,
    fontSize: 16,
    color: "#888",
  },
});
