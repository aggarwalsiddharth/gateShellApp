import { FontAwesome } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Picker } from "@react-native-picker/picker";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native"; // Keep Linking
import { supabase } from "../../lib/supabase";
// Removed react-native-share and expo-file-system imports

// --- TYPES ---
type FormData = {
  dateOfEntry: Date;
  supplierName: string;
  vehicleNumber: string;
  invoiceNumber: string;
  grossWeight: string;
  grossWeightPic: string | null;
  billPics: string[];
  tareWeight: string;
  tareWeightPic: string | null;
  itemPic: string | null;
};

type ConfigData = {
  categories: string[];
  suppliersByCategory: { [key: string]: string[] };
};

// --- (Helper & Styled Components remain the same) ---
const Card = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <View style={styles.card}>
    <Text style={styles.cardTitle}>{title}</Text>
    {children}
  </View>
);
const FormInput = ({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = "default",
}: any) => (
  <View style={styles.inputGroup}>
    <Text style={styles.label}>{label}</Text>
    <TextInput
      style={styles.input}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#999"
      keyboardType={keyboardType}
    />
  </View>
);
const FormPicker = ({ label, selectedValue, onValueChange, items }: any) => (
  <View style={styles.inputGroup}>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.pickerContainer}>
      <Picker
        selectedValue={selectedValue}
        onValueChange={onValueChange}
        itemStyle={{ height: 120 }}
      >
        {items.map((item: string) => (
          <Picker.Item key={item} label={item} value={item} />
        ))}
      </Picker>
    </View>
  </View>
);
const DatePickerComponent = ({
  label,
  date,
  onDateChange,
}: {
  label: string;
  date: Date;
  onDateChange: (event: any, selectedDate?: Date) => void;
}) => {
  const [show, setShow] = useState(false);
  const showPicker = () => setShow(true);
  const onPickerChange = (event: any, selectedDate?: Date) => {
    setShow(Platform.OS === "ios");
    if (selectedDate) {
      onDateChange(event, selectedDate);
    }
  };
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity onPress={showPicker} style={styles.input}>
        <Text style={styles.inputText}>{date.toLocaleDateString()}</Text>
      </TouchableOpacity>
      {show && (
        <DateTimePicker
          value={date}
          mode="date"
          display="default"
          onChange={onPickerChange}
        />
      )}
    </View>
  );
};
const ImagePickerComponent = ({
  label,
  imageUri,
  onImagePicked,
}: {
  label: string;
  imageUri: string | null;
  onImagePicked: (uri: string | null) => void;
}) => {
  const handlePickImage = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissionResult.granted) {
      alert("Camera permission is required!");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.5 });
    if (!result.canceled) onImagePicked(result.assets[0].uri);
  };
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity
        style={styles.imagePickerContainer}
        onPress={handlePickImage}
      >
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.imagePreview} />
        ) : (
          <View style={styles.imagePlaceholder}>
            <FontAwesome name="camera" size={30} color="#ccc" />
            <Text style={styles.imagePlaceholderText}>Tap to capture</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
};
const MultiImagePickerComponent = ({
  label,
  imageUris,
  onImagesChanged,
}: {
  label: string;
  imageUris: string[];
  onImagesChanged: (uris: string[]) => void;
}) => {
  const handleAddImage = async () => {
    const result = await ImagePicker.launchCameraAsync({ quality: 0.5 });
    if (!result.canceled) onImagesChanged([...imageUris, result.assets[0].uri]);
  };
  const handleRemoveImage = (uriToRemove: string) =>
    onImagesChanged(imageUris.filter((uri) => uri !== uriToRemove));
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.multiImageContainer}>
        {imageUris.map((uri) => (
          <View key={uri} style={styles.thumbnailContainer}>
            <Image source={{ uri }} style={styles.thumbnail} />
            <TouchableOpacity
              style={styles.removeButton}
              onPress={() => handleRemoveImage(uri)}
            >
              <FontAwesome name="close" size={14} color="#fff" />
            </TouchableOpacity>
          </View>
        ))}
        <TouchableOpacity style={styles.addButton} onPress={handleAddImage}>
          <FontAwesome name="plus" size={20} color="#007AFF" />
        </TouchableOpacity>
      </View>
    </View>
  );
};
const CategorySelector = ({
  categories,
  selected,
  onSelect,
}: {
  categories: string[];
  selected: string;
  onSelect: (category: string) => void;
}) => (
  <View style={styles.categoryContainer}>
    <Text style={styles.categoryTitle}>Select Material Category</Text>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 15 }}
    >
      {categories.map((category) => (
        <TouchableOpacity
          key={category}
          style={[
            styles.categoryChip,
            selected === category && styles.categoryChipSelected,
          ]}
          onPress={() => onSelect(category)}
        >
          <Text
            style={[
              styles.categoryChipText,
              selected === category && styles.categoryChipTextSelected,
            ]}
          >
            {category}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  </View>
);
const SuccessOverlay = ({
  visible,
  message,
}: {
  visible: boolean;
  message: string;
}) => (
  <Modal transparent visible={visible} animationType="fade">
    <View style={styles.overlayContainer}>
      <View style={styles.overlayContent}>
        <FontAwesome name="check-circle" size={60} color="#28a745" />
        <Text style={styles.overlayText}>{message}</Text>
      </View>
    </View>
  </Modal>
);

const initialFormData: FormData = {
  dateOfEntry: new Date(),
  supplierName: "",
  vehicleNumber: "",
  invoiceNumber: "",
  grossWeight: "",
  grossWeightPic: null,
  billPics: [],
  tareWeight: "",
  tareWeightPic: null,
  itemPic: null,
};

// --- MAIN FORM SCREEN ---
export default function EntryFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const entryId = params.id ? Number(params.id) : null;

  const [config, setConfig] = useState<ConfigData>({
    categories: [],
    suppliersByCategory: {},
  });
  const [selectedCategory, setSelectedCategory] = useState("");
  const [formData, setFormData] = useState<FormData>(initialFormData);

  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showSuccess, setShowSuccess] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");

  // --- (Data Fetching & Caching logic remains the same) ---
  useEffect(() => {
    const fetchConfigData = async () => {
      const CACHE_KEY = "purchase_config";
      const CACHE_DURATION = 24 * 60 * 60 * 1000;
      try {
        const cachedData = await AsyncStorage.getItem(CACHE_KEY);
        if (cachedData) {
          const { data, timestamp } = JSON.parse(cachedData);
          if (Date.now() - timestamp < CACHE_DURATION) {
            setConfig(data);
            setSelectedCategory(data.categories[0] || "");
            return;
          }
        }
        const { data: categoriesData, error: catError } = await supabase
          .from("purchase_categories")
          .select("id, name");
        if (catError) throw catError;
        const { data: suppliersData, error: supError } = await supabase
          .from("purchase_suppliers")
          .select("name, category_id");
        if (supError) throw supError;
        const categories = categoriesData.map((c) => c.name);
        const suppliersByCategory = categoriesData.reduce((acc, category) => {
          acc[category.name] = suppliersData
            .filter((s) => s.category_id === category.id)
            .map((s) => s.name);
          return acc;
        }, {} as { [key: string]: string[] });
        const newConfig = { categories, suppliersByCategory };
        await AsyncStorage.setItem(
          CACHE_KEY,
          JSON.stringify({ data: newConfig, timestamp: Date.now() })
        );
        setConfig(newConfig);
        setSelectedCategory(newConfig.categories[0] || "");
      } catch (error) {
        Alert.alert("Error", "Failed to load configuration data.");
        console.error(error);
      }
    };
    fetchConfigData();
  }, []);

  const currentSuppliers = useMemo(
    () => config.suppliersByCategory[selectedCategory] || [],
    [selectedCategory, config]
  );

  const uploadFile = async (fileUri: string | null): Promise<string | null> => {
    if (!fileUri || !fileUri.startsWith("file://")) {
      return fileUri;
    }
    const fileExt = fileUri.split(".").pop();
    const fileName = `${Date.now()}.${fileExt}`;
    const filePath = fileName;
    const form = new FormData();
    form.append("file", {
      uri: fileUri,
      name: fileName,
      type: `image/${fileExt}`,
    } as any);
    const { data, error } = await supabase.storage
      .from("purchase_documents")
      .upload(filePath, form);
    if (error) {
      throw new Error(`Failed to upload image: ${error.message}`);
    }
    const {
      data: { publicUrl },
    } = supabase.storage.from("purchase_documents").getPublicUrl(data.path);
    return publicUrl;
  };

  useEffect(() => {
    const fetchEntry = async () => {
      if (!entryId) {
        setIsLoading(false);
        return;
      }
      try {
        const { data, error } = await supabase
          .from("purchase_entry")
          .select("*")
          .eq("id", entryId)
          .single();
        if (error) throw error;
        if (data) {
          setSelectedCategory(data.category);
          setFormData({
            dateOfEntry: new Date(data.date_of_entry),
            supplierName: data.supplier_name,
            vehicleNumber: data.vehicle_number || "",
            invoiceNumber: data.invoice_number || "",
            grossWeight:
              data.category === "Diesel"
                ? data.net_weight?.toString() || ""
                : data.gross_weight?.toString() || "",
            tareWeight: data.tare_weight?.toString() || "",
            grossWeightPic:
              data.category === "Diesel"
                ? data.item_pic_url
                : data.gross_weight_pic_url,
            tareWeightPic: data.tare_weight_pic_url,
            itemPic: data.item_pic_url,
            billPics: data.bill_pic_urls || [],
          });
        }
      } catch (err) {
        Alert.alert("Error", "Failed to load entry data.");
      } finally {
        setIsLoading(false);
      }
    };
    if (config.categories.length > 0) {
      setIsLoading(true);
      fetchEntry();
    }
  }, [entryId, config]);

  useEffect(() => {
    if (!entryId && currentSuppliers.length > 0) {
      handleInputChange("supplierName", currentSuppliers[0]);
    }
  }, [selectedCategory, currentSuppliers, entryId]);

  const handleInputChange = (field: keyof FormData, value: any) =>
    setFormData((prev) => ({ ...prev, [field]: value }));
  const handleDateChange = (event: any, selectedDate?: Date) =>
    handleInputChange("dateOfEntry", selectedDate || formData.dateOfEntry);

  // --- REVERTED sendWhatsAppReport function ---
  const sendWhatsAppReport = async (savedData: any) => {
    // Format the text message including the image URLs from savedData
    let message = `*Purchase Entry ${entryId ? "Updated" : "Created"}*\n\n`;
    message += `*Category:* ${savedData.category}\n`;
    message += `*Supplier:* ${savedData.supplier_name}\n`;
    message += `*Vehicle #:* ${savedData.vehicle_number || "N/A"}\n`;
    message += `*Invoice #:* ${savedData.invoice_number || "N/A"}\n`;
    message += `*Date:* ${new Date(
      savedData.date_of_entry
    ).toLocaleDateString()}\n\n`;

    if (savedData.category === "Diesel") {
      message += `*Volume:* ${savedData.net_weight || "N/A"} Litres\n`;
      if (savedData.item_pic_url) {
        // Added clear label for the link
        message += `*Dispenser Pic Link:* ${savedData.item_pic_url}\n`;
      }
    } else if (savedData.category === "Other") {
      if (savedData.item_pic_url) {
        // Added clear label for the link
        message += `*Item Pic Link:* ${savedData.item_pic_url}\n`;
      }
    } else {
      message += `*Gross Wt:* ${savedData.gross_weight || "N/A"} kg\n`;
      message += `*Tare Wt:* ${savedData.tare_weight || "N/A"} kg\n`;
      message += `*Net Wt:* ${savedData.net_weight || "N/A"} kg\n`;
      if (savedData.gross_weight_pic_url) {
        // Added clear label for the link
        message += `*Gross Wt Pic Link:* ${savedData.gross_weight_pic_url}\n`;
      }
      if (savedData.tare_weight_pic_url) {
        // Added clear label for the link
        message += `*Tare Wt Pic Link:* ${savedData.tare_weight_pic_url}\n`;
      }
    }
    message += `*Status:* ${savedData.status}\n`;

    if (savedData.bill_pic_urls && savedData.bill_pic_urls.length > 0) {
      message += `\n*Bill Picture Links:*\n`;
      savedData.bill_pic_urls.forEach((url: string, index: number) => {
        // Added clear label for the link
        message += `Link ${index + 1}: ${url}\n`;
      });
    }

    // Use Linking to open WhatsApp (no direct group support, user selects the group)
    const url = `whatsapp://send?text=${encodeURIComponent(message)}`;

    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert("WhatsApp Not Installed", "Please install WhatsApp.");
      }
    } catch (error) {
      console.error("Error opening WhatsApp:", error);
      Alert.alert("Error", "Could not open WhatsApp.");
    }
  };

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setUploadMessage("Uploading images...");
    // No need for localFormDataForSharing anymore

    try {
      let gross_weight_pic_url: string | null = null,
        tare_weight_pic_url: string | null = null,
        item_pic_url: string | null = null;
      // Upload images and get their Supabase URLs
      const uploadedBillUrls = await Promise.all(
        formData.billPics.map((uri) => uploadFile(uri))
      );

      let gross_weight: number | null = null,
        tare_weight: number | null = null,
        net_weight: number | null = null;

      switch (selectedCategory) {
        case "Diesel":
          net_weight = formData.grossWeight
            ? parseFloat(formData.grossWeight)
            : null;
          item_pic_url = await uploadFile(formData.grossWeightPic);
          break;
        case "Other":
          item_pic_url = await uploadFile(formData.itemPic);
          break;
        default:
          gross_weight = formData.grossWeight
            ? parseFloat(formData.grossWeight)
            : null;
          tare_weight = formData.tareWeight
            ? parseFloat(formData.tareWeight)
            : null;
          if (gross_weight && tare_weight)
            net_weight = gross_weight - tare_weight;
          gross_weight_pic_url = await uploadFile(formData.grossWeightPic);
          tare_weight_pic_url = await uploadFile(formData.tareWeightPic);
          break;
      }

      setUploadMessage("Saving entry...");
      let newStatus = "Pending Exit";
      switch (selectedCategory) {
        case "Diesel":
          if (net_weight && item_pic_url) newStatus = "Completed";
          break;
        case "Other":
          if (item_pic_url) newStatus = "Completed";
          break;
        default:
          if (gross_weight && tare_weight) newStatus = "Completed";
          break;
      }

      const dataToUpsert = {
        category: selectedCategory,
        date_of_entry: formData.dateOfEntry.toISOString().split("T")[0],
        supplier_name: formData.supplierName,
        vehicle_number: formData.vehicleNumber,
        invoice_number: formData.invoiceNumber,
        gross_weight,
        tare_weight,
        net_weight,
        status: newStatus,
        gross_weight_pic_url, // Now contains Supabase URL
        tare_weight_pic_url, // Now contains Supabase URL
        item_pic_url, // Now contains Supabase URL
        bill_pic_urls: uploadedBillUrls.filter((url) => url !== null), // Now contains Supabase URLs
      };

      // Perform the insert or update
      let savedEntryData;
      if (entryId) {
        const { data, error } = await supabase
          .from("purchase_entry")
          .update(dataToUpsert)
          .eq("id", entryId)
          .select()
          .single();
        if (error) throw error;
        savedEntryData = data;
      } else {
        const { data, error } = await supabase
          .from("purchase_entry")
          .insert([dataToUpsert])
          .select()
          .single();
        if (error) throw error;
        savedEntryData = data;
      }

      // Trigger WhatsApp share AFTER successful save/update, using saved data (with URLs)
      if (savedEntryData) {
        await sendWhatsAppReport(savedEntryData); // Pass only saved data
      } else {
        throw new Error("Failed to retrieve saved data for reporting.");
      }

      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        if (entryId) {
          router.back();
        } else {
          setFormData(initialFormData);
          setSelectedCategory(config.categories[0] || "");
        }
      }, 1500);
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to save entry.");
    } finally {
      setIsSaving(false);
      setUploadMessage("");
    }
  };

  // --- (Rest of the component remains the same) ---
  const netWeight = useMemo(() => {
    const gross = parseFloat(formData.grossWeight) || 0;
    const tare = parseFloat(formData.tareWeight) || 0;
    return gross > 0 && tare > 0 && gross >= tare
      ? (gross - tare).toFixed(2)
      : "0.00";
  }, [formData.grossWeight, formData.tareWeight]);

  const renderWeightFields = useCallback(() => {
    return (
      <Card title="Weight Details">
        <FormInput
          label="Gross Weight (kg)"
          value={formData.grossWeight}
          onChangeText={(val: string) => handleInputChange("grossWeight", val)}
          placeholder="e.g., 10000"
          keyboardType="numeric"
        />
        <ImagePickerComponent
          label="Gross Weight Scale Picture"
          imageUri={formData.grossWeightPic}
          onImagePicked={(uri) => handleInputChange("grossWeightPic", uri)}
        />
        <FormInput
          label="Tare Weight (kg)"
          value={formData.tareWeight}
          onChangeText={(val: string) => handleInputChange("tareWeight", val)}
          placeholder="e.g., 4000"
          keyboardType="numeric"
        />
        <ImagePickerComponent
          label="Tare Weight Scale Picture"
          imageUri={formData.tareWeightPic}
          onImagePicked={(uri) => handleInputChange("tareWeightPic", uri)}
        />
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Net Weight (kg)</Text>
          <Text style={styles.netWeightText}>{netWeight}</Text>
        </View>
      </Card>
    );
  }, [formData, netWeight]);

  const renderFormContent = () => {
    const baseFields = (
      <Card title="Vehicle & Supplier Details">
        <DatePickerComponent
          label="Date of Entry"
          date={formData.dateOfEntry}
          onDateChange={handleDateChange}
        />
        <FormPicker
          label="Supplier Name"
          selectedValue={formData.supplierName}
          onValueChange={(val: string) =>
            handleInputChange("supplierName", val)
          }
          items={currentSuppliers}
        />
        <FormInput
          label="Vehicle Number"
          value={formData.vehicleNumber}
          onChangeText={(val: string) =>
            handleInputChange("vehicleNumber", val)
          }
          placeholder="e.g., DL12AB1234"
        />
        <FormInput
          label="Invoice Number"
          value={formData.invoiceNumber}
          onChangeText={(val: string) =>
            handleInputChange("invoiceNumber", val)
          }
          placeholder="e.g., INV-00123"
        />
      </Card>
    );
    const billUpload = (
      <Card title="Documents">
        <MultiImagePickerComponent
          label="Bill Picture(s)"
          imageUris={formData.billPics}
          onImagesChanged={(uris) => handleInputChange("billPics", uris)}
        />
      </Card>
    );
    switch (selectedCategory) {
      case "Bagasse":
      case "Resin/Chemical":
      case "Firewood":
      case "Paper":
      case "Board":
        return (
          <>
            {baseFields}
            {renderWeightFields()}
            {billUpload}
          </>
        );
      case "Diesel":
        return (
          <>
            {baseFields}
            <Card title="Measurement Details">
              <FormInput
                label="Volume (Litres)"
                value={formData.grossWeight}
                onChangeText={(val: string) =>
                  handleInputChange("grossWeight", val)
                }
                placeholder="e.g., 200"
                keyboardType="numeric"
              />
              <ImagePickerComponent
                label="Dispenser Reading Picture"
                imageUri={formData.grossWeightPic}
                onImagePicked={(uri) =>
                  handleInputChange("grossWeightPic", uri)
                }
              />
            </Card>
            {billUpload}
          </>
        );
      case "Other":
        return (
          <>
            {baseFields}
            <Card title="Item Details">
              <ImagePickerComponent
                label="Item Picture"
                imageUri={formData.itemPic}
                onImagePicked={(uri) => handleInputChange("itemPic", uri)}
              />
            </Card>
            {billUpload}
          </>
        );
      default:
        return null;
    }
  };

  if (isLoading || config.categories.length === 0) {
    return <ActivityIndicator size="large" style={styles.centered} />;
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
      >
        <CategorySelector
          categories={config.categories}
          selected={selectedCategory}
          onSelect={setSelectedCategory}
        />
        {renderFormContent()}
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
          disabled={isSaving}
        >
          {isSaving ? (
            <View style={styles.loaderContainer}>
              <ActivityIndicator color="#fff" />
              <Text style={styles.loaderText}>{uploadMessage}</Text>
            </View>
          ) : (
            <Text style={styles.saveButtonText}>
              {entryId ? "Update Entry" : "Save Entry"}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
      <SuccessOverlay
        visible={showSuccess}
        message={entryId ? "Entry Updated!" : "Entry Saved!"}
      />
    </View>
  );
}

// --- STYLESHEET ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9FC" },
  contentContainer: { paddingBottom: 40 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 20,
    marginHorizontal: 15,
    marginTop: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
    paddingBottom: 10,
  },
  inputGroup: { marginBottom: 15 },
  label: { fontSize: 14, fontWeight: "500", color: "#555", marginBottom: 8 },
  input: {
    backgroundColor: "#F7F9FC",
    borderWidth: 1,
    borderColor: "#EAECEF",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: "#333",
    justifyContent: "center",
    minHeight: 48,
  },
  inputText: { fontSize: 16, color: "#333" },
  pickerContainer: {
    borderWidth: 1,
    borderColor: "#EAECEF",
    borderRadius: 8,
    backgroundColor: "#F7F9FC",
  },
  netWeightText: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#28a745",
    padding: 12,
    backgroundColor: "#E8F5E9",
    borderRadius: 8,
    textAlign: "center",
    overflow: "hidden",
  },
  imagePickerContainer: {
    borderWidth: 2,
    borderColor: "#EAECEF",
    borderStyle: "dashed",
    borderRadius: 8,
    padding: 10,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 150,
    backgroundColor: "#F7F9FC",
  },
  imagePlaceholder: { alignItems: "center", justifyContent: "center" },
  imagePlaceholderText: { color: "#ccc", marginTop: 8 },
  imagePreview: { width: "100%", height: 200, borderRadius: 6 },
  multiImageContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
  },
  thumbnailContainer: { position: "relative", margin: 5 },
  thumbnail: {
    width: 70,
    height: 70,
    borderRadius: 8,
    backgroundColor: "#EEE",
  },
  removeButton: {
    position: "absolute",
    top: -5,
    right: -5,
    backgroundColor: "#dc3545",
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  addButton: {
    width: 70,
    height: 70,
    borderRadius: 8,
    backgroundColor: "#F7F9FC",
    borderWidth: 2,
    borderColor: "#EAECEF",
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
    margin: 5,
  },
  saveButton: {
    backgroundColor: "#007AFF",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginHorizontal: 15,
    marginTop: 30,
    minHeight: 50,
    justifyContent: "center",
  },
  saveButtonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  categoryContainer: {
    paddingVertical: 15,
    backgroundColor: "#FFF",
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 15,
    paddingHorizontal: 15,
  },
  categoryChip: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: "#F0F2F5",
    marginRight: 10,
  },
  categoryChipSelected: { backgroundColor: "#007AFF" },
  categoryChipText: { color: "#333", fontWeight: "500" },
  categoryChipTextSelected: { color: "#FFFFFF" },
  overlayContainer: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  overlayContent: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 30,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  overlayText: {
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 15,
    color: "#333",
  },
  loaderContainer: { flexDirection: "row", alignItems: "center" },
  loaderText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    marginLeft: 10,
  },
});
