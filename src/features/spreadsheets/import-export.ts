import Papa from "papaparse";
import * as XLSX from "xlsx";
import { Workbook, Worksheet, PopulatedCell } from "./schema";
import { colIndexToName, colNameToIndex } from "./formulas/engine";

// Exports an active worksheet as a standard CSV string
export function exportWorksheetToCsv(worksheet: Worksheet): string {
  const rows: string[][] = [];

  // Re-assemble cells sparse map into a continuous array of rows
  for (let r = 0; r < worksheet.rowCount; r++) {
    const rowCells: string[] = [];
    let rowHasData = false;

    for (let c = 0; c < worksheet.columnCount; c++) {
      const coord = `${colIndexToName(c)}${r + 1}`;
      const cell = worksheet.cells[coord];
      const val = cell
        ? cell.computedValue !== null
          ? String(cell.computedValue)
          : cell.value
        : "";
      if (val) rowHasData = true;
      rowCells.push(val);
    }

    // Skip empty trailing rows to optimize size, but preserve structure
    if (rowHasData || r < 20) {
      rows.push(rowCells);
    }
  }

  return Papa.unparse(rows);
}

// Imports a CSV file string into a Worksheet cells sparse grid
export function importCsvToWorksheet(
  csvText: string,
  worksheetId: string,
  sheetName: string,
): Worksheet {
  const parseResult = Papa.parse(csvText, { skipEmptyLines: false });
  const data = parseResult.data as string[][];

  const cells: Record<string, PopulatedCell> = {};
  const rowCount = Math.max(100, data.length + 20);
  let maxColCount = 26;

  data.forEach((row, rIdx) => {
    maxColCount = Math.max(maxColCount, row.length + 10);
    row.forEach((cellVal, cIdx) => {
      if (cellVal !== undefined && cellVal !== null && cellVal.trim() !== "") {
        const coord = `${colIndexToName(cIdx)}${rIdx + 1}`;
        const isFormula = cellVal.startsWith("=");
        const num = Number(cellVal);

        cells[coord] = {
          value: cellVal,
          valueType: isFormula ? "formula" : !isNaN(num) ? "number" : "string",
          formula: isFormula ? cellVal : null,
          computedValue: cellVal,
        };
      }
    });
  });

  return {
    id: worksheetId,
    name: sheetName,
    order: 0,
    rowCount,
    columnCount: maxColCount,
    frozenRows: 0,
    frozenColumns: 0,
    cells,
    columnWidths: {},
    rowHeights: {},
    merges: [],
    hiddenRows: [],
    hiddenColumns: [],
  };
}

// Exports a complete Workbook with multiple sheets into an XLSX file buffer and triggers download
export function exportWorkbookToXlsx(workbook: Workbook, filename: string): void {
  const wb = XLSX.utils.book_new();

  workbook.sheets.forEach((sheet) => {
    const ws: XLSX.WorkSheet = {};
    ws["!ref"] = `A1:${colIndexToName(sheet.columnCount - 1)}${sheet.rowCount}`;

    Object.keys(sheet.cells).forEach((coord) => {
      const cell = sheet.cells[coord];
      if (cell) {
        const isFormula = !!cell.formula;
        const valueForExcel =
          cell.computedValue !== null && cell.computedValue !== undefined
            ? cell.computedValue
            : cell.value;
        const excelType = typeof valueForExcel === "number" ? "n" : "s";

        const cellObj: XLSX.CellObject = {
          v: valueForExcel,
          t: excelType,
        };

        if (isFormula) {
          cellObj.f = cell.formula!.startsWith("=") ? cell.formula!.substring(1) : cell.formula!;
        }

        ws[coord] = cellObj;
      }
    });

    XLSX.utils.book_append_sheet(wb, ws, sheet.name);
  });

  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  const blob = new Blob([out], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename.replace(/\s+/g, "_")}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

// Imports an XLSX file buffer array into a structured Workbook model
export function importXlsxToWorkbook(arrayBuffer: ArrayBuffer): Partial<Workbook> {
  const data = new Uint8Array(arrayBuffer);
  const wb = XLSX.read(data, { type: "array", cellFormula: true });

  const sheets = wb.SheetNames.map((sheetName, order) => {
    const ws = wb.Sheets[sheetName];
    const cells: Record<string, PopulatedCell> = {};

    let maxRow = 100;
    let maxCol = 26;

    // Determine dimensions from ref
    if (ws["!ref"]) {
      const range = XLSX.utils.decode_range(ws["!ref"]);
      maxRow = Math.max(100, range.e.r + 20);
      maxCol = Math.max(26, range.e.c + 5);
    }

    Object.keys(ws).forEach((coord) => {
      if (coord.startsWith("!")) return; // Skip structural keys
      const cell = ws[coord];
      if (cell && cell.v !== undefined && cell.v !== null) {
        const isFormula = !!cell.f;
        const formulaStr = isFormula ? (cell.f!.startsWith("=") ? cell.f! : "=" + cell.f!) : null;
        const rawValue = String(cell.v);
        const parsedNum = Number(cell.v);

        cells[coord] = {
          value: isFormula ? formulaStr! : rawValue,
          valueType: isFormula ? "formula" : typeof cell.v === "number" ? "number" : "string",
          formula: formulaStr,
          computedValue: cell.v,
        };
      }
    });

    return {
      id: `sheet-xlsx-${order}-${Date.now()}`,
      name: sheetName,
      order,
      rowCount: maxRow,
      columnCount: maxCol,
      frozenRows: 0,
      frozenColumns: 0,
      cells,
      columnWidths: {},
      rowHeights: {},
      merges: [],
      hiddenRows: [],
      hiddenColumns: [],
    };
  });

  return {
    activeSheetId: sheets[0]?.id || "",
    sheets,
  };
}

// Computes workbook level statistics (sheet_count, cell_count, formula_count)
export function computeWorkbookMetrics(workbook: Workbook) {
  const sheetCount = workbook.sheets.length;
  let cellCount = 0;
  let formulaCount = 0;

  workbook.sheets.forEach((sheet) => {
    Object.keys(sheet.cells).forEach((coord) => {
      const cell = sheet.cells[coord];
      if (cell && cell.value !== undefined && cell.value !== null && cell.value !== "") {
        cellCount++;
        if (cell.formula) {
          formulaCount++;
        }
      }
    });
  });

  return {
    sheet_count: sheetCount,
    cell_count: cellCount,
    formula_count: formulaCount,
  };
}

// Helper to inject spreadsheet print stylesheet overrides for browser print output
export function injectSpreadsheetPrintStyles(): void {
  let styleElement = document.getElementById("ccsf-sheet-print-styles");
  if (!styleElement) {
    styleElement = document.createElement("style");
    styleElement.id = "ccsf-sheet-print-styles";
    styleElement.innerHTML = `
      @media print {
        @page {
          size: A4 landscape;
          margin: 10mm;
        }

        body {
          background: white !important;
          color: black !important;
        }

        /* Hide grid editors, sidebars, buttons, select-headers */
        .no-print,
        button,
        .tab-controls,
        .formula-bar,
        .formatting-toolbar,
        header,
        aside {
          display: none !important;
        }

        /* Ensure clean print layout of tables */
        .document-page-printable {
          width: 100% !important;
          border: none !important;
          box-shadow: none !important;
          padding: 0 !important;
          margin: 0 !important;
          page-break-inside: avoid;
        }

        table {
          width: 100% !important;
          border-collapse: collapse !important;
        }

        td, th {
          border: 1px solid #CBD5E1 !important;
          padding: 6px !important;
          color: black !important;
          background: transparent !important;
        }
      }
    `;
    document.head.appendChild(styleElement);
  }
  window.print();
}
