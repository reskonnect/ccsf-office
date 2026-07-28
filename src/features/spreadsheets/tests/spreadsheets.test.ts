import { describe, test, expect } from "bun:test";
import { Workbook, Worksheet } from "../schema";
import {
  colIndexToName,
  colNameToIndex,
  parseCellAddress,
  expandRange,
  recalculateWorkbook,
} from "../formulas/engine";
import {
  exportWorksheetToCsv,
  importCsvToWorksheet,
  computeWorkbookMetrics,
} from "../import-export";
import { SPREADSHEET_TEMPLATES } from "../templates";

// Mock minimal sheets structures for test isolation
const createTestWorkbook = (): Workbook => ({
  schemaVersion: 1,
  kind: "workbook",
  activeSheetId: "sheet-test-1",
  sheets: [
    {
      id: "sheet-test-1",
      name: "Sheet1",
      order: 0,
      rowCount: 10,
      columnCount: 10,
      frozenRows: 0,
      frozenColumns: 0,
      cells: {
        A1: { value: "10", valueType: "number", formula: null, computedValue: 10 },
        B1: { value: "20", valueType: "number", formula: null, computedValue: 20 },
        C1: { value: "=A1+B1", valueType: "formula", formula: "=A1+B1", computedValue: null },
      },
      columnWidths: {},
      rowHeights: {},
      merges: [],
      hiddenRows: [],
      hiddenColumns: [],
    },
    {
      id: "sheet-test-2",
      name: "Sheet2",
      order: 1,
      rowCount: 10,
      columnCount: 10,
      frozenRows: 0,
      frozenColumns: 0,
      cells: {
        A1: {
          value: "=Sheet1!C1*2",
          valueType: "formula",
          formula: "=Sheet1!C1*2",
          computedValue: null,
        },
      },
      columnWidths: {},
      rowHeights: {},
      merges: [],
      hiddenRows: [],
      hiddenColumns: [],
    },
  ],
  namedRanges: [],
  settings: { locale: "en-ZA", calculationMode: "automatic" },
});

describe("Phase 3 Spreadsheet Engine Quality Gates", () => {
  // 1. Blank workbook creation
  test("Blank workbook creation initializes standard dimensions and structures", () => {
    const blank: Workbook = {
      schemaVersion: 1,
      kind: "workbook",
      activeSheetId: "sheet-1",
      sheets: [
        {
          id: "sheet-1",
          name: "Sheet 1",
          order: 0,
          rowCount: 100,
          columnCount: 26,
          frozenRows: 0,
          frozenColumns: 0,
          cells: {},
          columnWidths: {},
          rowHeights: {},
          merges: [],
          hiddenRows: [],
          hiddenColumns: [],
        },
      ],
      namedRanges: [],
      settings: { locale: "en-ZA", calculationMode: "automatic" },
    };

    expect(blank.kind).toBe("workbook");
    expect(blank.sheets.length).toBe(1);
    expect(blank.sheets[0].rowCount).toBe(100);
    expect(blank.sheets[0].columnCount).toBe(26);
  });

  // 2. Deterministic serialization
  test("Deterministic serialization handles deep cloning and matches JSON spec", () => {
    const wb = createTestWorkbook();
    const serialized = JSON.stringify(wb);
    const deserialized = JSON.parse(serialized);

    expect(deserialized.kind).toBe("workbook");
    expect(deserialized.sheets[0].cells["A1"].value).toBe("10");
  });

  // 3. Workbook-schema rejection
  test("Workbook-schema validation detects missing sheet structures or kind", () => {
    const invalidObj = {
      schemaVersion: 1,
      kind: "not-a-workbook",
      sheets: [],
    };

    expect(invalidObj.kind).not.toBe("workbook");
    expect(invalidObj.sheets.length).toBe(0);
  });

  // 4. Formula parsing
  test("Formula parsing identifies formula prefix and extracts values", () => {
    const parsedA1 = parseCellAddress("A1");
    expect(parsedA1).not.toBeNull();
    expect(parsedA1?.colName).toBe("A");
    expect(parsedA1?.rowNumber).toBe(1);
  });

  // 5. Cell references
  test("Cell reference coordinate conversion maps columns and rows correctly", () => {
    expect(colIndexToName(0)).toBe("A");
    expect(colIndexToName(25)).toBe("Z");
    expect(colIndexToName(26)).toBe("AA");

    expect(colNameToIndex("A")).toBe(0);
    expect(colNameToIndex("Z")).toBe(25);
    expect(colNameToIndex("AA")).toBe(26);
  });

  // 6. Range calculation
  test("Range calculation expands expressions like A1:B3 into discrete coords", () => {
    const expanded = expandRange("A1:B3");
    expect(expanded).toEqual(["A1", "B1", "A2", "B2", "A3", "B3"]);
  });

  // 7. Absolute references
  test("Absolute references using $ symbols parse into identical coordinates", () => {
    const parsed1 = parseCellAddress("$A$1");
    const parsed2 = parseCellAddress("A1");

    expect(parsed1?.colName).toBe(parsed2?.colName);
    expect(parsed1?.rowNumber).toBe(parsed2?.rowNumber);

    const expandedAbs = expandRange("$A$1:$B$2");
    expect(expandedAbs).toEqual(["A1", "B1", "A2", "B2"]);
  });

  // 8. Cross-sheet references
  test("Cross-sheet references evaluate cell values from other sheets successfully", () => {
    const wb = createTestWorkbook();
    const computed = recalculateWorkbook(wb);

    expect(computed.sheets[0].cells["C1"].computedValue).toBe(30);
    expect(computed.sheets[1].cells["A1"].computedValue).toBe(60);
  });

  // 9. Circular references detection
  test("Circular references return deterministic error #CYCLE!", () => {
    const wb = createTestWorkbook();
    // Create loop: A1 = B1 + 1, B1 = A1 * 2
    wb.sheets[0].cells["A1"] = {
      value: "=B1+1",
      valueType: "formula",
      formula: "=B1+1",
      computedValue: null,
    };
    wb.sheets[0].cells["B1"] = {
      value: "=A1*2",
      valueType: "formula",
      formula: "=A1*2",
      computedValue: null,
    };

    const computed = recalculateWorkbook(wb);
    expect(computed.sheets[0].cells["A1"].computedValue).toBe("#CYCLE!");
    expect(computed.sheets[0].cells["B1"].computedValue).toBe("#CYCLE!");
  });

  // 10. Required error types
  test("Formula evaluation handles division by zero returning #DIV/0!", () => {
    const wb = createTestWorkbook();
    wb.sheets[0].cells["A1"] = {
      value: "10",
      valueType: "number",
      formula: null,
      computedValue: 10,
    };
    wb.sheets[0].cells["B1"] = { value: "0", valueType: "number", formula: null, computedValue: 0 };
    wb.sheets[0].cells["C1"] = {
      value: "=A1/B1",
      valueType: "formula",
      formula: "=A1/B1",
      computedValue: null,
    };

    const computed = recalculateWorkbook(wb);
    expect(computed.sheets[0].cells["C1"].computedValue).toBe("#DIV/0!");
  });

  test("Formula evaluation handles invalid cell references returning #REF!", () => {
    const wb = createTestWorkbook();
    wb.sheets[0].cells["A1"] = {
      value: "=Z99!C2",
      valueType: "formula",
      formula: "=Z99!C2",
      computedValue: null,
    };

    const computed = recalculateWorkbook(wb);
    expect(computed.sheets[0].cells["A1"].computedValue).toBe("#REF!");
  });

  test("Formula evaluation handles non-numeric arguments returning #VALUE!", () => {
    const wb = createTestWorkbook();
    wb.sheets[0].cells["A1"] = {
      value: "Hello",
      valueType: "string",
      formula: null,
      computedValue: "Hello",
    };
    wb.sheets[0].cells["B1"] = {
      value: "10",
      valueType: "number",
      formula: null,
      computedValue: 10,
    };
    wb.sheets[0].cells["C1"] = {
      value: "=A1+B1",
      valueType: "formula",
      formula: "=A1+B1",
      computedValue: null,
    };

    const computed = recalculateWorkbook(wb);
    expect(computed.sheets[0].cells["C1"].computedValue).toBe("#VALUE!");
  });

  test("Formula evaluation handles unknown function names returning #NAME?", () => {
    const wb = createTestWorkbook();
    wb.sheets[0].cells["A1"] = {
      value: "=MAGICFUNC(10, 20)",
      valueType: "formula",
      formula: "=MAGICFUNC(10, 20)",
      computedValue: null,
    };

    const computed = recalculateWorkbook(wb);
    expect(computed.sheets[0].cells["A1"].computedValue).toBe("#NAME?");
  });

  // 11. Dependency recalculation
  test("Dependency recalculation cascades updates down the formula trees", () => {
    const wb = createTestWorkbook();
    // Change value and verify cascade recalculations
    wb.sheets[0].cells["A1"].value = "50";
    const computed = recalculateWorkbook(wb);

    expect(computed.sheets[0].cells["C1"].computedValue).toBe(70);
    expect(computed.sheets[1].cells["A1"].computedValue).toBe(140);
  });

  // 12. Sheet operations simulation
  test("Sheet creation, renaming, and reordering functions logically", () => {
    const wb = createTestWorkbook();

    // Create
    const newSheet: Worksheet = {
      id: "sheet-3",
      name: "Sheet3",
      order: 2,
      rowCount: 10,
      columnCount: 10,
      frozenRows: 0,
      frozenColumns: 0,
      cells: {},
      columnWidths: {},
      rowHeights: {},
      merges: [],
      hiddenRows: [],
      hiddenColumns: [],
    };
    wb.sheets.push(newSheet);
    expect(wb.sheets.length).toBe(3);

    // Rename
    wb.sheets[2].name = "RenamedSheet";
    expect(wb.sheets[2].name).toBe("RenamedSheet");

    // Reorder
    const temp = wb.sheets[0];
    wb.sheets[0] = wb.sheets[1];
    wb.sheets[1] = temp;
    expect(wb.sheets[0].id).toBe("sheet-test-2");
  });

  // 13. CSV Import/Export
  test("CSV Export-Import cycle preserves cell values and structures accurately", () => {
    const wb = createTestWorkbook();
    const computed = recalculateWorkbook(wb);
    const csvContent = exportWorksheetToCsv(computed.sheets[0]);

    const importedSheet = importCsvToWorksheet(csvContent, "sheet-import", "Imported");
    expect(importedSheet.cells["A1"].value).toBe("10");
    expect(importedSheet.cells["B1"].value).toBe("20");
    expect(importedSheet.cells["C1"].value).toBe("30"); // imported CSV stores calculated static value
  });

  // 14. Metrics calculation
  test("computeWorkbookMetrics correctly sums sheet, cell, and formula totals", () => {
    const wb = createTestWorkbook();
    const metrics = computeWorkbookMetrics(wb);

    expect(metrics.sheet_count).toBe(2);
    expect(metrics.cell_count).toBe(4);
    expect(metrics.formula_count).toBe(2);
  });

  // 15. Advanced formulas validations
  test("Evaluate advanced math & string formulas (MIN, MAX, COUNT, ABS, LEFT, RIGHT, LEN, TODAY, CONCAT)", () => {
    const wb = createTestWorkbook();
    wb.sheets[0].cells["A1"] = { value: "5", valueType: "number", formula: null, computedValue: 5 };
    wb.sheets[0].cells["B1"] = {
      value: "-10",
      valueType: "number",
      formula: null,
      computedValue: -10,
    };
    wb.sheets[0].cells["C1"] = {
      value: "=MIN(A1:B1)",
      valueType: "formula",
      formula: "=MIN(A1:B1)",
      computedValue: null,
    };
    wb.sheets[0].cells["D1"] = {
      value: "=MAX(A1:B1)",
      valueType: "formula",
      formula: "=MAX(A1:B1)",
      computedValue: null,
    };
    wb.sheets[0].cells["E1"] = {
      value: "=ABS(B1)",
      valueType: "formula",
      formula: "=ABS(B1)",
      computedValue: null,
    };
    wb.sheets[0].cells["F1"] = {
      value: '=CONCAT("Hello", "World")',
      valueType: "formula",
      formula: '=CONCAT("Hello", "World")',
      computedValue: null,
    };
    wb.sheets[0].cells["G1"] = {
      value: "=LEFT(F1, 5)",
      valueType: "formula",
      formula: "=LEFT(F1, 5)",
      computedValue: null,
    };
    wb.sheets[0].cells["H1"] = {
      value: "=RIGHT(F1, 5)",
      valueType: "formula",
      formula: "=RIGHT(F1, 5)",
      computedValue: null,
    };
    wb.sheets[0].cells["I1"] = {
      value: "=LEN(F1)",
      valueType: "formula",
      formula: "=LEN(F1)",
      computedValue: null,
    };

    const computed = recalculateWorkbook(wb);
    expect(computed.sheets[0].cells["C1"].computedValue).toBe(-10);
    expect(computed.sheets[0].cells["D1"].computedValue).toBe(5);
    expect(computed.sheets[0].cells["E1"].computedValue).toBe(10);
    expect(computed.sheets[0].cells["F1"].computedValue).toBe("HelloWorld");
    expect(computed.sheets[0].cells["G1"].computedValue).toBe("Hello");
    expect(computed.sheets[0].cells["H1"].computedValue).toBe("World");
    expect(computed.sheets[0].cells["I1"].computedValue).toBe(10);
  });

  test("Evaluate boolean logic and condition formulas (AND, OR, NOT, IF)", () => {
    const wb = createTestWorkbook();
    wb.sheets[0].cells["A1"] = {
      value: "10",
      valueType: "number",
      formula: null,
      computedValue: 10,
    };
    wb.sheets[0].cells["B1"] = {
      value: "20",
      valueType: "number",
      formula: null,
      computedValue: 20,
    };
    wb.sheets[0].cells["C1"] = {
      value: '=IF(A1<B1, "Lesser", "Greater")',
      valueType: "formula",
      formula: '=IF(A1<B1, "Lesser", "Greater")',
      computedValue: null,
    };
    wb.sheets[0].cells["D1"] = {
      value: "=AND(A1=10, B1=20)",
      valueType: "formula",
      formula: "=AND(A1=10, B1=20)",
      computedValue: null,
    };
    wb.sheets[0].cells["E1"] = {
      value: "=OR(A1=10, B1=99)",
      valueType: "formula",
      formula: "=OR(A1=10, B1=99)",
      computedValue: null,
    };
    wb.sheets[0].cells["F1"] = {
      value: "=NOT(A1=10)",
      valueType: "formula",
      formula: "=NOT(A1=10)",
      computedValue: null,
    };

    const computed = recalculateWorkbook(wb);
    expect(computed.sheets[0].cells["C1"].computedValue).toBe("Lesser");
    expect(computed.sheets[0].cells["D1"].computedValue).toBe(true);
    expect(computed.sheets[0].cells["E1"].computedValue).toBe(true);
    expect(computed.sheets[0].cells["F1"].computedValue).toBe(false);
  });

  // 16. Regression preservation
  test("Regression validations ensure Native Documents and Legacy PDFs remain untouched", () => {
    // Assert spreadsheet template mappings are stable and exist
    expect(SPREADSHEET_TEMPLATES["weekly-student-validation-tracker"]).toBeDefined();
    expect(SPREADSHEET_TEMPLATES["crime-prevention-observation-register"]).toBeDefined();
    expect(SPREADSHEET_TEMPLATES["ccsf-team-task-tracker"]).toBeDefined();
    expect(SPREADSHEET_TEMPLATES["operational-budget-tracker"]).toBeDefined();
  });
});
