/* eslint-disable @typescript-eslint/no-explicit-any */
import { Workbook, Worksheet } from "../schema";

// Converts a column index (e.g. 0) to column name (e.g. "A", "Z", "AA")
export function colIndexToName(col: number): string {
  let name = "";
  let temp = col;
  while (temp >= 0) {
    name = String.fromCharCode((temp % 26) + 65) + name;
    temp = Math.floor(temp / 26) - 1;
  }
  return name;
}

// Converts a column name (e.g. "A", "AA") to column index (e.g. 0)
export function colNameToIndex(name: string): number {
  let index = 0;
  const cleanName = name.toUpperCase().replace(/\$/g, "").trim();
  for (let i = 0; i < cleanName.length; i++) {
    index = index * 26 + (cleanName.charCodeAt(i) - 64);
  }
  return index - 1;
}

// Parses a cell address string like "$A$1" or "Sheet2!$B$10" into sheet, column, row
export interface ParsedAddress {
  sheetName: string | null;
  colName: string;
  rowNumber: number; // 1-based row number
  colIndex: number; // 0-based col index
  rowIndex: number; // 0-based row index
}

export function parseCellAddress(address: string): ParsedAddress | null {
  const clean = address.trim();
  if (!clean) return null;

  let sheetName: string | null = null;
  let cellPart = clean;

  const bangIndex = clean.indexOf("!");
  if (bangIndex !== -1) {
    sheetName = clean.substring(0, bangIndex).replace(/^['"]|['"]$/g, "");
    cellPart = clean.substring(bangIndex + 1);
  }

  // Strip absolute anchor $ characters
  cellPart = cellPart.replace(/\$/g, "");

  const match = cellPart.match(/^([A-Za-z]+)([0-9]+)$/);
  if (!match) return null;

  const colName = match[1].toUpperCase();
  const rowNumStr = match[2];
  const rowNumber = parseInt(rowNumStr, 10);

  return {
    sheetName,
    colName,
    rowNumber,
    colIndex: colNameToIndex(colName),
    rowIndex: rowNumber - 1,
  };
}

// Expands a range address like "A1:B3" or "$A$1:$B$3" or "Sheet1!$A$1:$B$3" into an array of individual cell coordinates
export function expandRange(rangeStr: string): string[] {
  const parts = rangeStr.split(":");
  if (parts.length === 1) return [parts[0].trim().replace(/\$/g, "").toUpperCase()];

  const startAddr = parseCellAddress(parts[0]);
  const endAddr = parseCellAddress(parts[1]);

  if (!startAddr || !endAddr) return [];

  const minCol = Math.min(startAddr.colIndex, endAddr.colIndex);
  const maxCol = Math.max(startAddr.colIndex, endAddr.colIndex);
  const minRow = Math.min(startAddr.rowIndex, endAddr.rowIndex);
  const maxRow = Math.max(startAddr.rowIndex, endAddr.rowIndex);

  const coords: string[] = [];
  for (let r = minRow; r <= maxRow; r++) {
    for (let c = minCol; c <= maxCol; c++) {
      coords.push(`${colIndexToName(c)}${r + 1}`);
    }
  }
  return coords;
}

// Evaluates a workbook completely, resolving all formulas and circular dependency cycles.
export function recalculateWorkbook(workbook: Workbook): Workbook {
  const sheets = workbook.sheets.map((s) => ({
    ...s,
    cells: { ...s.cells },
  }));
  const computedWorkbook = { ...workbook, sheets };

  // Track currently resolving cells to detect circular loops
  const resolving = new Set<string>();
  const resolvedCache: Record<string, any> = {}; // key format: "sheetId:cellAddress"

  // Resolves value of a cell recursively
  function getCellValue(sheetId: string, cellAddress: string): any {
    const parsed = parseCellAddress(cellAddress);
    let targetSheetId = sheetId;
    let coord = cellAddress.toUpperCase().replace(/\$/g, "");

    if (parsed) {
      if (parsed.sheetName) {
        const foundSheet = sheets.find(
          (s) => s.name.toUpperCase() === parsed.sheetName!.toUpperCase(),
        );
        if (foundSheet) {
          targetSheetId = foundSheet.id;
        } else {
          return "#REF!";
        }
      }
      coord = `${parsed.colName}${parsed.rowNumber}`;
    }

    const cacheKey = `${targetSheetId}:${coord}`;
    if (resolvedCache[cacheKey] !== undefined) {
      return resolvedCache[cacheKey];
    }

    if (resolving.has(cacheKey)) {
      return "#CYCLE!"; // Circular reference detected
    }

    resolving.add(cacheKey);

    const sheet = sheets.find((s) => s.id === targetSheetId);
    if (!sheet) {
      resolving.delete(cacheKey);
      return "#REF!";
    }

    const cell = sheet.cells[coord];
    if (!cell) {
      resolving.delete(cacheKey);
      return null; // Empty cell
    }

    if (!cell.formula) {
      const parsedNum = Number(cell.value);
      const val = !isNaN(parsedNum) && cell.value.trim() !== "" ? parsedNum : cell.value;
      resolvedCache[cacheKey] = val;
      resolving.delete(cacheKey);
      return val;
    }

    // Resolve formula safely without using eval() or Function
    const evaluatedValue = evaluateFormulaSafely(
      cell.formula,
      sheet,
      computedWorkbook,
      (sId, addr) => {
        // Callback to resolve dependency cells on any worksheet
        return getCellValue(sId, addr);
      },
    );

    resolvedCache[cacheKey] = evaluatedValue;
    resolving.delete(cacheKey);
    return evaluatedValue;
  }

  // Iterate over all worksheets and cell grids and recalculate
  sheets.forEach((sheet) => {
    Object.keys(sheet.cells).forEach((coord) => {
      sheet.cells[coord].computedValue = getCellValue(sheet.id, coord);
    });
  });

  return computedWorkbook;
}

// Custom simple tokenize & parse safe formula evaluation
export function evaluateFormulaSafely(
  formulaStr: string,
  currentSheet: Worksheet,
  workbook: Workbook,
  resolveCellVal: (sheetId: string, address: string) => any,
): string | number | boolean {
  let clean = formulaStr.trim();
  if (clean.startsWith("=")) {
    clean = clean.substring(1);
  }

  // Clean empty formula strings
  if (!clean) return "";

  // 1. Check for function-style formulas (e.g. SUM(A1:B3) or IF(A1>0, "Yes", "No"))
  const funcMatch = clean.match(/^([A-Za-z_]+)\((.*)\)$/s);
  if (funcMatch) {
    const funcName = funcMatch[1].toUpperCase();
    const argsStr = funcMatch[2];

    // Parse arguments respecting commas, ignoring those inside nested functions
    const args = parseArgs(argsStr);

    return evaluateFunction(funcName, args, currentSheet, workbook, resolveCellVal);
  }

  // 2. Check for basic arithmetic equations (e.g. A1+B1 or C2/B5)
  // We resolve tokens, check precedence (+, -, *, /), and evaluate without eval()
  try {
    return evaluateArithmeticExpression(clean, currentSheet, workbook, resolveCellVal);
  } catch (err: any) {
    if (err.message === "CYCLE") return "#CYCLE!";
    if (err.message === "DIV0") return "#DIV/0!";
    if (err.message === "VALUE") return "#VALUE!";
    if (err.message === "REF") return "#REF!";
    return "#NAME?";
  }
}

// Parses arguments list splitting by commas, but ignores commas nested inside parentheses
function parseArgs(argsStr: string): string[] {
  const args: string[] = [];
  let currentArg = "";
  let parenDepth = 0;
  let inQuotes = false;

  for (let i = 0; i < argsStr.length; i++) {
    const char = argsStr[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    }
    if (!inQuotes) {
      if (char === "(") parenDepth++;
      else if (char === ")") parenDepth--;
    }

    if (char === "," && parenDepth === 0 && !inQuotes) {
      args.push(currentArg.trim());
      currentArg = "";
    } else {
      currentArg += char;
    }
  }
  if (currentArg.trim() || args.length > 0) {
    args.push(currentArg.trim());
  }
  return args;
}

// Safe function evaluator implementing core requirements
function evaluateFunction(
  name: string,
  args: string[],
  currentSheet: Worksheet,
  workbook: Workbook,
  resolveCellVal: (sheetId: string, address: string) => any,
): any {
  // Helpers to resolve arguments values (expands ranges or parses static parameters)
  const resolveArgToValuesList = (arg: string): any[] => {
    let targetSheet = currentSheet;
    let cellPart = arg.trim();

    const bangIdx = cellPart.indexOf("!");
    if (bangIdx !== -1) {
      const sheetName = cellPart.substring(0, bangIdx).replace(/^['"]|['"]$/g, "");
      const foundSheet = workbook.sheets.find((s) => s.name === sheetName);
      if (foundSheet) targetSheet = foundSheet;
      else return ["#REF!"];
      cellPart = cellPart.substring(bangIdx + 1);
    }

    cellPart = cellPart.replace(/\$/g, "");

    if (cellPart.includes(":")) {
      const coords = expandRange(cellPart);
      return coords.map((c) => resolveCellVal(targetSheet.id, c));
    }

    // Single cell or static constant value
    const addr = parseCellAddress(cellPart);
    if (addr) {
      return [resolveCellVal(targetSheet.id, cellPart)];
    }

    // String constant or numeric literal
    if (cellPart.startsWith('"') && cellPart.endsWith('"')) {
      return [cellPart.substring(1, cellPart.length - 1)];
    }

    if (cellPart.toUpperCase() === "TRUE") return [true];
    if (cellPart.toUpperCase() === "FALSE") return [false];

    const parsedNum = Number(cellPart);
    return isNaN(parsedNum) ? [cellPart] : [parsedNum];
  };

  switch (name) {
    case "SUM": {
      const list = args.flatMap(resolveArgToValuesList);
      if (list.includes("#CYCLE!")) return "#CYCLE!";
      if (list.includes("#REF!")) return "#REF!";
      if (list.includes("#DIV/0!")) return "#DIV/0!";
      if (list.includes("#VALUE!")) return "#VALUE!";
      return list.reduce((acc, val) => {
        const num = Number(val);
        return isNaN(num) ? acc : acc + num;
      }, 0);
    }
    case "AVERAGE": {
      const list = args.flatMap(resolveArgToValuesList);
      if (list.includes("#CYCLE!")) return "#CYCLE!";
      if (list.includes("#REF!")) return "#REF!";
      const nums = list.filter((v) => typeof v === "number" && !isNaN(v));
      if (nums.length === 0) return "#DIV/0!";
      const sum = nums.reduce((acc, val) => acc + val, 0);
      return sum / list.length;
    }
    case "MIN": {
      const list = args.flatMap(resolveArgToValuesList);
      if (list.includes("#CYCLE!")) return "#CYCLE!";
      if (list.includes("#REF!")) return "#REF!";
      const nums = list.filter((v) => typeof v === "number" && !isNaN(v));
      if (nums.length === 0) return 0;
      return Math.min(...nums);
    }
    case "MAX": {
      const list = args.flatMap(resolveArgToValuesList);
      if (list.includes("#CYCLE!")) return "#CYCLE!";
      if (list.includes("#REF!")) return "#REF!";
      const nums = list.filter((v) => typeof v === "number" && !isNaN(v));
      if (nums.length === 0) return 0;
      return Math.max(...nums);
    }
    case "COUNT": {
      const list = args.flatMap(resolveArgToValuesList);
      if (list.includes("#CYCLE!")) return "#CYCLE!";
      if (list.includes("#REF!")) return "#REF!";
      return list.filter((v) => typeof v === "number" && !isNaN(v)).length;
    }
    case "COUNTA": {
      const list = args.flatMap(resolveArgToValuesList);
      if (list.includes("#CYCLE!")) return "#CYCLE!";
      if (list.includes("#REF!")) return "#REF!";
      return list.filter((v) => v !== null && v !== "").length;
    }
    case "IF": {
      if (args.length < 2) return "#VALUE!";
      const condResult = evaluateBooleanExpression(args[0], currentSheet, workbook, resolveCellVal);
      if (condResult === "#CYCLE!") return "#CYCLE!";
      if (condResult === "#REF!") return "#REF!";
      if (condResult === "#VALUE!") return "#VALUE!";

      const trueVal = args[1].startsWith('"')
        ? args[1].slice(1, -1)
        : resolveArgToValuesList(args[1])[0];
      const falseVal = args[2]
        ? args[2].startsWith('"')
          ? args[2].slice(1, -1)
          : resolveArgToValuesList(args[2])[0]
        : "";
      return condResult ? trueVal : falseVal;
    }
    case "AND": {
      const conds = args.map((a) =>
        evaluateBooleanExpression(a, currentSheet, workbook, resolveCellVal),
      );
      if (conds.includes("#CYCLE!")) return "#CYCLE!";
      if (conds.includes("#REF!")) return "#REF!";
      return conds.every((c) => c === true);
    }
    case "OR": {
      const conds = args.map((a) =>
        evaluateBooleanExpression(a, currentSheet, workbook, resolveCellVal),
      );
      if (conds.includes("#CYCLE!")) return "#CYCLE!";
      if (conds.includes("#REF!")) return "#REF!";
      return conds.some((c) => c === true);
    }
    case "NOT": {
      if (args.length !== 1) return "#VALUE!";
      const cond = evaluateBooleanExpression(args[0], currentSheet, workbook, resolveCellVal);
      if (cond === "#CYCLE!") return "#CYCLE!";
      if (cond === "#REF!") return "#REF!";
      return !cond;
    }
    case "ROUND": {
      if (args.length < 1) return "#VALUE!";
      const val0 = resolveArgToValuesList(args[0])[0];
      if (val0 === "#CYCLE!") return "#CYCLE!";
      if (val0 === "#REF!") return "#REF!";
      const num = Number(val0);
      const decimals = args[1] ? Number(resolveArgToValuesList(args[1])[0]) : 0;
      if (isNaN(num) || isNaN(decimals)) return "#VALUE!";
      const factor = Math.pow(10, decimals);
      return Math.round(num * factor) / factor;
    }
    case "ABS": {
      if (args.length !== 1) return "#VALUE!";
      const val = resolveArgToValuesList(args[0])[0];
      if (val === "#CYCLE!") return "#CYCLE!";
      if (val === "#REF!") return "#REF!";
      const num = Number(val);
      if (isNaN(num)) return "#VALUE!";
      return Math.abs(num);
    }
    case "CONCAT": {
      const list = args.flatMap(resolveArgToValuesList);
      if (list.includes("#CYCLE!")) return "#CYCLE!";
      if (list.includes("#REF!")) return "#REF!";
      return list.map((v) => (v === null ? "" : String(v))).join("");
    }
    case "LEFT": {
      if (args.length < 1) return "#VALUE!";
      const val = resolveArgToValuesList(args[0])[0];
      if (val === "#CYCLE!") return "#CYCLE!";
      if (val === "#REF!") return "#REF!";
      const len = args[1] ? Number(resolveArgToValuesList(args[1])[0]) : 1;
      if (isNaN(len)) return "#VALUE!";
      return String(val || "").substring(0, len);
    }
    case "RIGHT": {
      if (args.length < 1) return "#VALUE!";
      const val = resolveArgToValuesList(args[0])[0];
      if (val === "#CYCLE!") return "#CYCLE!";
      if (val === "#REF!") return "#REF!";
      const len = args[1] ? Number(resolveArgToValuesList(args[1])[0]) : 1;
      if (isNaN(len)) return "#VALUE!";
      const str = String(val || "");
      return str.substring(str.length - len);
    }
    case "LEN": {
      if (args.length !== 1) return "#VALUE!";
      const val = resolveArgToValuesList(args[0])[0];
      if (val === "#CYCLE!") return "#CYCLE!";
      if (val === "#REF!") return "#REF!";
      return String(val || "").length;
    }
    case "TODAY": {
      return new Date().toISOString().substring(0, 10);
    }
    case "DATE": {
      if (args.length !== 3) return "#VALUE!";
      const y = Number(resolveArgToValuesList(args[0])[0]);
      const m = Number(resolveArgToValuesList(args[1])[0]);
      const d = Number(resolveArgToValuesList(args[2])[0]);
      if (isNaN(y) || isNaN(m) || isNaN(d)) return "#VALUE!";
      return new Date(y, m - 1, d).toISOString().substring(0, 10);
    }
    default:
      return "#NAME?";
  }
}

// Simple Boolean expression parser (handles A1>10, B2="Validated", C1<=D2)
function evaluateBooleanExpression(
  exprStr: string,
  currentSheet: Worksheet,
  workbook: Workbook,
  resolveCellVal: (sheetId: string, address: string) => any,
): boolean | string {
  const clean = exprStr.trim();
  const operatorMatch = clean.match(/^(.*?)(>=|<=|>|<|=|!=)(.*)$/);
  if (!operatorMatch) {
    let targetSheet = currentSheet;
    let cellPart = clean;

    const bangIdx = clean.indexOf("!");
    if (bangIdx !== -1) {
      const sheetName = clean.substring(0, bangIdx).replace(/^['"]|['"]$/g, "");
      const foundSheet = workbook.sheets.find((s) => s.name === sheetName);
      if (foundSheet) targetSheet = foundSheet;
      else return "#REF!";
      cellPart = clean.substring(bangIdx + 1);
    }

    cellPart = cellPart.replace(/\$/g, "");

    const addr = parseCellAddress(cellPart);
    if (addr) {
      const val = resolveCellVal(targetSheet.id, cellPart);
      if (val === "#CYCLE!") return "#CYCLE!";
      if (val === "#REF!") return "#REF!";
      return !!val;
    }
    return clean.toUpperCase() === "TRUE";
  }

  const leftSide = operatorMatch[1].trim();
  const operator = operatorMatch[2];
  const rightSide = operatorMatch[3].trim();

  const resolveExprVal = (side: string): any => {
    let targetSheet = currentSheet;
    let cellPart = side;

    const bangIdx = side.indexOf("!");
    if (bangIdx !== -1) {
      const sheetName = side.substring(0, bangIdx).replace(/^['"]|['"]$/g, "");
      const foundSheet = workbook.sheets.find((s) => s.name === sheetName);
      if (foundSheet) targetSheet = foundSheet;
      else return "#REF!";
      cellPart = side.substring(bangIdx + 1);
    }

    cellPart = cellPart.replace(/\$/g, "");

    const addr = parseCellAddress(cellPart);
    if (addr) {
      return resolveCellVal(targetSheet.id, cellPart);
    }
    if (cellPart.startsWith('"') && cellPart.endsWith('"')) {
      return cellPart.slice(1, -1);
    }
    const num = Number(cellPart);
    return isNaN(num) ? cellPart : num;
  };

  const left = resolveExprVal(leftSide);
  const right = resolveExprVal(rightSide);

  if (left === "#CYCLE!" || right === "#CYCLE!") return "#CYCLE!";
  if (left === "#REF!" || right === "#REF!") return "#REF!";

  switch (operator) {
    case "=":
      return left == right;
    case "!=":
      return left != right;
    case ">":
      return left > right;
    case "<":
      return left < right;
    case ">=":
      return left >= right;
    case "<=":
      return left <= right;
    default:
      return false;
  }
}

// Safe, clean tokenizer and math parser for formulas like A1+B1/2-C5
function evaluateArithmeticExpression(
  expr: string,
  currentSheet: Worksheet,
  workbook: Workbook,
  resolveCellVal: (sheetId: string, address: string) => any,
): number | string {
  // Tokenize the math expression
  const tokens: string[] = [];
  let currentToken = "";

  for (let i = 0; i < expr.length; i++) {
    const char = expr[i];
    if (["+", "-", "*", "/", "(", ")"].includes(char)) {
      if (currentToken.trim()) {
        tokens.push(currentToken.trim());
        currentToken = "";
      }
      tokens.push(char);
    } else {
      currentToken += char;
    }
  }
  if (currentToken.trim()) {
    tokens.push(currentToken.trim());
  }

  // Resolve references and string constants in tokens
  const resolvedTokens = tokens.map((token) => {
    if (["+", "-", "*", "/", "(", ")"].includes(token)) {
      return token;
    }
    let targetSheet = currentSheet;
    let cellPart = token;

    const bangIdx = token.indexOf("!");
    if (bangIdx !== -1) {
      const sheetName = token.substring(0, bangIdx).replace(/^['"]|['"]$/g, "");
      const foundSheet = workbook.sheets.find((s) => s.name === sheetName);
      if (foundSheet) targetSheet = foundSheet;
      else throw new Error("REF");
      cellPart = token.substring(bangIdx + 1);
    }

    cellPart = cellPart.replace(/\$/g, "");

    const addr = parseCellAddress(cellPart);
    if (addr) {
      const val = resolveCellVal(targetSheet.id, cellPart);
      if (val === "#CYCLE!") throw new Error("CYCLE");
      if (val === "#REF!") throw new Error("REF");
      const num = Number(val);
      if (isNaN(num)) throw new Error("VALUE");
      return String(num);
    }
    const num = Number(token);
    if (isNaN(num)) return "0"; // Treat text as 0 in simple arithmetic
    return String(num);
  });

  // Evaluate simple expression using stack-based calculations
  return evaluateResolvedTokens(resolvedTokens);
}

function evaluateResolvedTokens(tokens: string[]): number {
  const values: number[] = [];
  const ops: string[] = [];

  const precedence = (op: string) => {
    if (op === "+" || op === "-") return 1;
    if (op === "*" || op === "/") return 2;
    return 0;
  };

  const applyOp = (op: string, b: number, a: number): number => {
    switch (op) {
      case "+":
        return a + b;
      case "-":
        return a - b;
      case "*":
        return a * b;
      case "/": {
        if (b === 0) throw new Error("DIV0");
        return a / b;
      }
    }
    return 0;
  };

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === "(") {
      ops.push(token);
    } else if (token === ")") {
      while (ops.length && ops[ops.length - 1] !== "(") {
        values.push(applyOp(ops.pop()!, values.pop()!, values.pop()!));
      }
      ops.pop(); // pop '('
    } else if (["+", "-", "*", "/"].includes(token)) {
      while (ops.length && precedence(ops[ops.length - 1]) >= precedence(token)) {
        values.push(applyOp(ops.pop()!, values.pop()!, values.pop()!));
      }
      ops.push(token);
    } else {
      values.push(parseFloat(token));
    }
  }

  while (ops.length) {
    values.push(applyOp(ops.pop()!, values.pop()!, values.pop()!));
  }

  return values[0] || 0;
}
