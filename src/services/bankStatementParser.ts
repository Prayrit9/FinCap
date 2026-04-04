import Papa from "papaparse";
import XLSX from "xlsx";
import { Expense } from "../utils/types";

export interface ParsedTransaction {
  date: string;
  description: string;
  amount: number;
  type: "debit" | "credit";
}

export interface ColumnMapping {
  dateCol: number;
  descriptionCol: number;
  amountCol: number;
  typeCol?: number; // optional, for Debit/Credit column
}

/**
 * Parse bank statement from different formats (CSV, Excel, etc)
 * Auto-detects format and parses accordingly
 */
export const parseBankStatement = (
  fileData: string | ArrayBuffer,
  fileName: string,
  columnMapping?: ColumnMapping
): ParsedTransaction[] => {
  const lowerFileName = fileName.toLowerCase();

  if (lowerFileName.endsWith(".csv")) {
    return parseCSVStatement(fileData as string, columnMapping);
  } else if (
    lowerFileName.endsWith(".xls") ||
    lowerFileName.endsWith(".xlsx")
  ) {
    return parseExcelStatement(fileData as ArrayBuffer, columnMapping);
  } else if (lowerFileName.endsWith(".pdf")) {
    throw new Error(
      "PDF format not yet supported. Please convert your bank statement to CSV or Excel format."
    );
  } else {
    throw new Error(
      `Unsupported file format: ${fileName}. Supported: CSV, XLS, XLSX`
    );
  }
};

/**
 * Parse CSV bank statement
 */
const parseCSVStatement = (
  csvData: string,
  columnMapping?: ColumnMapping
): ParsedTransaction[] => {
  try {
    const parsed = Papa.parse(csvData, {
      header: false,
      skipEmptyLines: true,
    });

    const rows = parsed.data as string[][];
    const transactions: ParsedTransaction[] = [];

    if (rows.length < 2) {
      throw new Error("CSV is empty or has no data rows");
    }

    // Use provided mapping or auto-detect
    const mapping = columnMapping || autoDetectColumns(rows);

    // Parse data rows (skip header)
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];

      // Skip empty rows
      if (!row || row.length === 0 || row.every((cell) => !cell.trim())) {
        continue;
      }

      try {
        const transaction = parseRow(row, mapping);
        if (transaction) {
          transactions.push(transaction);
        }
      } catch (err) {
        console.warn(`Skipping row ${i}: ${(err as Error).message}`);
        continue;
      }
    }

    return transactions;
  } catch (error) {
    throw new Error(
      `Failed to parse CSV: ${error instanceof Error ? error.message : String(error)}`
    );
  }
};

/**
 * Parse Excel bank statement (XLS/XLSX)
 */
const parseExcelStatement = (
  fileBuffer: ArrayBuffer,
  columnMapping?: ColumnMapping
): ParsedTransaction[] => {
  try {
    const workbook = XLSX.read(fileBuffer, { type: "array" });

    // Get first sheet
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      throw new Error("Excel file has no sheets");
    }

    const worksheet = workbook.Sheets[sheetName];
    const csvData = XLSX.utils.sheet_to_csv(worksheet);

    // Parse as CSV
    return parseCSVStatement(csvData, columnMapping);
  } catch (error) {
    throw new Error(
      `Failed to parse Excel file: ${error instanceof Error ? error.message : String(error)}`
    );
  }
};

/**
 * Auto-detect column positions based on header names
 */
const autoDetectColumns = (rows: string[][]): ColumnMapping => {
  const header = rows[0].map((h) => h.toLowerCase().trim());

  // Common column name patterns
  const datePatterns = ["date", "transaction date", "txn date", "posted date"];
  const descPatterns = [
    "description",
    "particulars",
    "reference",
    "merchant",
    "narration",
    "details",
  ];
  const amountPatterns = [
    "amount",
    "debit",
    "credit",
    "value",
    "transaction amount",
  ];
  const typePatterns = ["type", "transaction type", "debit/credit"];

  const dateCol = header.findIndex((h) =>
    datePatterns.some((p) => h.includes(p))
  );
  const descCol = header.findIndex((h) =>
    descPatterns.some((p) => h.includes(p))
  );
  const amountCol = header.findIndex((h) =>
    amountPatterns.some((p) => h.includes(p))
  );
  const typeCol = header.findIndex((h) =>
    typePatterns.some((p) => h.includes(p))
  );

  if (dateCol === -1 || descCol === -1 || amountCol === -1) {
    throw new Error(
      "Could not auto-detect columns. Expected: Date, Description, Amount columns"
    );
  }

  return {
    dateCol,
    descriptionCol: descCol,
    amountCol,
    typeCol: typeCol === -1 ? undefined : typeCol,
  };
};

/**
 * Parse a single row with given column mapping
 */
const parseRow = (row: string[], mapping: ColumnMapping): ParsedTransaction | null => {
  const dateStr = row[mapping.dateCol]?.trim();
  const description = row[mapping.descriptionCol]?.trim();
  const amountStr = row[mapping.amountCol]?.trim();

  if (!dateStr || !description || !amountStr) {
    return null;
  }

  // Parse date (supports DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD)
  let date = parseDate(dateStr);
  if (!date) {
    return null;
  }

  // Parse amount
  const amount = parseAmount(amountStr);
  if (amount === null) {
    return null;
  }

  // Determine transaction type
  let type: "debit" | "credit" = "debit";
  if (mapping.typeCol !== undefined && row[mapping.typeCol]) {
    type = row[mapping.typeCol]?.toLowerCase().includes("credit")
      ? "credit"
      : "debit";
  } else if (amount < 0) {
    // If amount is negative, it's a debit
    type = "debit";
  }

  return {
    date,
    description,
    amount: Math.abs(amount),
    type,
  };
};

/**
 * Parse common date formats
 */
const parseDate = (dateStr: string): string | null => {
  // Try DD/MM/YYYY
  const match1 = dateStr.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (match1) {
    const [, day, month, year] = match1;
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  // Try DD-MM-YYYY
  const match2 = dateStr.match(/(\d{1,2})-(\d{1,2})-(\d{4})/);
  if (match2) {
    const [, day, month, year] = match2;
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  // Try YYYY-MM-DD (already correct format)
  const match3 = dateStr.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (match3) {
    return dateStr;
  }

  return null;
};

/**
 * Parse amount from string, handling currency symbols and formatting
 */
const parseAmount = (amountStr: string): number | null => {
  // Remove currency symbols, spaces, and commas
  const cleaned = amountStr
    .replace(/[₹$€£]/g, "")
    .replace(/\s/g, "")
    .replace(/,/g, "")
    .trim();

  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
};

/**
 * Convert parsed transactions to Expense objects
 * Only includes UPI/debit transactions (outgoing money)
 */
export const transactionsToExpenses = (
  transactions: ParsedTransaction[],
  userId: string
): Expense[] => {
  return transactions
    .filter((t) => t.type === "debit") // Only expenses (money leaving)
    .map((t) => ({
      id: `import-${Date.now()}-${Math.random()}`,
      amount: t.amount,
      category: classifyTransaction(t.description) as any,
      note: t.description,
      createdAt: new Date(t.date).getTime(),
      paymentMethod: "upi",
      paymentStatus: "completed" as const,
      paymentDate: new Date(t.date).getTime(),
    }));
};

/**
 * Auto-classify transaction based on description
 */
const classifyTransaction = (description: string): string => {
  const desc = description.toLowerCase();

  const categories: { [key: string]: string[] } = {
    Groceries: ["grocery", "supermarket", "bazaar", "fresh"],
    Food: ["restaurant", "cafe", "pizza", "burger", "food"],
    Transport: ["uber", "ola", "taxi", "fuel", "petrol", "travel"],
    Shopping: [
      "amazon",
      "flipkart",
      "shop",
      "store",
      "mall",
      "retail",
      "online",
    ],
    Entertainment: ["movie", "theatre", "cinema", "netflix", "gaming"],
    Utilities: ["electric", "water", "internet", "phone", "bill"],
    Healthcare: ["hospital", "doctor", "pharmacy", "medical", "health"],
    Education: ["school", "college", "course", "tuition", "books"],
  };

  for (const [category, keywords] of Object.entries(categories)) {
    if (keywords.some((kw) => desc.includes(kw))) {
      return category;
    }
  }

  return "Other";
};
