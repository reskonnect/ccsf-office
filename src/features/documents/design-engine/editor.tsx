/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect, useTransition, useMemo } from "react";
import {
  Undo2,
  Redo2,
  Printer,
  Plus,
  Trash2,
  Copy,
  ChevronUp,
  ChevronDown,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Layout,
  Type,
  FileText,
  Grid,
  Shield,
  Phone,
  AlertTriangle,
  Lightbulb,
  CheckSquare,
  GitBranch,
  CalendarRange,
  MapPin,
  List,
  PenTool,
  Save,
  Clock,
  Map,
  X,
  AlertCircle,
  Check,
  Smartphone,
  Tablet as TabletIcon,
  Monitor,
  Image as ImageIcon,
  Columns,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { BRAND_ASSETS } from "@/lib/brand-assets";
import {
  StructuredDocument,
  DocumentPage,
  DocumentBlock,
  PreflightIssue,
  BlockType,
} from "./schema";
import { BLOCK_DEFINITIONS } from "./block-types";
import { DOCUMENT_BRAND_TOKENS } from "./brand-tokens";
import { checkPageHeightLimit, estimateBlockHeight } from "./layout-engine";
import { createBlankPage, duplicatePage, reorderPages } from "./pagination";
import { runPreflightCheck } from "./preflight";
import { triggerPrintToPdf } from "./export";

interface EditorProps {
  initialDocument: StructuredDocument;
  onSave: (
    doc: StructuredDocument,
    isMilestone?: boolean,
    milestoneLabel?: string,
  ) => Promise<void>;
  onRestoreVersion?: () => void;
  versions?: any[];
  onRestoreSpecificVersion?: (version: any) => Promise<void>;
  role?: "viewer" | "member" | "admin" | "owner";
}

export function NativeDocumentEditor({
  initialDocument,
  onSave,
  onRestoreVersion,
  versions = [],
  onRestoreSpecificVersion,
  role = "member",
}: EditorProps) {
  const isReadOnly = role === "viewer";

  // State management
  const [documentState, setDocumentState] = useState<StructuredDocument>(initialDocument);
  const [history, setHistory] = useState<StructuredDocument[]>([initialDocument]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const [activePageIndex, setActivePageIndex] = useState(0);
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);

  const [zoom, setZoom] = useState(80); // percentage 50 - 150
  const [viewportMode, setViewportMode] = useState<"desktop" | "tablet" | "mobile">("desktop");

  const [saveStatus, setSaveStatus] = useState<"synced" | "saving" | "unsaved" | "error">("synced");
  const [isPending, startTransition] = useTransition();

  const [isMilestoneDialogOpen, setIsMilestoneDialogOpen] = useState(false);
  const [milestoneLabel, setMilestoneLabel] = useState("");
  const [milestoneDesc, setMilestoneDesc] = useState("");

  const [preflightIssues, setPreflightIssues] = useState<PreflightIssue[]>([]);
  const [showPreflightPanel, setShowPreflightPanel] = useState(false);

  // Undo/Redo Helper
  const updateDocumentState = (newDoc: StructuredDocument, skipHistory = false) => {
    setDocumentState(newDoc);
    setSaveStatus("unsaved");

    if (!skipHistory) {
      const nextHistory = history.slice(0, historyIndex + 1);
      setHistory([...nextHistory, newDoc]);
      setHistoryIndex(nextHistory.length);
    }
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setDocumentState(history[historyIndex - 1]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setDocumentState(history[historyIndex + 1]);
    }
  };

  // Debounced Autosave
  useEffect(() => {
    if (saveStatus !== "unsaved" || isReadOnly) return;

    const timer = setTimeout(() => {
      setSaveStatus("saving");
      onSave(documentState, false)
        .then(() => setSaveStatus("synced"))
        .catch(() => setSaveStatus("error"));
    }, 3000); // Debounce autosave 3 seconds

    return () => clearTimeout(timer);
  }, [documentState, saveStatus, isReadOnly]);

  // Execute manual milestone save
  const triggerMilestoneSave = async () => {
    if (!milestoneLabel.trim()) return;
    setSaveStatus("saving");
    setIsMilestoneDialogOpen(false);
    try {
      await onSave(documentState, true, `${milestoneLabel} - ${milestoneDesc}`);
      setSaveStatus("synced");
      setMilestoneLabel("");
      setMilestoneDesc("");
    } catch {
      setSaveStatus("error");
    }
  };

  // Run Preflight Check
  const triggerPreflightCheck = () => {
    const issues = runPreflightCheck(documentState);
    setPreflightIssues(issues);
    setShowPreflightPanel(true);
  };

  // Active items helpers
  const activePage = documentState.pages[activePageIndex] || documentState.pages[0];
  const activeBlock = useMemo(() => {
    if (!activeBlockId) return null;
    for (const page of documentState.pages) {
      const found = page.blocks.find((b) => b.id === activeBlockId);
      if (found) return found;
    }
    return null;
  }, [documentState, activeBlockId]);

  // Block creation/deletion operations
  const handleAddBlock = (type: BlockType) => {
    if (isReadOnly) return;
    const def = BLOCK_DEFINITIONS[type];
    const newBlock: DocumentBlock = {
      id: crypto.randomUUID(),
      type,
      content: def.defaultContent || "",
      properties: JSON.parse(JSON.stringify(def.defaultProperties)),
      style: {
        marginTop: 8,
        marginBottom: 8,
        alignment: "left",
      },
    };

    const nextPages = [...documentState.pages];
    nextPages[activePageIndex] = {
      ...activePage,
      blocks: [...activePage.blocks, newBlock],
    };

    updateDocumentState({ ...documentState, pages: nextPages });
    setActiveBlockId(newBlock.id);
  };

  const handleDeleteBlock = (blockId: string) => {
    if (isReadOnly) return;
    const nextPages = [...documentState.pages];
    nextPages[activePageIndex] = {
      ...activePage,
      blocks: activePage.blocks.filter((b) => b.id !== blockId),
    };

    updateDocumentState({ ...documentState, pages: nextPages });
    if (activeBlockId === blockId) setActiveBlockId(null);
  };

  const handleDuplicatePage = () => {
    if (isReadOnly) return;
    const duplicated = duplicatePage(activePage);
    const nextPages = [...documentState.pages];
    nextPages.splice(activePageIndex + 1, 0, duplicated);

    updateDocumentState({ ...documentState, pages: nextPages });
    setActivePageIndex(activePageIndex + 1);
  };

  const handleAddBlankPage = () => {
    if (isReadOnly) return;
    const newPage = createBlankPage(documentState.orientation);
    const nextPages = [...documentState.pages];
    nextPages.push(newPage);

    updateDocumentState({ ...documentState, pages: nextPages });
    setActivePageIndex(nextPages.length - 1);
  };

  const handleDeletePage = (index: number) => {
    if (isReadOnly || documentState.pages.length <= 1) return;
    const nextPages = documentState.pages.filter((_, i) => i !== index);
    updateDocumentState({ ...documentState, pages: nextPages });
    setActivePageIndex(Math.max(0, index - 1));
  };

  const handleReorderPage = (direction: "up" | "down") => {
    if (isReadOnly) return;
    const toIndex = direction === "up" ? activePageIndex - 1 : activePageIndex + 1;
    if (toIndex < 0 || toIndex >= documentState.pages.length) return;

    const nextDoc = reorderPages(documentState, activePageIndex, toIndex);
    updateDocumentState(nextDoc);
    setActivePageIndex(toIndex);
  };

  const handleUpdateBlockProperty = (key: string, value: any) => {
    if (isReadOnly || !activeBlockId) return;
    const nextPages = documentState.pages.map((p) => ({
      ...p,
      blocks: p.blocks.map((b) => {
        if (b.id !== activeBlockId) return b;
        return {
          ...b,
          properties: {
            ...(b.properties || {}),
            [key]: value,
          },
        };
      }),
    }));

    updateDocumentState({ ...documentState, pages: nextPages });
  };

  const handleUpdateBlockContent = (content: string) => {
    if (isReadOnly || !activeBlockId) return;
    const nextPages = documentState.pages.map((p) => ({
      ...p,
      blocks: p.blocks.map((b) => {
        if (b.id !== activeBlockId) return b;
        return { ...b, content };
      }),
    }));

    updateDocumentState({ ...documentState, pages: nextPages });
  };

  const handleUpdateBlockStyle = (styleKey: string, value: any) => {
    if (isReadOnly || !activeBlockId) return;
    const nextPages = documentState.pages.map((p) => ({
      ...p,
      blocks: p.blocks.map((b) => {
        if (b.id !== activeBlockId) return b;
        return {
          ...b,
          style: {
            ...(b.style || {}),
            [styleKey]: value,
          },
        };
      }),
    }));

    updateDocumentState({ ...documentState, pages: nextPages });
  };

  const handleUpdatePageHeaderFooter = (section: "header" | "footer", key: string, value: any) => {
    if (isReadOnly) return;
    const nextPages = [...documentState.pages];
    nextPages[activePageIndex] = {
      ...activePage,
      [section]: {
        ...(activePage[section] || {}),
        [key]: value,
      },
    };

    updateDocumentState({ ...documentState, pages: nextPages });
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) {
        if (e.key === "z") {
          e.preventDefault();
          if (e.shiftKey) handleRedo();
          else handleUndo();
        } else if (e.key === "y") {
          e.preventDefault();
          handleRedo();
        } else if (e.key === "s") {
          e.preventDefault();
          if (!isReadOnly) {
            setSaveStatus("saving");
            onSave(documentState, false)
              .then(() => setSaveStatus("synced"))
              .catch(() => setSaveStatus("error"));
          }
        } else if (e.key === "p") {
          e.preventDefault();
          triggerPrintToPdf();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [documentState, historyIndex, history, isReadOnly]);

  // Brand logo asset rendering mapping helper
  const renderLogoType = (logoType: string, height = 48) => {
    const logos: Record<string, string> = {
      TUT: BRAND_ASSETS.tutLogo,
      CPS: BRAND_ASSETS.cpsLogoFull,
      CCSF: BRAND_ASSETS.ccsfLogoFull,
      CCSF_MARK: BRAND_ASSETS.ccsfMark,
    };

    if (logoType === "ALL") {
      return (
        <div className="flex items-center gap-4">
          <img
            src={BRAND_ASSETS.ccsfLogoFull}
            alt="CCSF Logo"
            style={{ height: `${height}px` }}
            className="object-contain"
          />
          <img
            src={BRAND_ASSETS.tutLogo}
            alt="TUT Logo"
            style={{ height: `${height}px` }}
            className="object-contain"
          />
          <img
            src={BRAND_ASSETS.cpsLogoFull}
            alt="CPS Logo"
            style={{ height: `${height}px` }}
            className="object-contain"
          />
        </div>
      );
    }

    const src = logos[logoType] || BRAND_ASSETS.ccsfLogoFull;
    return (
      <img
        src={src}
        alt={`${logoType} Logo`}
        style={{ height: `${height}px` }}
        className="object-contain"
      />
    );
  };

  return (
    <div className="flex h-[calc(100vh-6rem)] flex-col border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950 rounded-xl overflow-hidden">
      {/* 1. TOP DOCUMENT TOOLBAR */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleUndo}
            disabled={historyIndex === 0}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRedo}
            disabled={historyIndex === history.length - 1}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="h-4 w-4" />
          </Button>
          <div className="h-4 w-[1px] bg-slate-300 dark:bg-slate-700" />

          {/* Zoom & Viewport */}
          <Button variant="ghost" size="sm" onClick={() => setZoom(Math.max(50, zoom - 10))}>
            <ZoomOut className="h-4 w-4" />
          </Button>
          <span className="text-xs font-medium min-w-[32px] text-center">{zoom}%</span>
          <Button variant="ghost" size="sm" onClick={() => setZoom(Math.min(150, zoom + 10))}>
            <ZoomIn className="h-4 w-4" />
          </Button>
          <div className="h-4 w-[1px] bg-slate-300 dark:bg-slate-700 hidden sm:block" />

          {/* Viewport Modes */}
          <div className="hidden sm:flex items-center gap-1">
            <Button
              variant={viewportMode === "desktop" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewportMode("desktop")}
              title="Desktop View"
            >
              <Monitor className="h-4 w-4" />
            </Button>
            <Button
              variant={viewportMode === "tablet" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewportMode("tablet")}
              title="Tablet View"
            >
              <TabletIcon className="h-4 w-4" />
            </Button>
            <Button
              variant={viewportMode === "mobile" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewportMode("mobile")}
              title="Mobile View"
            >
              <Smartphone className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Save & Preflight controls */}
        <div className="flex items-center gap-2">
          {/* Save state indicator */}
          <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-xs text-slate-500">
            {saveStatus === "synced" && (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                <span className="text-emerald-600 font-medium">Synced</span>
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
                <div className="h-2 w-2 rounded-full bg-amber-500" />
                <span>Pending save</span>
              </>
            )}
            {saveStatus === "error" && (
              <>
                <AlertCircle className="h-3.5 w-3.5 text-red-500" />
                <span className="text-red-500 font-medium">Save failed</span>
              </>
            )}
          </div>

          <Button variant="outline" size="sm" onClick={triggerPreflightCheck}>
            <AlertCircle className="mr-2 h-4 w-4 text-amber-500" />
            Preflight
          </Button>

          {!isReadOnly && (
            <Button variant="outline" size="sm" onClick={() => setIsMilestoneDialogOpen(true)}>
              <Clock className="mr-2 h-4 w-4" />
              Version Snapshot
            </Button>
          )}

          <Button
            size="sm"
            className="bg-institution-navy text-white hover:bg-institution-navy/90"
            onClick={triggerPrintToPdf}
          >
            <Printer className="mr-2 h-4 w-4" />
            Print / PDF
          </Button>
        </div>
      </div>

      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* 2. LEFT SIDEBAR: PAGES & OUTLINE */}
        <div className="w-64 border-r border-slate-200 bg-slate-50 p-4 flex flex-col gap-4 dark:border-slate-800 dark:bg-slate-900 overflow-y-auto no-print">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
              Pages Hierarchy
            </h3>
            <div className="space-y-1.5">
              {documentState.pages.map((page, idx) => {
                const check = checkPageHeightLimit(page.blocks, page.orientation);
                return (
                  <div
                    key={page.id}
                    onClick={() => setActivePageIndex(idx)}
                    className={`flex items-center justify-between p-2 rounded-lg cursor-pointer text-sm font-medium transition ${
                      idx === activePageIndex
                        ? "bg-primary/10 text-primary border border-primary/20"
                        : "bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400 font-bold">{idx + 1}</span>
                      <span className="capitalize">{page.orientation} A4</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {check.state === "overflow" && (
                        <Badge variant="destructive" className="px-1 text-[9px] h-4">
                          OVERFLOW
                        </Badge>
                      )}
                      {!isReadOnly && documentState.pages.length > 1 && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5 text-slate-400 hover:text-red-500"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeletePage(idx);
                          }}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {!isReadOnly && (
              <Button
                variant="outline"
                size="sm"
                className="w-full mt-3 bg-white hover:bg-slate-50 dark:bg-slate-800"
                onClick={handleAddBlankPage}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Page
              </Button>
            )}
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
              Add Layout Block
            </h3>
            <ScrollArea className="h-[250px] pr-2">
              <div className="grid grid-cols-2 gap-1.5">
                {(Object.keys(BLOCK_DEFINITIONS) as BlockType[]).map((type) => {
                  const def = BLOCK_DEFINITIONS[type];
                  return (
                    <Button
                      key={type}
                      variant="outline"
                      size="sm"
                      className="h-auto py-2.5 px-2 flex flex-col gap-1 items-center justify-center text-center bg-white dark:bg-slate-800"
                      disabled={isReadOnly}
                      onClick={() => handleAddBlock(type)}
                    >
                      <span className="text-xs font-semibold leading-none">{def.label}</span>
                    </Button>
                  );
                })}
              </div>
            </ScrollArea>
          </div>
        </div>

        {/* 3. CENTER PRINT-ACCURATE CANVAS CONTAINER */}
        <div className="flex-1 bg-slate-100 dark:bg-slate-900 overflow-y-auto p-8 flex justify-center items-start min-w-0">
          <div
            style={{ transform: `scale(${zoom / 100})`, transformOrigin: "top center" }}
            className={`transition-all duration-150 flex flex-col gap-6 ${
              viewportMode === "tablet"
                ? "max-w-[768px]"
                : viewportMode === "mobile"
                  ? "max-w-[390px]"
                  : "w-auto"
            }`}
          >
            {/* Page Outline */}
            <div
              className={`document-page-printable shadow-xl border border-slate-200 dark:border-slate-800 relative bg-white dark:bg-slate-950 p-12 overflow-hidden flex flex-col justify-between ${
                activePage.orientation === "landscape"
                  ? "w-[1123px] h-[794px]"
                  : "w-[794px] h-[1123px]"
              }`}
            >
              {/* Header section with brand logo */}
              {activePage.header?.showLogo && (
                <div
                  className="border-b-2 pb-3 mb-4 flex items-center justify-between"
                  style={{ borderColor: activePage.header.dividerColor || "#E2E8F0" }}
                >
                  <div className="flex items-center gap-4">
                    {renderLogoType(activePage.header.logoType, 36)}
                    <div>
                      <h4 className="text-sm font-bold tracking-tight text-institution-navy uppercase leading-none">
                        {activePage.header.title || "COMMUNITY CAMPUS SAFETY FORUM"}
                      </h4>
                      <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mt-0.5">
                        {activePage.header.subtitle || "Tshwane University of Technology"}
                      </p>
                    </div>
                  </div>
                  <Badge className="bg-institution-red text-white uppercase text-[9px]">
                    CONFIDENTIAL
                  </Badge>
                </div>
              )}

              {/* Main Blocks List */}
              <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                {activePage.blocks.map((block) => {
                  const isSelected = block.id === activeBlockId;
                  return (
                    <div
                      key={block.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveBlockId(block.id);
                      }}
                      className={`relative group p-2.5 rounded-lg border-2 transition ${
                        isSelected
                          ? "border-primary bg-primary/5 shadow-sm"
                          : "border-transparent hover:border-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/30"
                      }`}
                    >
                      {/* Interactive edit handles */}
                      {!isReadOnly && isSelected && (
                        <div className="absolute -top-3.5 right-1 bg-primary text-primary-foreground px-1.5 py-0.5 rounded text-[10px] font-bold z-10 flex items-center gap-1.5">
                          <span className="uppercase">{block.type.replace("_", " ")}</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteBlock(block.id);
                            }}
                            className="hover:text-red-300"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      )}

                      {/* RENDERING INDIVIDUAL BLOCK TYPES */}
                      {block.type === "title" && (
                        <h1
                          className="text-3xl font-black tracking-tight text-slate-900 dark:text-white"
                          style={{ textAlign: block.style?.alignment || "left" }}
                        >
                          {block.content}
                        </h1>
                      )}

                      {block.type === "subtitle" && (
                        <p
                          className="text-base text-slate-500 font-medium tracking-normal"
                          style={{ textAlign: block.style?.alignment || "left" }}
                        >
                          {block.content}
                        </p>
                      )}

                      {block.type === "paragraph" && (
                        <p
                          className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap"
                          style={{ textAlign: block.style?.alignment || "left" }}
                        >
                          {block.content}
                        </p>
                      )}

                      {block.type === "rich_text" && (
                        <div
                          className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap prose prose-sm dark:prose-invert"
                          style={{ textAlign: block.style?.alignment || "left" }}
                          dangerouslySetInnerHTML={{ __html: block.content || "" }}
                        />
                      )}

                      {block.type === "heading" && (
                        <h2 className="text-xl font-bold tracking-tight text-institution-navy mt-4 border-b border-slate-100 pb-1">
                          {block.content}
                        </h2>
                      )}

                      {block.type === "divider" && (
                        <div
                          className={`w-full ${block.properties?.thickness || "h-[2px]"}`}
                          style={{
                            backgroundColor:
                              block.properties?.color === "red"
                                ? "#C8102E"
                                : block.properties?.color === "navy"
                                  ? "#003B7A"
                                  : block.properties?.color === "gold"
                                    ? "#FFB300"
                                    : "#E2E8F0",
                          }}
                        />
                      )}

                      {block.type === "logo" && (
                        <div
                          className="flex items-center my-2"
                          style={{ justifyContent: block.style?.alignment || "left" }}
                        >
                          {renderLogoType(
                            block.properties?.logoType || "CCSF",
                            block.properties?.height || 48,
                          )}
                        </div>
                      )}

                      {block.type === "bullet_list" && (
                        <ul className="list-disc pl-5 text-sm text-slate-700 dark:text-slate-300 space-y-1.5">
                          {(block.content || "").split("\n").map((line, i) => (
                            <li key={i}>{line}</li>
                          ))}
                        </ul>
                      )}

                      {block.type === "numbered_list" && (
                        <ol className="list-decimal pl-5 text-sm text-slate-700 dark:text-slate-300 space-y-1.5">
                          {(block.content || "").split("\n").map((line, i) => (
                            <li key={i}>{line}</li>
                          ))}
                        </ol>
                      )}

                      {block.type === "card" && (
                        <Card className="border-l-4 border-l-institution-navy bg-slate-50 dark:bg-slate-900">
                          <CardContent className="p-4 flex gap-3 items-start">
                            <div className="p-2 bg-white dark:bg-slate-800 rounded shadow-sm text-institution-navy">
                              <Shield className="h-5 w-5" />
                            </div>
                            <div>
                              <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                                {block.properties?.title || "Information Card"}
                              </h4>
                              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 whitespace-pre-wrap">
                                {block.content}
                              </p>
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {block.type === "card_grid" && (
                        <div
                          className="grid gap-3"
                          style={{
                            gridTemplateColumns: `repeat(${block.properties?.columns || 3}, minmax(0, 1fr))`,
                          }}
                        >
                          {(block.properties?.cards || []).map((card: any, idx: number) => (
                            <Card
                              key={idx}
                              className="bg-slate-50 dark:bg-slate-900 border border-slate-200"
                            >
                              <CardContent className="p-3">
                                <h5 className="font-bold text-xs text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                                  <Shield className="h-3.5 w-3.5 text-institution-navy" />
                                  {card.title}
                                </h5>
                                <p className="text-[11px] text-slate-500 mt-1.5 leading-snug">
                                  {card.content}
                                </p>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      )}

                      {block.type === "callout" && (
                        <div className="p-4 rounded-lg border-l-4 border-l-institution-blue bg-blue-50/50 dark:bg-blue-950/20 text-slate-700 dark:text-slate-300 text-sm">
                          {block.content}
                        </div>
                      )}

                      {block.type === "warning" && (
                        <div className="p-4 rounded-lg border-l-4 border-l-institution-red bg-red-50 dark:bg-red-950/20 text-slate-700 dark:text-slate-300 text-sm font-semibold flex gap-2.5 items-start">
                          <AlertTriangle className="h-5 w-5 text-institution-red shrink-0" />
                          <p>{block.content}</p>
                        </div>
                      )}

                      {block.type === "takeaway" && (
                        <div className="p-3.5 rounded-lg border border-institution-gold bg-amber-50/30 dark:bg-amber-950/10 text-sm text-slate-700 flex gap-2 items-start">
                          <Lightbulb className="h-4 w-4 text-institution-gold shrink-0 mt-0.5" />
                          <p className="font-medium italic">{block.content}</p>
                        </div>
                      )}

                      {block.type === "quote" && (
                        <blockquote className="border-l-4 border-institution-navy pl-4 py-1 italic text-slate-600 dark:text-slate-400 my-2">
                          <p className="text-sm font-medium">“{block.content}”</p>
                          <footer className="text-xs text-slate-400 mt-1 font-bold">
                            — {block.properties?.author}
                          </footer>
                        </blockquote>
                      )}

                      {block.type === "table" && (
                        <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-slate-50 border-b border-slate-200 dark:bg-slate-800">
                                {(block.properties?.headers || []).map(
                                  (header: string, idx: number) => (
                                    <th
                                      key={idx}
                                      className="p-2 font-bold text-slate-700 dark:text-slate-300"
                                    >
                                      {header}
                                    </th>
                                  ),
                                )}
                              </tr>
                            </thead>
                            <tbody>
                              {(block.properties?.rows || []).map((row: string[], idx: number) => (
                                <tr
                                  key={idx}
                                  className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/50"
                                >
                                  {row.map((cell: string, cidx: number) => (
                                    <td
                                      key={cidx}
                                      className="p-2 text-slate-600 dark:text-slate-400"
                                    >
                                      {cell}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {block.type === "responsibility_matrix" && (
                        <div className="border border-slate-200 rounded-lg overflow-hidden text-xs bg-white dark:bg-slate-900">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-institution-navy text-white text-[11px] uppercase tracking-wider">
                                <th className="p-2.5 font-bold">Activity Task / Boundary</th>
                                {(block.properties?.roles || []).map(
                                  (role: string, idx: number) => (
                                    <th key={idx} className="p-2.5 font-bold text-center">
                                      {role}
                                    </th>
                                  ),
                                )}
                              </tr>
                            </thead>
                            <tbody>
                              {(block.properties?.tasks || []).map((task: any, idx: number) => (
                                <tr
                                  key={idx}
                                  className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/50"
                                >
                                  <td className="p-2.5 font-semibold text-slate-800 dark:text-slate-200">
                                    {task.name}
                                  </td>
                                  {task.roles.map((val: string, cidx: number) => (
                                    <td key={cidx} className="p-2.5 text-center">
                                      <span
                                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                          val === "Responsible"
                                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40"
                                            : val === "Accountable"
                                              ? "bg-blue-100 text-blue-800 dark:bg-blue-900/40"
                                              : val === "Consulted"
                                                ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40"
                                                : "bg-slate-100 text-slate-600 dark:bg-slate-800"
                                        }`}
                                      >
                                        {val}
                                      </span>
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {block.type === "workflow" && (
                        <div className="space-y-2 py-2">
                          {(block.properties?.steps || []).map((step: any, idx: number) => (
                            <div key={idx} className="flex items-start gap-3">
                              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-institution-blue text-white text-xs font-bold mt-0.5">
                                {idx + 1}
                              </div>
                              <div className="flex-1 bg-slate-50 dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200">
                                <h6 className="font-bold text-xs text-slate-800 dark:text-slate-200">
                                  {step.label}
                                </h6>
                                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                                  {step.description}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {block.type === "process_step" && (
                        <div className="flex items-center gap-1 text-xs py-2 overflow-x-auto">
                          {(block.properties?.steps || []).map((step: string, idx: number) => {
                            const isActive = idx === (block.properties?.activeStep ?? 0);
                            return (
                              <React.Fragment key={idx}>
                                <div
                                  className={`px-3 py-1.5 rounded-md font-bold tracking-tight uppercase border ${
                                    isActive
                                      ? "bg-institution-red text-white border-institution-red"
                                      : "bg-slate-100 text-slate-600 border-slate-200"
                                  }`}
                                >
                                  {step}
                                </div>
                                {idx < (block.properties?.steps?.length || 0) - 1 && (
                                  <span className="text-slate-400 font-bold px-0.5">→</span>
                                )}
                              </React.Fragment>
                            );
                          })}
                        </div>
                      )}

                      {block.type === "timeline" && (
                        <div className="border-l-2 border-institution-navy pl-4 ml-2.5 py-1 space-y-4">
                          {(block.properties?.items || []).map((item: any, idx: number) => (
                            <div key={idx} className="relative">
                              <div className="absolute -left-[21px] top-1 h-2 w-2 rounded-full bg-institution-navy border-2 border-white ring-2 ring-institution-navy" />
                              <span className="text-[10px] font-bold text-institution-red uppercase">
                                {item.time}
                              </span>
                              <h6 className="font-bold text-xs text-slate-800 dark:text-slate-200">
                                {item.title}
                              </h6>
                              <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {block.type === "contact_hotline_grid" && (
                        <div className="grid grid-cols-2 gap-3 py-2">
                          {(block.properties?.contacts || []).map((contact: any, idx: number) => (
                            <div
                              key={idx}
                              className="flex gap-2.5 items-center p-2.5 rounded-lg border border-slate-200 bg-slate-50/50"
                            >
                              <div className="p-1.5 bg-white rounded-full text-institution-red">
                                <Phone className="h-4 w-4" />
                              </div>
                              <div>
                                <p className="text-[10px] font-bold text-slate-500 uppercase leading-none">
                                  {contact.label}
                                </p>
                                <p className="text-xs font-black text-slate-900 mt-1">
                                  {contact.phone}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {block.type === "editable_photo_placeholder" && (
                        <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 flex flex-col items-center justify-center text-center">
                          <ImageIcon className="h-8 w-8 text-slate-300 mb-2" />
                          <p className="text-xs font-semibold text-slate-600">
                            {block.properties?.label || "Select Photo Asset"}
                          </p>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            Aspect ratio: {block.properties?.aspectRatio || "16/9"}
                          </p>
                        </div>
                      )}

                      {block.type === "image" && (
                        <div className="my-2 text-center">
                          <div className="relative overflow-hidden rounded-lg bg-slate-100 max-h-56 flex items-center justify-center border">
                            {block.properties?.url ? (
                              <img
                                src={block.properties.url}
                                alt={block.properties.caption || "Document graphic"}
                                className="w-full object-cover"
                                style={{
                                  objectPosition: `${block.properties.focalX || 50}% ${block.properties.focalY || 50}%`,
                                }}
                              />
                            ) : (
                              <div className="py-12 flex flex-col items-center justify-center text-slate-400">
                                <ImageIcon className="h-10 w-10 text-slate-300 mb-1.5" />
                                <span className="text-xs font-medium">Empty photo container</span>
                              </div>
                            )}
                          </div>
                          {block.properties?.caption && (
                            <p className="text-[10px] italic text-slate-400 mt-1.5">
                              {block.properties.caption}
                            </p>
                          )}
                        </div>
                      )}

                      {block.type === "map" && (
                        <div className="my-2 border rounded-xl overflow-hidden bg-slate-50">
                          {/* Simulated high-fidelity map layout */}
                          <div className="relative h-60 w-full bg-blue-50/20 flex items-center justify-center overflow-hidden border-b pattern-grid">
                            <Map className="h-16 w-16 text-institution-blue/20 absolute" />

                            {/* Numbered roads / parking */}
                            <div className="absolute inset-x-0 top-1/4 h-8 bg-slate-200 border-y border-dashed border-slate-300 flex items-center pl-10 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                              Pretoria Ring Road / Transit Corridor
                            </div>
                            <div className="absolute left-1/3 inset-y-0 w-8 bg-slate-200 border-x border-dashed border-slate-300 flex items-center justify-center text-[9px] font-bold text-slate-400 uppercase tracking-widest style-vertical">
                              South Avenue
                            </div>

                            {/* Coordinate pin marks */}
                            {(block.properties?.labels || []).map((label: any, idx: number) => (
                              <div
                                key={idx}
                                className="absolute flex flex-col items-center gap-1 z-10"
                                style={{ left: `${label.x}%`, top: `${label.y}%` }}
                              >
                                <MapPin className="h-4.5 w-4.5 text-institution-red fill-institution-red/10 animate-bounce" />
                                <span className="bg-slate-900 text-white font-black text-[8px] px-1.5 py-0.5 rounded shadow">
                                  {label.text}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {block.type === "legend" && (
                        <div className="grid grid-cols-2 gap-2 text-xs py-2">
                          {(block.properties?.items || []).map((item: any, idx: number) => (
                            <div key={idx} className="flex gap-2 items-center">
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-900 text-white text-[10px] font-black">
                                {item.number}
                              </span>
                              <span className="text-slate-600 dark:text-slate-400 font-medium">
                                {item.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {block.type === "signature_block" && (
                        <div className="grid grid-cols-2 gap-4 py-3">
                          {(block.properties?.signees || []).map((signee: any, idx: number) => (
                            <div key={idx} className="border-t border-slate-400 pt-2 text-xs">
                              <p className="font-bold text-slate-800 dark:text-slate-200">
                                {signee.name}
                              </p>
                              <p className="text-slate-500">{signee.role}</p>
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                Date: {signee.date}
                              </p>
                              <div className="h-10 border border-dashed rounded mt-1.5 bg-slate-50/50 flex items-center justify-center text-[10px] font-semibold text-slate-400">
                                {signee.signed
                                  ? "Signed digitally via CCSF"
                                  : "Pending Hand Written Signature"}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {block.type === "spacer" && (
                        <div style={{ height: `${block.properties?.height || 24}px` }} />
                      )}

                      {block.type === "page_break" && (
                        <div className="border-t border-dashed border-red-300 py-1.5 text-center text-[10px] font-bold text-red-500 uppercase no-print">
                          PAGE BREAK (Forces next blocks to new page)
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Footer and page badge */}
              {activePage.footer?.showPageNumber && (
                <div className="border-t pt-3 mt-4 flex items-center justify-between text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  <span>{activePage.footer.footerText || "Community Campus Safety Forum"}</span>
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-700 dark:text-slate-300 font-black">
                    PAGE {activePageIndex + 1}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 4. RIGHT SIDEBAR: PROPERTIES INSPECTOR */}
        <div className="w-80 border-l border-slate-200 bg-slate-50 p-4 flex flex-col gap-4 dark:border-slate-800 dark:bg-slate-900 overflow-y-auto no-print">
          <Tabs defaultValue="block">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="block">Block Details</TabsTrigger>
              <TabsTrigger value="page">Page Setup</TabsTrigger>
            </TabsList>

            <TabsContent value="block" className="space-y-4 pt-2">
              {activeBlock ? (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      Block Type
                    </h4>
                    <Badge className="bg-institution-navy text-white capitalize">
                      {activeBlock.type.replace("_", " ")}
                    </Badge>
                  </div>

                  {/* Render content input field for text block types */}
                  {[
                    "title",
                    "subtitle",
                    "paragraph",
                    "heading",
                    "quote",
                    "callout",
                    "warning",
                    "takeaway",
                  ].includes(activeBlock.type) && (
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                        Text Content
                      </h4>
                      {["paragraph", "quote", "callout", "warning"].includes(activeBlock.type) ? (
                        <Textarea
                          value={activeBlock.content || ""}
                          onChange={(e) => handleUpdateBlockContent(e.target.value)}
                          disabled={isReadOnly}
                          rows={6}
                          className="bg-white dark:bg-slate-800 text-sm"
                        />
                      ) : (
                        <Input
                          value={activeBlock.content || ""}
                          onChange={(e) => handleUpdateBlockContent(e.target.value)}
                          disabled={isReadOnly}
                          className="bg-white dark:bg-slate-800 text-sm"
                        />
                      )}
                    </div>
                  )}

                  {activeBlock.type === "rich_text" && (
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                        Rich Text Content (HTML)
                      </h4>
                      <Textarea
                        value={activeBlock.content || ""}
                        onChange={(e) => handleUpdateBlockContent(e.target.value)}
                        disabled={isReadOnly}
                        rows={8}
                        className="bg-white dark:bg-slate-800 text-xs font-mono"
                      />
                    </div>
                  )}

                  {/* Bullet / Numbered lists lines */}
                  {["bullet_list", "numbered_list"].includes(activeBlock.type) && (
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                        List Lines (One per line)
                      </h4>
                      <Textarea
                        value={activeBlock.content || ""}
                        onChange={(e) => handleUpdateBlockContent(e.target.value)}
                        disabled={isReadOnly}
                        rows={6}
                        className="bg-white dark:bg-slate-800 text-sm"
                      />
                    </div>
                  )}

                  {/* Image Focal Position adjustment */}
                  {activeBlock.type === "image" && (
                    <div className="space-y-3">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                          Image URL Asset
                        </h4>
                        <Input
                          value={activeBlock.properties?.url || ""}
                          onChange={(e) => handleUpdateBlockProperty("url", e.target.value)}
                          disabled={isReadOnly}
                          placeholder="https://example.com/photo.jpg"
                          className="bg-white dark:bg-slate-800"
                        />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                          Focal X-Coordinate ({activeBlock.properties?.focalX || 50}%)
                        </h4>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={activeBlock.properties?.focalX || 50}
                          onChange={(e) =>
                            handleUpdateBlockProperty("focalX", parseInt(e.target.value))
                          }
                          disabled={isReadOnly}
                          className="w-full"
                        />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                          Focal Y-Coordinate ({activeBlock.properties?.focalY || 50}%)
                        </h4>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={activeBlock.properties?.focalY || 50}
                          onChange={(e) =>
                            handleUpdateBlockProperty("focalY", parseInt(e.target.value))
                          }
                          disabled={isReadOnly}
                          className="w-full"
                        />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                          Caption
                        </h4>
                        <Input
                          value={activeBlock.properties?.caption || ""}
                          onChange={(e) => handleUpdateBlockProperty("caption", e.target.value)}
                          disabled={isReadOnly}
                          placeholder="Optional image caption"
                          className="bg-white dark:bg-slate-800"
                        />
                      </div>
                    </div>
                  )}

                  {/* Map Pin annotations */}
                  {activeBlock.type === "map" && (
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Campus Pin Annotations
                      </h4>
                      <div className="space-y-2">
                        {(activeBlock.properties?.labels || []).map((label: any, idx: number) => (
                          <div key={idx} className="flex gap-2 items-center">
                            <Input
                              value={label.text}
                              size={15}
                              onChange={(e) => {
                                const nextLabels = [...(activeBlock.properties?.labels || [])];
                                nextLabels[idx] = { ...label, text: e.target.value };
                                handleUpdateBlockProperty("labels", nextLabels);
                              }}
                              disabled={isReadOnly}
                              className="bg-white text-xs h-8"
                            />
                            <span className="text-[10px] font-bold text-slate-400">
                              ({label.x}%, {label.y}%)
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Block style alignment */}
                  {["title", "subtitle", "paragraph", "logo"].includes(activeBlock.type) && (
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                        Horizontal Alignment
                      </h4>
                      <Select
                        value={activeBlock.style?.alignment || "left"}
                        onValueChange={(val) => handleUpdateBlockStyle("alignment", val)}
                        disabled={isReadOnly}
                      >
                        <SelectTrigger className="bg-white dark:bg-slate-800">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="left">Left</SelectItem>
                          <SelectItem value="center">Center</SelectItem>
                          <SelectItem value="right">Right</SelectItem>
                          <SelectItem value="justify">Justify</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Spacer Height */}
                  {activeBlock.type === "spacer" && (
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                        Spacer Height (pixels)
                      </h4>
                      <Input
                        type="number"
                        value={activeBlock.properties?.height || 24}
                        onChange={(e) =>
                          handleUpdateBlockProperty("height", parseInt(e.target.value) || 12)
                        }
                        disabled={isReadOnly}
                        className="bg-white dark:bg-slate-800"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400 text-sm">
                  <Layout className="h-8 w-8 mx-auto text-slate-300 mb-1.5" />
                  Select any layout block inside A4 canvas to edit parameters.
                </div>
              )}
            </TabsContent>

            <TabsContent value="page" className="space-y-4 pt-2">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Page Orientation
                </h4>
                <Select
                  value={activePage.orientation}
                  disabled={isReadOnly}
                  onValueChange={(val: any) => {
                    const nextPages = [...documentState.pages];
                    nextPages[activePageIndex] = { ...activePage, orientation: val };
                    updateDocumentState({ ...documentState, pages: nextPages });
                  }}
                >
                  <SelectTrigger className="bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="portrait">Portrait</SelectItem>
                    <SelectItem value="landscape">Landscape</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Header Config
                </h4>
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <input
                      type="checkbox"
                      checked={activePage.header?.showLogo ?? true}
                      disabled={isReadOnly}
                      onChange={(e) =>
                        handleUpdatePageHeaderFooter("header", "showLogo", e.target.checked)
                      }
                    />
                    Render Header Logos
                  </label>

                  <Select
                    value={activePage.header?.logoType || "CCSF"}
                    disabled={isReadOnly || !(activePage.header?.showLogo ?? true)}
                    onValueChange={(val) => handleUpdatePageHeaderFooter("header", "logoType", val)}
                  >
                    <SelectTrigger className="bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CCSF">CCSF Only</SelectItem>
                      <SelectItem value="TUT">TUT Only</SelectItem>
                      <SelectItem value="CPS">CPS Only</SelectItem>
                      <SelectItem value="ALL">All Logos</SelectItem>
                    </SelectContent>
                  </Select>

                  <Input
                    placeholder="Custom Header Title"
                    value={activePage.header?.title || ""}
                    disabled={isReadOnly}
                    onChange={(e) =>
                      handleUpdatePageHeaderFooter("header", "title", e.target.value)
                    }
                    className="bg-white"
                  />
                </div>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Footer Config
                </h4>
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <input
                      type="checkbox"
                      checked={activePage.footer?.showPageNumber ?? true}
                      disabled={isReadOnly}
                      onChange={(e) =>
                        handleUpdatePageHeaderFooter("footer", "showPageNumber", e.target.checked)
                      }
                    />
                    Render Page Numbers
                  </label>

                  <Input
                    placeholder="Custom Footer Text"
                    value={activePage.footer?.footerText || ""}
                    disabled={isReadOnly}
                    onChange={(e) =>
                      handleUpdatePageHeaderFooter("footer", "footerText", e.target.value)
                    }
                    className="bg-white"
                  />
                </div>
              </div>

              {!isReadOnly && (
                <div className="border-t border-slate-200 dark:border-slate-800 pt-4 flex flex-col gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Page Actions
                  </h4>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDuplicatePage}
                    className="justify-start bg-white"
                  >
                    <Copy className="mr-2 h-4 w-4" />
                    Duplicate Page
                  </Button>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleReorderPage("up")}
                      disabled={activePageIndex === 0}
                    >
                      <ChevronUp className="mr-1 h-3.5 w-3.5" /> Move Up
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleReorderPage("down")}
                      disabled={activePageIndex === documentState.pages.length - 1}
                    >
                      <ChevronDown className="mr-1 h-3.5 w-3.5" /> Move Down
                    </Button>
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>

          {/* Historical Versions Sidebar listing if present */}
          {versions.length > 0 && (
            <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Milestone Versions
              </h3>
              <div className="space-y-1.5">
                {versions.map((ver) => (
                  <div
                    key={ver.id}
                    className="bg-white p-2 border rounded-lg text-xs hover:border-primary flex items-center justify-between"
                  >
                    <div>
                      <p className="font-bold text-slate-800">Ver {ver.version_number}</p>
                      <p className="text-[10px] text-slate-400">{ver.label || "Manual snapshot"}</p>
                    </div>
                    {onRestoreSpecificVersion && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 text-[10px] font-bold text-primary"
                        onClick={() => onRestoreSpecificVersion(ver)}
                      >
                        Restore
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 5. PREFLIGHT DIAGNOSTIC DIALOG PANEL */}
      <Dialog open={showPreflightPanel} onOpenChange={setShowPreflightPanel}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              Document Preflight Check
            </DialogTitle>
            <DialogDescription>
              We run client-side validations to ensure your document conforms to CCSF guidelines
              before print/export.
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="h-[250px] pr-2">
            {preflightIssues.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center text-slate-500 gap-2">
                <Check className="h-10 w-10 text-emerald-500 bg-emerald-50 rounded-full p-2" />
                <p className="text-sm font-bold text-slate-800">Preflight Checks Passed!</p>
                <p className="text-xs">
                  This document conforms fully to A4 borders and institutional brand constraints.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {preflightIssues.map((issue, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-lg border text-xs flex gap-2.5 items-start ${
                      issue.type === "error"
                        ? "bg-red-50/50 border-red-100 text-red-800"
                        : "bg-amber-50/50 border-amber-100 text-amber-800"
                    }`}
                  >
                    <AlertCircle className="h-4.5 w-4.5 shrink-0" />
                    <div>
                      <p className="font-semibold uppercase tracking-wider text-[10px]">
                        Page {issue.pageIndex + 1} · {issue.type}
                      </p>
                      <p className="mt-1 leading-relaxed">{issue.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          <DialogFooter>
            <Button onClick={() => setShowPreflightPanel(false)}>Close Check</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 6. MILESTONE CREATION DIALOG */}
      <Dialog open={isMilestoneDialogOpen} onOpenChange={setIsMilestoneDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-institution-navy" />
              Save Milestone Version Snapshot
            </DialogTitle>
            <DialogDescription>
              This captures the current document JSON schema in the audit history. You can restore
              this state at any time.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-2">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Version Label
              </label>
              <Input
                placeholder="e.g. Approved layout draft, Weekly report final"
                value={milestoneLabel}
                onChange={(e) => setMilestoneLabel(e.target.value)}
                className="mt-1 bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Change Description (Optional)
              </label>
              <Textarea
                placeholder="List major updates or layout approvals..."
                value={milestoneDesc}
                onChange={(e) => setMilestoneDesc(e.target.value)}
                className="mt-1 bg-white"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsMilestoneDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={triggerMilestoneSave} disabled={!milestoneLabel.trim()}>
              Save Version Snapshot
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
