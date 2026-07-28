/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Copy,
  Maximize2,
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  FileSpreadsheet,
  Download,
  Upload,
  Undo2,
  Redo2,
  Search,
  ArrowUpDown,
  Monitor,
  Tablet as TabletIcon,
  Smartphone,
  Printer,
  Check,
  Clock,
  X,
  Edit2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { Workbook, Worksheet, PopulatedCell, CellFormat } from "../schema";
import { colIndexToName, parseCellAddress, recalculateWorkbook } from "../formulas/engine";
import {
  exportWorksheetToCsv,
  importCsvToWorksheet,
  injectSpreadsheetPrintStyles,
  exportWorkbookToXlsx,
  importXlsxToWorkbook,
} from "../import-export";

interface WorkbookEditorProps {
  initialWorkbook: Workbook;
  onSave: (
    workbook: Workbook,
    isMilestone?: boolean,
    versionTitle?: string,
    changeSummary?: string,
  ) => Promise<void>;
  saveStatus: "synced" | "saving" | "unsaved" | "error";
  setSaveStatus: (status: any) => void;
  versions?: any[];
  onRestoreSpecificVersion?: (version: any) => Promise<void>;
  role?: "viewer" | "member" | "admin" | "owner";
}

export function CCSFWorkbookEditor({
  initialWorkbook,
  onSave,
  saveStatus,
  setSaveStatus,
  versions = [],
  onRestoreSpecificVersion,
  role = "member",
}: WorkbookEditorProps) {
  const isReadOnly = role === "viewer";

  // Workbook state containing the complete sheet records
  const [workbook, setWorkbook] = useState<Workbook>(() => recalculateWorkbook(initialWorkbook));

  // History arrays for robust Undo/Redo
  const [history, setHistory] = useState<Workbook[]>([workbook]);
  const [historyIndex, setHistoryIndex] = useState(0);

  // Active worksheet & selection states
  const [activeSheetId, setActiveSheetId] = useState<string>(
    workbook.activeSheetId || workbook.sheets[0]?.id,
  );
  const [selectedCell, setSelectedCell] = useState<string>("A2");
  const [rangeStart, setRangeStart] = useState<string | null>("A2");
  const [rangeEnd, setRangeEnd] = useState<string | null>("A2");

  // Input editing states
  const [formulaInput, setFormulaInput] = useState<string>("");
  const [isEditingCell, setIsEditingCell] = useState(false);

  // Tab renaming states
  const [editingSheetId, setEditingSheetId] = useState<string | null>(null);
  const [sheetRenameVal, setSheetRenameVal] = useState("");

  // Layout presentation parameters
  const [zoom, setZoom] = useState(90);
  const [viewportMode, setViewportMode] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Utilities
  const [findText, setFindText] = useState("");
  const [replaceText, setReplaceText] = useState("");
  const [isFindReplaceOpen, setIsFindReplaceOpen] = useState(false);
  const [isMilestoneDialogOpen, setIsMilestoneDialogOpen] = useState(false);
  const [milestoneTitle, setMilestoneTitle] = useState("");
  const [milestoneDesc, setMilestoneDesc] = useState("");

  // Grid virtualization view bounds
  const [visibleRowStart, setVisibleRowStart] = useState(0);
  const [visibleRowEnd, setVisibleRowEnd] = useState(40);
  const [visibleColStart, setVisibleColStart] = useState(0);
  const [visibleColEnd, setVisibleColEnd] = useState(12);

  // Resolve current active sheet record
  const activeSheet = useMemo(() => {
    return workbook.sheets.find((s) => s.id === activeSheetId) || workbook.sheets[0];
  }, [workbook, activeSheetId]);

  // Sync state helpers
  const pushToStateWithHistory = (newWb: Workbook, skipHistory = false) => {
    const recalculated = recalculateWorkbook(newWb);
    setWorkbook(recalculated);
    setSaveStatus("unsaved");

    if (!skipHistory) {
      const nextHistory = history.slice(0, historyIndex + 1);
      setHistory([...nextHistory, recalculated]);
      setHistoryIndex(nextHistory.length);
    }
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setWorkbook(history[historyIndex - 1]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setWorkbook(history[historyIndex + 1]);
    }
  };

  // Populate formula input when cell selection changes
  useEffect(() => {
    if (!activeSheet) return;
    const cell = activeSheet.cells[selectedCell];
    setFormulaInput(cell ? cell.formula || cell.value : "");
  }, [selectedCell, activeSheetId]);

  // Sync workbook saves
  useEffect(() => {
    if (saveStatus !== "unsaved" || isReadOnly) return;
    const timer = setTimeout(() => {
      setSaveStatus("saving");
      onSave(workbook, false)
        .then(() => setSaveStatus("synced"))
        .catch(() => setSaveStatus("error"));
    }, 4000); // 4-second debounced save
    return () => clearTimeout(timer);
  }, [workbook, saveStatus, isReadOnly]);

  // Execute manual version milestone save
  const handleMilestoneSaveSubmit = async () => {
    if (!milestoneTitle.trim()) return;
    setSaveStatus("saving");
    setIsMilestoneDialogOpen(false);
    try {
      await onSave(workbook, true, milestoneTitle, milestoneDesc);
      setSaveStatus("synced");
      setMilestoneTitle("");
      setMilestoneDesc("");
    } catch {
      setSaveStatus("error");
    }
  };

  // Keyboard navigation & enter actions
  const handleKeyDown = (e: React.KeyboardEvent) => {
    const addr = parseCellAddress(selectedCell);
    if (!addr || !activeSheet) return;

    let col = addr.colIndex;
    let row = addr.rowIndex;

    if (!isEditingCell) {
      if (e.key === "ArrowUp") {
        row = Math.max(0, row - 1);
        e.preventDefault();
      } else if (e.key === "ArrowDown") {
        row = Math.min(activeSheet.rowCount - 1, row + 1);
        e.preventDefault();
      } else if (e.key === "ArrowLeft") {
        col = Math.max(0, col - 1);
        e.preventDefault();
      } else if (e.key === "ArrowRight") {
        col = Math.min(activeSheet.columnCount - 1, col + 1);
        e.preventDefault();
      } else if (e.key === "Tab") {
        col = e.shiftKey ? Math.max(0, col - 1) : Math.min(activeSheet.columnCount - 1, col + 1);
        e.preventDefault();
      } else if (e.key === "Enter") {
        setIsEditingCell(true);
        e.preventDefault();
      } else if (e.key === "Backspace" || e.key === "Delete") {
        handleCellUpdate("");
        e.preventDefault();
      }
    } else {
      if (e.key === "Enter" && !e.shiftKey) {
        setIsEditingCell(false);
        row = Math.min(activeSheet.rowCount - 1, row + 1);
        e.preventDefault();
      } else if (e.key === "Escape") {
        setIsEditingCell(false);
        const cell = activeSheet.cells[selectedCell];
        setFormulaInput(cell ? cell.formula || cell.value : "");
        e.preventDefault();
      }
    }

    const nextCell = `${colIndexToName(col)}${row + 1}`;
    if (nextCell !== selectedCell) {
      setSelectedCell(nextCell);
      setRangeStart(nextCell);
      setRangeEnd(nextCell);
    }
  };

  // Multi-cell range selection expansion
  const isCellSelected = (colIdx: number, rowIdx: number): boolean => {
    if (!rangeStart || !rangeEnd) return false;
    const start = parseCellAddress(rangeStart);
    const end = parseCellAddress(rangeEnd);
    if (!start || !end) return false;

    const minCol = Math.min(start.colIndex, end.colIndex);
    const maxCol = Math.max(start.colIndex, end.colIndex);
    const minRow = Math.min(start.rowIndex, end.rowIndex);
    const maxRow = Math.max(start.rowIndex, end.rowIndex);

    return colIdx >= minCol && colIdx <= maxCol && rowIdx >= minRow && rowIdx <= maxRow;
  };

  // Perform updates to cell contents
  const handleCellUpdate = (rawVal: string) => {
    if (isReadOnly || !activeSheet) return;

    const isFormula = rawVal.startsWith("=");
    let type: any = "string";
    const numericTest = Number(rawVal);
    if (!isFormula && !isNaN(numericTest) && rawVal.trim() !== "") {
      type = "number";
    } else if (isFormula) {
      type = "formula";
    }

    const newCell: PopulatedCell = {
      value: rawVal,
      valueType: type,
      formula: isFormula ? rawVal : null,
      computedValue: rawVal,
    };

    const nextSheets = workbook.sheets.map((s) => {
      if (s.id !== activeSheetId) return s;
      const updatedCells = { ...s.cells };
      if (rawVal.trim() === "") {
        delete updatedCells[selectedCell];
      } else {
        updatedCells[selectedCell] = newCell;
      }
      return { ...s, cells: updatedCells };
    });

    pushToStateWithHistory({ ...workbook, sheets: nextSheets });
  };

  // Set selected cells formatting bounds (Bold, Italic, Underline)
  const handleFormatChange = (key: keyof CellFormat, value: any) => {
    if (isReadOnly || !activeSheet) return;

    const nextSheets = workbook.sheets.map((s) => {
      if (s.id !== activeSheetId) return s;
      const updatedCells = { ...s.cells };
      const cell = updatedCells[selectedCell] || {
        value: "",
        valueType: "string",
        formula: null,
        computedValue: "",
      };

      updatedCells[selectedCell] = {
        ...cell,
        format: {
          ...(cell.format || {}),
          [key]: value,
        },
      };
      return { ...s, cells: updatedCells };
    });

    pushToStateWithHistory({ ...workbook, sheets: nextSheets });
  };

  // Clear formats
  const handleClearFormat = () => {
    if (isReadOnly || !activeSheet) return;
    const nextSheets = workbook.sheets.map((s) => {
      if (s.id !== activeSheetId) return s;
      const updatedCells = { ...s.cells };
      const cell = updatedCells[selectedCell];
      if (cell) {
        updatedCells[selectedCell] = {
          ...cell,
          format: undefined,
        };
      }
      return { ...s, cells: updatedCells };
    });
    pushToStateWithHistory({ ...workbook, sheets: nextSheets });
  };

  // Sheet Operations: Add Worksheet
  const handleAddSheet = () => {
    if (isReadOnly) return;
    const newId = `sheet-${Date.now()}`;
    const newOrder = workbook.sheets.length;
    const newSheet: Worksheet = {
      id: newId,
      name: `Sheet ${workbook.sheets.length + 1}`,
      order: newOrder,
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
    };

    pushToStateWithHistory({
      ...workbook,
      sheets: [...workbook.sheets, newSheet],
      activeSheetId: newId,
    });
    setActiveSheetId(newId);
  };

  // Rename Worksheet
  const handleRenameSheet = (newName: string) => {
    if (isReadOnly || !newName.trim()) return;
    const nextSheets = workbook.sheets.map((s) => {
      if (s.id !== activeSheetId) return s;
      return { ...s, name: newName };
    });
    pushToStateWithHistory({ ...workbook, sheets: nextSheets });
    setEditingSheetId(null);
  };

  // Duplicate Worksheet
  const handleDuplicateSheet = () => {
    if (isReadOnly || !activeSheet) return;
    const newId = `sheet-dup-${Date.now()}`;
    const name = `${activeSheet.name} (Copy)`;
    const newSheet: Worksheet = {
      ...activeSheet,
      id: newId,
      name,
      order: workbook.sheets.length,
      cells: JSON.parse(JSON.stringify(activeSheet.cells)),
    };

    pushToStateWithHistory({
      ...workbook,
      sheets: [...workbook.sheets, newSheet],
      activeSheetId: newId,
    });
    setActiveSheetId(newId);
    toast.success(`Duplicated sheet "${activeSheet.name}"`);
  };

  // Delete Worksheet
  const handleDeleteSheet = () => {
    if (isReadOnly || workbook.sheets.length <= 1) {
      toast.warning("Cannot delete the last remaining sheet tab.");
      return;
    }
    const nextSheets = workbook.sheets.filter((s) => s.id !== activeSheetId);
    const sorted = nextSheets.map((s, idx) => ({ ...s, order: idx }));
    const nextActive = sorted[0].id;

    pushToStateWithHistory({
      ...workbook,
      sheets: sorted,
      activeSheetId: nextActive,
    });
    setActiveSheetId(nextActive);
  };

  // Reorder worksheet tabs
  const handleMoveSheetOrder = (dir: "left" | "right") => {
    const idx = workbook.sheets.findIndex((s) => s.id === activeSheetId);
    if (idx === -1) return;
    const nextIdx = dir === "left" ? idx - 1 : idx + 1;
    if (nextIdx < 0 || nextIdx >= workbook.sheets.length) return;

    const sheets = [...workbook.sheets];
    const [temp] = sheets.splice(idx, 1);
    sheets.splice(nextIdx, 0, temp);

    const reordered = sheets.map((s, index) => ({ ...s, order: index }));
    pushToStateWithHistory({ ...workbook, sheets: reordered });
  };

  // Structural Actions: Insert Row
  const handleInsertRow = () => {
    if (isReadOnly || !activeSheet) return;
    const addr = parseCellAddress(selectedCell);
    if (!addr) return;

    const targetRow = addr.rowIndex;
    const nextSheets = workbook.sheets.map((s) => {
      if (s.id !== activeSheetId) return s;
      const updatedCells: Record<string, PopulatedCell> = {};

      Object.keys(s.cells).forEach((coord) => {
        const cAddr = parseCellAddress(coord);
        if (cAddr) {
          if (cAddr.rowIndex >= targetRow) {
            const nextCoord = `${cAddr.colName}${cAddr.rowNumber + 1}`;
            updatedCells[nextCoord] = s.cells[coord];
          } else {
            updatedCells[coord] = s.cells[coord];
          }
        }
      });

      return {
        ...s,
        rowCount: s.rowCount + 1,
        cells: updatedCells,
      };
    });

    pushToStateWithHistory({ ...workbook, sheets: nextSheets });
    toast.success(`Row inserted successfully at position ${targetRow + 1}`);
  };

  // Delete Row
  const handleDeleteRow = () => {
    if (isReadOnly || !activeSheet) return;
    const addr = parseCellAddress(selectedCell);
    if (!addr) return;

    const targetRow = addr.rowIndex;
    const nextSheets = workbook.sheets.map((s) => {
      if (s.id !== activeSheetId) return s;
      const updatedCells: Record<string, PopulatedCell> = {};

      Object.keys(s.cells).forEach((coord) => {
        const cAddr = parseCellAddress(coord);
        if (cAddr) {
          if (cAddr.rowIndex === targetRow) {
            // Delete (skip row item)
          } else if (cAddr.rowIndex > targetRow) {
            const nextCoord = `${cAddr.colName}${cAddr.rowNumber - 1}`;
            updatedCells[nextCoord] = s.cells[coord];
          } else {
            updatedCells[coord] = s.cells[coord];
          }
        }
      });

      return {
        ...s,
        rowCount: Math.max(1, s.rowCount - 1),
        cells: updatedCells,
      };
    });

    pushToStateWithHistory({ ...workbook, sheets: nextSheets });
    toast.success(`Deleted row ${targetRow + 1}`);
  };

  // Structural Actions: Insert Column
  const handleInsertColumn = () => {
    if (isReadOnly || !activeSheet) return;
    const addr = parseCellAddress(selectedCell);
    if (!addr) return;

    const targetColIdx = addr.colIndex;
    const nextSheets = workbook.sheets.map((s) => {
      if (s.id !== activeSheetId) return s;
      const updatedCells: Record<string, PopulatedCell> = {};

      Object.keys(s.cells).forEach((coord) => {
        const cAddr = parseCellAddress(coord);
        if (cAddr) {
          if (cAddr.colIndex >= targetColIdx) {
            const nextColName = colIndexToName(cAddr.colIndex + 1);
            const nextCoord = `${nextColName}${cAddr.rowNumber}`;
            updatedCells[nextCoord] = s.cells[coord];
          } else {
            updatedCells[coord] = s.cells[coord];
          }
        }
      });

      return {
        ...s,
        columnCount: s.columnCount + 1,
        cells: updatedCells,
      };
    });

    pushToStateWithHistory({ ...workbook, sheets: nextSheets });
    toast.success(`Inserted column at index ${colIndexToName(targetColIdx)}`);
  };

  // Delete Column
  const handleDeleteColumn = () => {
    if (isReadOnly || !activeSheet) return;
    const addr = parseCellAddress(selectedCell);
    if (!addr) return;

    const targetColIdx = addr.colIndex;
    const nextSheets = workbook.sheets.map((s) => {
      if (s.id !== activeSheetId) return s;
      const updatedCells: Record<string, PopulatedCell> = {};

      Object.keys(s.cells).forEach((coord) => {
        const cAddr = parseCellAddress(coord);
        if (cAddr) {
          if (cAddr.colIndex === targetColIdx) {
            // delete column
          } else if (cAddr.colIndex > targetColIdx) {
            const nextColName = colIndexToName(cAddr.colIndex - 1);
            const nextCoord = `${nextColName}${cAddr.rowNumber}`;
            updatedCells[nextCoord] = s.cells[coord];
          } else {
            updatedCells[coord] = s.cells[coord];
          }
        }
      });

      return {
        ...s,
        columnCount: Math.max(1, s.columnCount - 1),
        cells: updatedCells,
      };
    });

    pushToStateWithHistory({ ...workbook, sheets: nextSheets });
    toast.success(`Deleted column ${colIndexToName(targetColIdx)}`);
  };

  // Clipboard copy/paste mock interactions
  const handleCopy = () => {
    const cell = activeSheet.cells[selectedCell];
    if (cell) {
      navigator.clipboard.writeText(cell.value);
      toast.info("Copied formula content to clipboard.");
    }
  };

  const handlePaste = async () => {
    if (isReadOnly) return;
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        handleCellUpdate(text);
        toast.success("Pasted clipboard content successfully.");
      }
    } catch {
      toast.error("Failed to read clipboard details.");
    }
  };

  // Find and replace implementation
  const handleFindReplace = () => {
    if (isReadOnly || !findText.trim()) return;

    let replaceCount = 0;
    const nextSheets = workbook.sheets.map((s) => {
      if (s.id !== activeSheetId) return s;
      const updatedCells = { ...s.cells };

      Object.keys(s.cells).forEach((coord) => {
        const cell = s.cells[coord];
        if (cell.value && cell.value.includes(findText)) {
          const nextVal = cell.value.replaceAll(findText, replaceText);
          updatedCells[coord] = {
            ...cell,
            value: nextVal,
            computedValue: nextVal,
          };
          replaceCount++;
        }
      });

      return { ...s, cells: updatedCells };
    });

    pushToStateWithHistory({ ...workbook, sheets: nextSheets });
    setIsFindReplaceOpen(false);
    toast.success(`Find and Replace completed: ${replaceCount} cells updated.`);
  };

  // Sort Selected Range
  const handleSortRange = () => {
    if (isReadOnly || !rangeStart || !rangeEnd || !activeSheet) return;
    const start = parseCellAddress(rangeStart);
    const end = parseCellAddress(rangeEnd);
    if (!start || !end) return;

    const colIdx = start.colIndex;
    const minRow = Math.min(start.rowIndex, end.rowIndex);
    const maxRow = Math.max(start.rowIndex, end.rowIndex);

    const rowValuesList: { row: number; val: any }[] = [];
    for (let r = minRow; r <= maxRow; r++) {
      const cell = activeSheet.cells[`${colIndexToName(colIdx)}${r + 1}`];
      rowValuesList.push({ row: r, val: cell ? (cell.computedValue ?? cell.value) : "" });
    }

    rowValuesList.sort((a, b) => {
      const valA = a.val;
      const valB = b.val;
      if (typeof valA === "number" && typeof valB === "number") return valA - valB;
      return String(valA).localeCompare(String(valB));
    });

    const nextSheets = workbook.sheets.map((s) => {
      if (s.id !== activeSheetId) return s;
      const updatedCells = { ...s.cells };

      rowValuesList.forEach((item, idx) => {
        const targetRow = minRow + idx;
        const targetCoord = `${colIndexToName(colIdx)}${targetRow + 1}`;
        const sourceCell = s.cells[`${colIndexToName(colIdx)}${item.row + 1}`];
        if (sourceCell) {
          updatedCells[targetCoord] = { ...sourceCell };
        } else {
          delete updatedCells[targetCoord];
        }
      });

      return { ...s, cells: updatedCells };
    });

    pushToStateWithHistory({ ...workbook, sheets: nextSheets });
    toast.success("Sorted selected column range successfully.");
  };

  const handleExportCsv = () => {
    if (!activeSheet) return;
    const csvContent = exportWorksheetToCsv(activeSheet);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `${activeSheet.name.toLowerCase().replace(/\s+/g, "_")}_export.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV file exported successfully!");
  };

  const handleImportCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isReadOnly || !activeSheet) return;
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        const importedSheet = importCsvToWorksheet(text, activeSheetId, activeSheet.name);
        const nextSheets = workbook.sheets.map((s) => {
          if (s.id === activeSheetId) {
            return {
              ...importedSheet,
              order: s.order,
            };
          }
          return s;
        });
        pushToStateWithHistory({ ...workbook, sheets: nextSheets });
        toast.success("CSV file imported successfully!");
      }
    };
    reader.readAsText(file);
  };

  const handleExportXlsx = () => {
    exportWorkbookToXlsx(workbook, workbook.sheets[0]?.name || "ccsf_sheets_workbook");
    toast.success("XLSX workbook exported successfully!");
  };

  const handleImportXlsx = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isReadOnly) return;
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const buffer = event.target?.result as ArrayBuffer;
      if (buffer) {
        try {
          const imported = importXlsxToWorkbook(buffer);
          if (imported.sheets && imported.sheets.length > 0) {
            pushToStateWithHistory({
              ...workbook,
              sheets: imported.sheets as any,
              activeSheetId: imported.activeSheetId || imported.sheets[0].id,
            });
            setActiveSheetId(imported.activeSheetId || imported.sheets[0].id);
            toast.success("XLSX workbook imported successfully with all sheets!");
          }
        } catch {
          toast.error("Failed to parse XLSX workbook file.");
        }
      }
    };
    reader.readAsArrayBuffer(file);
  };

  return (
    <div
      className={`flex flex-col border border-slate-200 bg-white rounded-xl overflow-hidden shadow-sm dark:border-slate-800 dark:bg-slate-950 ${
        isFullscreen ? "fixed inset-0 z-50 h-screen w-screen" : "h-[calc(100vh-6rem)]"
      }`}
    >
      {/* 1. TOP SPREADSHEET ACTION BAR */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2 dark:border-slate-800 dark:bg-slate-900 no-print">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 mr-2">
            <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
            <span className="text-sm font-bold text-slate-900 dark:text-white truncate max-w-[180px]">
              {workbook.sheets.find((s) => s.id === activeSheetId)?.name || "CCSF Sheets"}
            </span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleUndo}
            disabled={historyIndex === 0}
            title="Undo"
          >
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRedo}
            disabled={historyIndex === history.length - 1}
            title="Redo"
          >
            <Redo2 className="h-4 w-4" />
          </Button>
          <div className="h-4 w-[1px] bg-slate-300 dark:bg-slate-700" />

          {/* Viewport overrides */}
          <div className="hidden sm:flex items-center gap-1">
            <Button
              variant={viewportMode === "desktop" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewportMode("desktop")}
            >
              <Monitor className="h-4 w-4" />
            </Button>
            <Button
              variant={viewportMode === "tablet" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewportMode("tablet")}
            >
              <TabletIcon className="h-4 w-4" />
            </Button>
            <Button
              variant={viewportMode === "mobile" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewportMode("mobile")}
            >
              <Smartphone className="h-4 w-4" />
            </Button>
          </div>
          <div className="h-4 w-[1px] bg-slate-300 dark:bg-slate-700 hidden sm:block" />

          {/* Find and Replace */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsFindReplaceOpen(true)}
            className="bg-white"
          >
            <Search className="mr-1 h-3.5 w-3.5" /> Find
          </Button>

          {/* Sort */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleSortRange}
            disabled={isReadOnly}
            className="bg-white"
          >
            <ArrowUpDown className="mr-1 h-3.5 w-3.5" /> Sort Range
          </Button>

          <div className="h-4 w-[1px] bg-slate-300 dark:bg-slate-700 hidden md:block" />

          {/* XLSX Import/Export */}
          {!isReadOnly && (
            <div className="hidden md:flex items-center gap-1">
              <label className="cursor-pointer">
                <Button variant="outline" size="sm" className="bg-white pointer-events-none">
                  <Upload className="mr-1 h-3.5 w-3.5" /> Import XLSX
                </Button>
                <input type="file" accept=".xlsx" className="hidden" onChange={handleImportXlsx} />
              </label>
            </div>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportXlsx}
            className="bg-white hidden md:flex"
          >
            <Download className="mr-1 h-3.5 w-3.5" /> Export XLSX
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={injectSpreadsheetPrintStyles}
            className="bg-white hidden md:flex"
          >
            <Printer className="mr-1 h-3.5 w-3.5" /> Print
          </Button>
        </div>

        {/* Sync save indicator status */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-xs text-slate-500">
            {saveStatus === "synced" && (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                <span className="text-emerald-600 font-medium">Saved</span>
              </>
            )}
            {saveStatus === "saving" && (
              <>
                <div className="h-3 w-3 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                <span>Saving...</span>
              </>
            )}
            {saveStatus === "unsaved" && (
              <>
                <div className="h-2 w-2 bg-amber-500 rounded-full animate-pulse" />
                <span>Changes pending</span>
              </>
            )}
            {saveStatus === "error" && (
              <span className="text-red-500 font-semibold">Save error</span>
            )}
          </div>

          {!isReadOnly && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsMilestoneDialogOpen(true)}
              className="bg-white"
            >
              <Clock className="mr-1 h-3.5 w-3.5" /> Snapshot
            </Button>
          )}

          <Button variant="ghost" size="sm" onClick={() => setIsFullscreen(!isFullscreen)}>
            <Maximize2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* 2. FORMATTING TOOLBAR */}
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50/50 p-2 dark:border-slate-800 dark:bg-slate-900/50 no-print">
        {/* Style decorators */}
        <Button
          variant={activeSheet?.cells[selectedCell]?.format?.bold ? "secondary" : "ghost"}
          size="sm"
          className="h-8 px-2"
          disabled={isReadOnly}
          onClick={() =>
            handleFormatChange("bold", !activeSheet?.cells[selectedCell]?.format?.bold)
          }
        >
          <Bold className="h-4 w-4" />
        </Button>
        <Button
          variant={activeSheet?.cells[selectedCell]?.format?.italic ? "secondary" : "ghost"}
          size="sm"
          className="h-8 px-2"
          disabled={isReadOnly}
          onClick={() =>
            handleFormatChange("italic", !activeSheet?.cells[selectedCell]?.format?.italic)
          }
        >
          <Italic className="h-4 w-4" />
        </Button>
        <Button
          variant={activeSheet?.cells[selectedCell]?.format?.underline ? "secondary" : "ghost"}
          size="sm"
          className="h-8 px-2"
          disabled={isReadOnly}
          onClick={() =>
            handleFormatChange("underline", !activeSheet?.cells[selectedCell]?.format?.underline)
          }
        >
          <Underline className="h-4 w-4" />
        </Button>
        <div className="h-5 w-[1px] bg-slate-300 dark:bg-slate-700 mx-1" />

        {/* Alignment controls */}
        <Button
          variant={
            activeSheet?.cells[selectedCell]?.format?.horizontalAlign === "left"
              ? "secondary"
              : "ghost"
          }
          size="sm"
          className="h-8 px-2"
          disabled={isReadOnly}
          onClick={() => handleFormatChange("horizontalAlign", "left")}
        >
          <AlignLeft className="h-4 w-4" />
        </Button>
        <Button
          variant={
            activeSheet?.cells[selectedCell]?.format?.horizontalAlign === "center"
              ? "secondary"
              : "ghost"
          }
          size="sm"
          className="h-8 px-2"
          disabled={isReadOnly}
          onClick={() => handleFormatChange("horizontalAlign", "center")}
        >
          <AlignCenter className="h-4 w-4" />
        </Button>
        <Button
          variant={
            activeSheet?.cells[selectedCell]?.format?.horizontalAlign === "right"
              ? "secondary"
              : "ghost"
          }
          size="sm"
          className="h-8 px-2"
          disabled={isReadOnly}
          onClick={() => handleFormatChange("horizontalAlign", "right")}
        >
          <AlignRight className="h-4 w-4" />
        </Button>
        <div className="h-5 w-[1px] bg-slate-300 dark:bg-slate-700 mx-1" />

        {/* Color presets (Approved brand colors!) */}
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="ghost"
            disabled={isReadOnly}
            onClick={() => handleFormatChange("background", "#F5002F")}
            title="Institutional Red BG"
            className="h-8 px-1.5"
          >
            <div className="h-3 w-3 rounded-full bg-[#F5002F]" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={isReadOnly}
            onClick={() => handleFormatChange("background", "#003B7A")}
            title="Institutional Navy BG"
            className="h-8 px-1.5"
          >
            <div className="h-3 w-3 rounded-full bg-[#003B7A]" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={isReadOnly}
            onClick={() => handleFormatChange("background", "#FFB300")}
            title="Institutional Gold BG"
            className="h-8 px-1.5"
          >
            <div className="h-3 w-3 rounded-full bg-[#FFB300]" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={isReadOnly}
            onClick={() => handleFormatChange("background", "#F1F5F9")}
            title="Light Gray BG"
            className="h-8 px-1.5"
          >
            <div className="h-3 w-3 rounded-full bg-[#F1F5F9] border" />
          </Button>
        </div>
        <div className="h-5 w-[1px] bg-slate-300 dark:bg-slate-700 mx-1" />

        {/* Number Formatting dropdown */}
        <Select
          value={activeSheet?.cells[selectedCell]?.format?.numberFormat || "general"}
          disabled={isReadOnly}
          onValueChange={(val: any) => handleFormatChange("numberFormat", val)}
        >
          <SelectTrigger className="w-32 h-8 bg-white text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="general">General</SelectItem>
            <SelectItem value="number">Number (0.00)</SelectItem>
            <SelectItem value="currency">Currency (ZAR)</SelectItem>
            <SelectItem value="percentage">Percentage (%)</SelectItem>
            <SelectItem value="date">Date</SelectItem>
            <SelectItem value="time">Time</SelectItem>
          </SelectContent>
        </Select>

        <Button
          variant="ghost"
          size="sm"
          className="h-8 text-xs"
          onClick={handleClearFormat}
          disabled={isReadOnly}
        >
          Clear Formats
        </Button>

        {/* Row & Column structural manipulators */}
        {!isReadOnly && (
          <>
            <div className="h-5 w-[1px] bg-slate-300 dark:bg-slate-700 mx-1" />
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs bg-white"
              onClick={handleInsertRow}
            >
              + Row
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs bg-white"
              onClick={handleDeleteRow}
            >
              - Row
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs bg-white"
              onClick={handleInsertColumn}
            >
              + Col
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs bg-white"
              onClick={handleDeleteColumn}
            >
              - Col
            </Button>
          </>
        )}
      </div>

      {/* 3. FORMULA BAR & CELL ADDRESS BOX */}
      <div className="flex items-center gap-1.5 border-b border-slate-200 bg-slate-50/20 px-3 py-1.5 dark:border-slate-800 dark:bg-slate-900/20 no-print">
        {/* Address indicator box */}
        <div className="flex h-7 w-14 items-center justify-center rounded bg-slate-100 dark:bg-slate-800 text-xs font-black text-slate-600 border dark:text-slate-300 select-none">
          {selectedCell}
        </div>
        <span className="text-slate-400 font-medium select-none">ƒx</span>

        {/* Formula Bar text input */}
        <Input
          value={formulaInput}
          onChange={(e) => {
            setFormulaInput(e.target.value);
            handleCellUpdate(e.target.value);
          }}
          onFocus={() => setIsEditingCell(true)}
          onBlur={() => setIsEditingCell(false)}
          disabled={isReadOnly}
          placeholder="Enter values or equations (e.g. =SUM(A1:B3), =B2-C2)"
          className="flex-1 h-7 text-xs bg-white font-mono shadow-inner border border-slate-200"
        />
      </div>

      {/* 4. MAIN EDITING GRID */}
      <div className="flex-1 overflow-auto flex bg-slate-100 dark:bg-slate-900 relative">
        <ScrollArea
          className="flex-1 w-full"
          onScroll={(e: any) => {
            const scrollTop = e.target.scrollTop;
            const scrollLeft = e.target.scrollLeft;
            const startR = Math.max(0, Math.floor(scrollTop / 26) - 5);
            const startC = Math.max(0, Math.floor(scrollLeft / 90) - 3);
            setVisibleRowStart(startR);
            setVisibleRowEnd(startR + 45);
            setVisibleColStart(startC);
            setVisibleColEnd(startC + 15);
          }}
        >
          {activeSheet ? (
            <div className="inline-block relative min-w-full">
              <table className="border-collapse text-xs select-none">
                {/* Columns Headers Row (A, B, C...) */}
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800">
                    <th className="sticky left-0 top-0 z-30 h-7 w-10 border border-slate-300 bg-slate-200 dark:border-slate-700 dark:bg-slate-800 flex items-center justify-center font-bold text-slate-500 select-none border-b-2" />
                    {Array.from({ length: activeSheet.columnCount }).map((_, cIdx) => {
                      if (cIdx < visibleColStart || cIdx > visibleColEnd) {
                        return <th key={cIdx} style={{ width: "90px" }} />;
                      }
                      const colName = colIndexToName(cIdx);
                      return (
                        <th
                          key={cIdx}
                          style={{ width: `${activeSheet.columnWidths[colName] || 100}px` }}
                          className="sticky top-0 z-20 h-7 border border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-800 font-bold text-slate-600 select-none text-center border-b-2"
                        >
                          {colName}
                        </th>
                      );
                    })}
                  </tr>
                </thead>

                {/* Rows data grids */}
                <tbody onKeyDown={handleKeyDown}>
                  {Array.from({ length: activeSheet.rowCount }).map((_, rIdx) => {
                    if (rIdx < visibleRowStart || rIdx > visibleRowEnd) {
                      return <tr key={rIdx} style={{ height: "26px" }} />;
                    }
                    return (
                      <tr key={rIdx} style={{ height: "26px" }} className="hover:bg-slate-50/20">
                        {/* Row Numbers (1, 2, 3...) */}
                        <td className="sticky left-0 z-20 w-10 border border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-800 font-bold text-slate-500 text-center select-none">
                          {rIdx + 1}
                        </td>

                        {/* Cell Grid Rendering */}
                        {Array.from({ length: activeSheet.columnCount }).map((_, cIdx) => {
                          if (cIdx < visibleColStart || cIdx > visibleColEnd) {
                            return <td key={cIdx} />;
                          }
                          const colName = colIndexToName(cIdx);
                          const coord = `${colName}${rIdx + 1}`;
                          const cell = activeSheet.cells[coord];
                          const isSelected = selectedCell === coord;
                          const inRange = isCellSelected(cIdx, rIdx);

                          let displayValue = "";
                          if (cell) {
                            const val =
                              cell.computedValue !== undefined ? cell.computedValue : cell.value;
                            displayValue = val === null ? "" : String(val);

                            if (
                              cell.format?.numberFormat === "currency" &&
                              !isNaN(Number(displayValue)) &&
                              displayValue !== ""
                            ) {
                              displayValue = `R ${Number(displayValue).toFixed(cell.format?.precision ?? 2)}`;
                            } else if (
                              cell.format?.numberFormat === "percentage" &&
                              !isNaN(Number(displayValue)) &&
                              displayValue !== ""
                            ) {
                              displayValue = `${(Number(displayValue) * 100).toFixed(0)}%`;
                            }
                          }

                          return (
                            <td
                              key={cIdx}
                              onClick={() => {
                                setSelectedCell(coord);
                                setRangeStart(coord);
                                setRangeEnd(coord);
                              }}
                              style={{
                                width: `${activeSheet.columnWidths[colName] || 100}px`,
                                fontWeight: cell?.format?.bold ? "bold" : "normal",
                                fontStyle: cell?.format?.italic ? "italic" : "normal",
                                textDecoration: cell?.format?.underline ? "underline" : "none",
                                textAlign: cell?.format?.horizontalAlign || "left",
                                backgroundColor: isSelected
                                  ? "#DBEAFE"
                                  : inRange
                                    ? "#EFF6FF"
                                    : cell?.format?.background || "transparent",
                                color: cell?.format?.textColor || "inherit",
                              }}
                              className={`border border-slate-200 dark:border-slate-800 p-1 truncate overflow-hidden cursor-cell text-xs ${
                                isSelected ? "ring-2 ring-primary ring-inset z-10" : ""
                              }`}
                            >
                              {displayValue}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex flex-1 items-center justify-center p-12 text-slate-400">
              No worksheet found. Add a sheet tab to get started.
            </div>
          )}
        </ScrollArea>
      </div>

      {/* 5. FOOTER SHEET TABS NAVIGATION */}
      <div className="h-11 border-t border-slate-200 bg-slate-50 flex items-center justify-between px-4 dark:border-slate-800 dark:bg-slate-900 select-none no-print">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {workbook.sheets.map((sheet, idx) => {
            const isTabActive = sheet.id === activeSheetId;
            const isTabEditing = editingSheetId === sheet.id;

            return (
              <div
                key={sheet.id}
                onClick={() => {
                  if (!isTabEditing) {
                    setActiveSheetId(sheet.id);
                    setSelectedCell("A2");
                  }
                }}
                onDoubleClick={() => {
                  if (!isReadOnly) {
                    setEditingSheetId(sheet.id);
                    setSheetRenameVal(sheet.name);
                  }
                }}
                className={`px-3 py-1.5 rounded-t-lg cursor-pointer text-xs font-bold transition flex items-center gap-1.5 border-t border-x ${
                  isTabActive
                    ? "bg-white text-institution-navy border-slate-300 dark:bg-slate-950 dark:border-slate-800"
                    : "bg-slate-100 text-slate-500 border-transparent hover:bg-slate-200"
                }`}
              >
                {isTabEditing ? (
                  <input
                    value={sheetRenameVal}
                    onChange={(e) => setSheetRenameVal(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleRenameSheet(sheetRenameVal);
                      if (e.key === "Escape") setEditingSheetId(null);
                    }}
                    onBlur={() => handleRenameSheet(sheetRenameVal)}
                    className="h-5 w-24 px-1 py-0 text-xs font-bold text-slate-800 border bg-white focus:outline-none"
                    autoFocus
                  />
                ) : (
                  <span className="flex items-center gap-1">
                    {sheet.name}
                    {!isReadOnly && isTabActive && (
                      <Edit2
                        className="h-3 w-3 text-slate-400 hover:text-slate-600"
                        onClick={() => {
                          setEditingSheetId(sheet.id);
                          setSheetRenameVal(sheet.name);
                        }}
                      />
                    )}
                  </span>
                )}

                {isTabActive && !isReadOnly && (
                  <div className="flex items-center gap-1 ml-1.5 border-l pl-1.5">
                    <button
                      onClick={() => handleMoveSheetOrder("left")}
                      disabled={idx === 0}
                      className="hover:text-primary"
                    >
                      ◀
                    </button>
                    <button
                      onClick={() => handleMoveSheetOrder("right")}
                      disabled={idx === workbook.sheets.length - 1}
                      className="hover:text-primary"
                    >
                      ▶
                    </button>
                    <button
                      onClick={handleDuplicateSheet}
                      title="Duplicate Sheet"
                      className="hover:text-primary p-0.5"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    <button onClick={handleDeleteSheet} className="hover:text-red-500 ml-1">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {!isReadOnly && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-full text-slate-500"
              onClick={handleAddSheet}
            >
              <Plus className="h-4 w-4" />
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-1.5"
            onClick={() => setZoom(Math.max(50, zoom - 10))}
          >
            Zoom Out
          </Button>
          <span className="text-xs font-semibold text-slate-500">{zoom}%</span>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-1.5"
            onClick={() => setZoom(Math.min(150, zoom + 10))}
          >
            Zoom In
          </Button>
        </div>
      </div>

      {/* 6. FIND AND REPLACE TOOL MODAL DIALOG */}
      <Dialog open={isFindReplaceOpen} onOpenChange={setIsFindReplaceOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Find and Replace Range</DialogTitle>
            <DialogDescription>
              Search through the active sheet cell matrices and replace values.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase">Text to Find</label>
              <Input
                value={findText}
                onChange={(e) => setFindText(e.target.value)}
                className="bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase">Replace With</label>
              <Input
                value={replaceText}
                onChange={(e) => setReplaceText(e.target.value)}
                className="bg-white"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsFindReplaceOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleFindReplace}>Replace All</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 7. VERSION SNAPSHOT DIALOG */}
      <Dialog open={isMilestoneDialogOpen} onOpenChange={setIsMilestoneDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Workbook Version Snapshot</DialogTitle>
            <DialogDescription>
              Saves the current sheet grids content state as an atomic JSONB version record.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase">Milestone Title</label>
              <Input
                placeholder="e.g., Weekly Sum validated"
                value={milestoneTitle}
                onChange={(e) => setMilestoneTitle(e.target.value)}
                className="bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase">
                Change Summary (Optional)
              </label>
              <Input
                placeholder="Enter details..."
                value={milestoneDesc}
                onChange={(e) => setMilestoneDesc(e.target.value)}
                className="bg-white"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsMilestoneDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleMilestoneSaveSubmit} disabled={!milestoneTitle.trim()}>
              Create Snapshot
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
