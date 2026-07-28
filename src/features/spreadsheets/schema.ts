/* eslint-disable @typescript-eslint/no-explicit-any */
export interface CellFormat {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  horizontalAlign?: "left" | "center" | "right" | "justify";
  verticalAlign?: "top" | "middle" | "bottom";
  numberFormat?: "general" | "number" | "currency" | "percentage" | "date" | "time";
  background?: string | null;
  textColor?: string | null;
  border?: string | null;
  precision?: number | null;
}

export interface PopulatedCell {
  value: string;
  valueType: "string" | "number" | "boolean" | "formula";
  formula: string | null;
  computedValue: string | number | boolean | null;
  format?: CellFormat;
}

export interface Worksheet {
  id: string;
  name: string;
  order: number;
  rowCount: number;
  columnCount: number;
  frozenRows: number;
  frozenColumns: number;
  cells: Record<string, PopulatedCell>; // sparse storage (e.g. "A1": PopulatedCell)
  columnWidths: Record<string, number>; // e.g. "A": 100
  rowHeights: Record<string, number>; // e.g. "0": 25
  merges: string[]; // e.g. ["A1:B2"]
  hiddenRows: number[];
  hiddenColumns: number[];
}

export interface Workbook {
  schemaVersion: number;
  kind: "workbook";
  activeSheetId: string;
  sheets: Worksheet[];
  namedRanges: any[];
  settings: {
    locale: string;
    calculationMode: "automatic" | "manual";
  };
}
