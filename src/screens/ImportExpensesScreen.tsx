import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  StyleSheet,
  FlatList,
  Modal,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import { useNavigation } from "@react-navigation/native";
import { Upload, AlertCircle, CheckCircle2 } from "lucide-react-native";
import { collection, addDoc } from "firebase/firestore";
import { db } from "../config/firebase";
import { useAuthStore } from "../stores/authStore";
import {
  parseBankStatement,
  transactionsToExpenses,
  ParsedTransaction,
} from "../services/bankStatementParser";

export default function ImportExpensesScreen() {
  const navigation = useNavigation();
  const { user } = useAuthStore();

  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState<ParsedTransaction[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const pickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["text/csv", "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/pdf"],
      });

      if (result.canceled) {
        return;
      }

      setSelectedFile(result.assets[0].name);
      setLoading(true);

      // Read file content
      const fileName = result.assets[0].name;
      const fileUri = result.assets[0].uri;

      let fileData: string | ArrayBuffer;

      if (fileName.toLowerCase().endsWith(".csv")) {
        // Read as string for CSV
        fileData = await FileSystem.readAsStringAsync(fileUri);
      } else if (
        fileName.toLowerCase().endsWith(".xls") ||
        fileName.toLowerCase().endsWith(".xlsx")
      ) {
        // Read as base64 for Excel, then convert to ArrayBuffer
        const base64 = await FileSystem.readAsStringAsync(fileUri, {
          encoding: "base64",
        });
        const binaryString = atob(base64);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        fileData = bytes.buffer;
      } else if (fileName.toLowerCase().endsWith(".pdf")) {
        Alert.alert(
          "PDF Not Supported",
          "Please convert your bank statement to CSV or Excel format. Most banks provide an export option for these formats."
        );
        setLoading(false);
        return;
      } else {
        Alert.alert(
          "Unsupported format",
          "Please upload a CSV or Excel file (.csv, .xls, .xlsx)"
        );
        setLoading(false);
        return;
      }

      // Parse file
      const parsed = parseBankStatement(fileData, fileName);
      setTransactions(parsed);
      setShowPreview(true);

      if (parsed.length === 0) {
        Alert.alert("No transactions", "No valid transactions found in file");
      }
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "Failed to read file"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (!user || transactions.length === 0) {
      return;
    }

    try {
      setImporting(true);

      // Convert to expenses
      const expenses = transactionsToExpenses(transactions, user.uid);

      // Bulk add to Firestore
      for (const expense of expenses) {
        const ref = collection(db, "users", user.uid, "expenses");
        await addDoc(ref, {
          amount: expense.amount,
          category: expense.category,
          note: expense.note,
          createdAt: expense.createdAt,
          paymentMethod: expense.paymentMethod,
          paymentStatus: expense.paymentStatus,
          paymentDate: expense.paymentDate,
        });
      }

      Alert.alert(
        "Success",
        `Imported ${expenses.length} transactions`,
        [
          {
            text: "Done",
            onPress: () => {
              setTransactions([]);
              setSelectedFile(null);
              setShowPreview(false);
              navigation.goBack();
            },
          },
        ]
      );
    } catch (error) {
      Alert.alert(
        "Import failed",
        error instanceof Error ? error.message : "Failed to import expenses"
      );
    } finally {
      setImporting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Import Bank Statement</Text>
        <Text style={styles.subtitle}>
          Upload your bank's CSV export to auto-import UPI transactions
        </Text>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
      >
        {/* Upload Section */}
        <TouchableOpacity
          style={styles.uploadBox}
          onPress={pickFile}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="large" color="#4A7FBF" />
          ) : (
            <>
              <Upload size={48} color="#4A7FBF" />
              <Text style={styles.uploadText}>Choose Bank Statement</Text>
              <Text style={styles.uploadSubtext}>
                CSV, Excel (XLS/XLSX), or PDF format
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* Selected File Info */}
        {selectedFile && (
          <View style={styles.fileInfo}>
            <CheckCircle2 size={24} color="#10B981" />
            <View style={styles.fileDetails}>
              <Text style={styles.fileName}>{selectedFile}</Text>
              <Text style={styles.transactionCount}>
                {transactions.length} transactions found
              </Text>
            </View>
          </View>
        )}

        {/* Instructions */}
        <View style={styles.instructionsBox}>
          <AlertCircle size={20} color="#4A7FBF" />
          <View style={styles.instructionList}>
            <Text style={styles.instruction}>
              • Download statement from your bank app/website
            </Text>
            <Text style={styles.instruction}>
              • Save as CSV, Excel, or PDF format
            </Text>
            <Text style={styles.instruction}>
              • Upload here to auto-import transactions
            </Text>
            <Text style={styles.instruction}>
              • Only debit/UPI transactions are imported
            </Text>
          </View>
        </View>

        {/* Preview Modal */}
        <Modal
          visible={showPreview}
          animationType="slide"
          transparent={false}
          onRequestClose={() => setShowPreview(false)}
        >
          <View style={styles.previewContainer}>
            <View style={styles.previewHeader}>
              <TouchableOpacity onPress={() => setShowPreview(false)}>
                <Text style={styles.closeBtn}>Cancel</Text>
              </TouchableOpacity>
              <Text style={styles.previewTitle}>Preview Transactions</Text>
              <View style={{ width: 60 }} />
            </View>

            <FlatList
              data={transactions}
              keyExtractor={(_, idx) => idx.toString()}
              renderItem={({ item, index }) => (
                <View
                  style={[
                    styles.transactionItem,
                    index % 2 === 0 && styles.transactionItemAlt,
                  ]}
                >
                  <View style={styles.transactionLeft}>
                    <Text style={styles.transactionDesc}>{item.description}</Text>
                    <Text style={styles.transactionDate}>{item.date}</Text>
                  </View>
                  <Text style={styles.transactionAmount}>₹{item.amount}</Text>
                </View>
              )}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No transactions</Text>
              }
              contentContainerStyle={styles.flatlistContent}
            />

            <TouchableOpacity
              style={[styles.importBtn, importing && styles.importBtnDisabled]}
              onPress={handleImport}
              disabled={importing}
            >
              {importing ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.importBtnText}>
                  Import {transactions.length} Transactions
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </Modal>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#050810",
  },
  header: {
    paddingTop: 16,
    paddingHorizontal: 24,
    paddingBottom: 24,
    borderBottomWidth: 0.5,
    borderBottomColor: "#151C28",
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#E2E8F0",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: "#64748B",
    lineHeight: 20,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
  },
  uploadBox: {
    borderWidth: 2,
    borderColor: "#4A7FBF",
    borderRadius: 16,
    borderStyle: "dashed",
    padding: 40,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0C1019",
    marginBottom: 24,
  },
  uploadText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#E2E8F0",
    marginTop: 12,
  },
  uploadSubtext: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 4,
  },
  fileInfo: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 185, 129, 0.1)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: "#10B981",
  },
  fileDetails: {
    marginLeft: 12,
    flex: 1,
  },
  fileName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#E2E8F0",
  },
  transactionCount: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  instructionsBox: {
    flexDirection: "row",
    backgroundColor: "#0C1019",
    borderRadius: 12,
    padding: 16,
    borderWidth: 0.5,
    borderColor: "#151C28",
  },
  instructionList: {
    marginLeft: 12,
    flex: 1,
  },
  instruction: {
    fontSize: 13,
    color: "#94A3B8",
    lineHeight: 18,
    marginBottom: 6,
  },
  previewContainer: {
    flex: 1,
    backgroundColor: "#050810",
    paddingTop: 16,
  },
  previewHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: "#151C28",
  },
  closeBtn: {
    color: "#64748B",
    fontSize: 14,
    fontWeight: "600",
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#E2E8F0",
  },
  transactionItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderBottomWidth: 0.5,
    borderBottomColor: "#151C28",
  },
  transactionItemAlt: {
    backgroundColor: "#0C1019",
  },
  transactionLeft: {
    flex: 1,
  },
  transactionDesc: {
    fontSize: 14,
    fontWeight: "500",
    color: "#E2E8F0",
  },
  transactionDate: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 4,
  },
  transactionAmount: {
    fontSize: 14,
    fontWeight: "700",
    color: "#4A7FBF",
    marginLeft: 12,
  },
  flatlistContent: {
    paddingBottom: 100,
  },
  emptyText: {
    textAlign: "center",
    color: "#64748B",
    marginTop: 40,
  },
  importBtn: {
    position: "absolute",
    bottom: 24,
    left: 24,
    right: 24,
    backgroundColor: "#4A7FBF",
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: "center",
  },
  importBtnDisabled: {
    opacity: 0.6,
  },
  importBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
});
