/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  Download,
  PenTool,
  Share2,
  Loader2,
  X,
  Save,
  Check,
  ClipboardList,
  Shield,
  History,
  ExternalLink,
} from "lucide-react";
import { Rnd } from "react-rnd";
import { Button } from "@/components/ui/button";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { PdfWorkspace } from "@/components/document/pdf-workspace";
import { SignatureToolbox, type ToolboxSignature } from "@/components/document/signature-toolbox";
import { useServerFn } from "@tanstack/react-start";
import { applySignatureToDocument } from "@/lib/signatures.functions";
import { getSignedUrl, downloadFromStorage } from "@/lib/download";
import { toastError } from "@/lib/errors";
import { NativeDocumentEditor } from "@/features/documents/design-engine/editor";
import { StructuredDocument } from "@/features/documents/design-engine/schema";
import { useWorkspaceMembership } from "@/hooks/use-workspace-membership";
import { CCSFWorkbookEditor } from "@/features/spreadsheets/components/workbook-editor";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/dashboard/documents/$documentId")({
  component: DocumentDetail,
});

type Placement = {
  id: string;
  signatureId: string;
  imageUrl: string;
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
};

function DocumentDetail() {
  const { documentId } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [toolboxOpen, setToolboxOpen] = useState(false);
  const [activeSig, setActiveSig] = useState<ToolboxSignature | null>(null);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const applyFn = useServerFn(applySignatureToDocument);

  // States for spreadsheets save/conflict and recovery
  const [saveStatus, setSaveStatus] = useState<"synced" | "saving" | "unsaved" | "error">("synced");
  const [conflictData, setConflictData] = useState<any>(null);
  const [isConflictDialogOpen, setIsConflictDialogOpen] = useState(false);

  // State for starting workflow
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
  const [isSubmitWorkflowOpen, setIsSubmitWorkflowOpen] = useState(false);

  // Fetch active workspace membership role
  const membership = useWorkspaceMembership();
  const role = membership.data?.role ?? "member";
  const user_id = membership.data?.userId;
  const isAdmin = role === "admin" || role === "owner";

  const {
    data: document,
    isLoading,
    error: docError,
    refetch,
  } = useQuery({
    queryKey: ["document", documentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("documents")
        .select("*")
        .eq("id", documentId)
        .single();
      if (error) throw error;
      return data;
    },
    retry: 1,
  });

  const { data: signedUrl } = useQuery({
    queryKey: ["document-url", documentId, document?.storage_path],
    queryFn: () => getSignedUrl("documents", document!.storage_path!, 60 * 60),
    enabled: !!document?.storage_path,
    refetchInterval: 45 * 60 * 1000,
  });

  // Fetch native version snapshots
  const { data: versions } = useQuery({
    queryKey: ["document-versions", documentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("document_versions")
        .select("*")
        .eq("document_id", documentId)
        .order("version_number", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!documentId,
  });

  // Fetch active workflow run for document
  const { data: activeWorkflow } = useQuery({
    queryKey: ["active-workflow", documentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workflow_runs")
        .select("*")
        .eq("document_id", documentId)
        .in("status", ["in_progress", "changes_requested"])
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!documentId,
  });

  // Fetch all active workflow templates
  const { data: activeTemplates } = useQuery({
    queryKey: ["active-templates", documentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workflow_templates")
        .select("*")
        .eq("is_active", true);
      if (error) throw error;
      return data || [];
    },
    enabled: !!documentId,
  });

  const isPdf = useMemo(() => {
    const t = (document?.file_type ?? "").toLowerCase();
    return t.includes("pdf") || (document?.title?.toLowerCase().endsWith(".pdf") ?? false);
  }, [document]);

  const isSpreadsheet = useMemo(() => {
    return document?.document_kind === "spreadsheet";
  }, [document]);

  const isNative = useMemo(() => {
    return (
      (document?.file_type === "application/json" || (!isPdf && !!document?.content)) &&
      !isSpreadsheet
    );
  }, [document, isPdf, isSpreadsheet]);

  // Local recovery on startup
  useEffect(() => {
    if (documentId && isSpreadsheet && document?.content) {
      const recovery = localStorage.getItem(`ccsf-sheet-recovery-${documentId}`);
      if (recovery) {
        try {
          const parsed = JSON.parse(recovery);
          if (JSON.stringify(parsed) !== JSON.stringify(document.content)) {
            toast.info("Loaded automatically recovered local backup!", {
              action: {
                label: "Reset",
                onClick: () => {
                  localStorage.removeItem(`ccsf-sheet-recovery-${documentId}`);
                  window.location.reload();
                },
              },
            });
          }
        } catch {
          // ignore
        }
      }
    }
  }, [documentId, isSpreadsheet, document]);

  const handleDownload = async () => {
    if (!document?.storage_path) return;
    try {
      await downloadFromStorage("documents", document.storage_path, document.title);
    } catch (e) {
      toastError(e, "Download failed");
    }
  };

  const handlePageClick = (pageNumber: number, xPct: number, yPct: number) => {
    if (!activeSig) return;
    const widthPct = 0.2;
    const heightPct = 0.08;
    setPlacements((p) => [
      ...p,
      {
        id: crypto.randomUUID(),
        signatureId: activeSig.id,
        imageUrl: activeSig.signature_image_url,
        page: pageNumber,
        x: Math.max(0, Math.min(1 - widthPct, xPct - widthPct / 2)),
        y: Math.max(0, Math.min(1 - heightPct, yPct - heightPct / 2)),
        width: widthPct,
        height: heightPct,
      },
    ]);
    setActiveSig(null);
  };

  const confirmMutation = useMutation({
    mutationFn: async () => {
      for (const p of placements) {
        await applyFn({
          data: {
            documentId,
            signatureId: p.signatureId,
            page: p.page,
            x: p.x,
            y: p.y,
            width: p.width,
            height: p.height,
          },
        });
      }
    },
    onSuccess: () => {
      toast.success("Signatures flattened successfully!");
      setPlacements([]);
      setToolboxOpen(false);
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["document", documentId] });
        queryClient.invalidateQueries({ queryKey: ["document-url", documentId] });
      }, 4000);
    },
    onError: (e) => toastError(e, "Failed to apply signature"),
  });

  // Client-side save handler for native JSON document changes
  const handleSaveNativeDocument = async (
    doc: StructuredDocument,
    isMilestone = false,
    label?: string,
  ) => {
    const wordCount = doc.pages.reduce(
      (acc, p) =>
        acc +
        p.blocks.reduce(
          (bacc, b) => bacc + (b.content?.split(/\s+/).filter(Boolean).length || 0),
          0,
        ),
      0,
    );

    const { error } = await supabase
      .from("documents")
      .update({
        content: doc as any,
        title: doc.title,
        word_count: wordCount,
        updated_at: new Date().toISOString(),
      })
      .eq("id", documentId);

    if (error) throw error;

    // Create a snapshot inside version history if requested
    if (isMilestone) {
      const user = (await supabase.auth.getUser()).data.user;

      const { data: latestVers } = await supabase
        .from("document_versions")
        .select("version_number")
        .eq("document_id", documentId)
        .order("version_number", { ascending: false })
        .limit(1);

      const nextVerNumber = (latestVers?.[0]?.version_number ?? 0) + 1;

      const { error: verError } = await supabase.from("document_versions").insert({
        document_id: documentId,
        version_number: nextVerNumber,
        file_url: "",
        content: doc as any,
        word_count: wordCount,
        label: label || "Milestone Snapshot",
        created_by: user?.id || null,
      });

      if (verError) throw verError;
      toast.success(`Milestone Version ${nextVerNumber} created!`);
      queryClient.invalidateQueries({ queryKey: ["document-versions", documentId] });
    }
  };

  const handleRestoreSpecificVersion = async (version: any) => {
    if (!version.content) {
      toast.error("This version does not contain a native document snapshot.");
      return;
    }

    await handleSaveNativeDocument(
      document?.content as any,
      true,
      `Protective snapshot before restoring Ver ${version.version_number}`,
    );

    const restoredContent = version.content as StructuredDocument;
    await handleSaveNativeDocument(restoredContent, false);

    toast.success(`Restored state to Version ${version.version_number}`);
    queryClient.invalidateQueries({ queryKey: ["document", documentId] });
  };

  // Phase 3 save structured spreadsheet workbook via official save RPC
  const handleSaveSpreadsheet = async (
    wb: any,
    isMilestone = false,
    versionTitle?: string,
    changeSummary?: string,
  ) => {
    const sheetCount = wb.sheets.length;
    let cellCount = 0;
    let formulaCount = 0;

    wb.sheets.forEach((sheet: any) => {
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

    const expectedVersion = document.editor_version || 1;

    const { data: nextVersion, error } = await supabase.rpc("save_structured_document", {
      p_document_id: documentId,
      p_expected_editor_version: expectedVersion,
      p_content: wb as any,
      p_word_count: 0,
      p_sheet_count: sheetCount,
      p_cell_count: cellCount,
      p_formula_count: formulaCount,
      p_create_version: isMilestone,
      p_version_title: versionTitle || "Milestone Snapshot",
      p_change_summary: changeSummary || "",
    });

    if (error) {
      if (error.code === "40001") {
        setConflictData({
          pendingWb: wb,
          isMilestone,
          versionTitle,
          changeSummary,
        });
        setIsConflictDialogOpen(true);
        throw error;
      }
      throw error;
    }

    queryClient.invalidateQueries({ queryKey: ["document", documentId] });
    queryClient.invalidateQueries({ queryKey: ["document-versions", documentId] });

    // Store in local recovery backup
    localStorage.setItem(`ccsf-sheet-recovery-${documentId}`, JSON.stringify(wb));
  };

  // Phase 3 restore structured version snapshot via official restore RPC
  const handleRestoreSpreadsheetVersion = async (version: any) => {
    const expectedVersion = document.editor_version || 1;

    const { error } = await supabase.rpc("restore_structured_document_version", {
      p_document_id: documentId,
      p_version_id: version.id,
      p_expected_editor_version: expectedVersion,
    });

    if (error) {
      if (error.code === "40001") {
        setConflictData({
          isRestore: true,
          pendingVersion: version,
        });
        setIsConflictDialogOpen(true);
        throw error;
      }
      throw error;
    }

    toast.success(`Restored state to Version ${version.version_number}`);
    queryClient.invalidateQueries({ queryKey: ["document", documentId] });
    queryClient.invalidateQueries({ queryKey: ["document-versions", documentId] });
  };

  const handleReloadLatest = () => {
    setIsConflictDialogOpen(false);
    setConflictData(null);
    refetch();
    toast.info("Reloaded latest version from database.");
  };

  const handleSaveAsDuplicate = async () => {
    if (!conflictData || !document) return;
    setIsConflictDialogOpen(false);

    try {
      const user = (await supabase.auth.getUser()).data.user;
      const title = `${document.title} (Conflict Duplicate)`;

      const { data, error } = await supabase
        .from("documents")
        .insert({
          title,
          file_type: document.file_type,
          file_size: document.file_size,
          storage_path: null,
          workspace_id: document.workspace_id,
          created_by: user?.id,
          document_status: "draft",
          content: conflictData.pendingWb as any,
          document_kind: "spreadsheet",
          sheet_count: conflictData.pendingWb.sheets.length,
        })
        .select()
        .single();

      if (error) throw error;
      toast.success("Saved current changes as a duplicate copy!");
      navigate({ to: `/dashboard/documents/${data.id}` });
    } catch {
      toast.error("Failed to duplicate workbook.");
    }
  };

  // Phase 4 start workflow handler
  const startWorkflowMutation = useMutation({
    mutationFn: async () => {
      if (!selectedTemplateId) return;
      const { data, error } = await supabase.rpc("start_document_workflow", {
        p_document_id: documentId,
        p_template_id: selectedTemplateId,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["active-workflow", documentId] });
      toast.success("Submitted for workspace review run!");
      setIsSubmitWorkflowOpen(false);
      if (data?.id) {
        navigate({ to: `/dashboard/workflows/${data.id}` });
      }
    },
    onError: (err: any) => {
      toast.error(`Failed to start workflow: ${err.message}`);
    },
  });

  useEffect(() => {
    setPlacements([]);
  }, [documentId]);

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-12rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (docError || !document) {
    return (
      <div className="flex h-[calc(100vh-12rem)] flex-col items-center justify-center text-center">
        <h2 className="text-2xl font-bold">Document unavailable</h2>
        <p className="mt-2 text-slate-500">
          {docError ? (docError as Error).message : "Not found"}
        </p>
        <div className="mt-6 flex gap-2">
          <Button onClick={() => refetch()}>Retry</Button>
          <Button variant="outline" onClick={() => navigate({ to: "/dashboard/documents" })}>
            Back
          </Button>
        </div>
      </div>
    );
  }

  // Route to premium CCSF Sheets Editor if document_kind is spreadsheet
  if (isSpreadsheet && document.content) {
    return (
      <>
        <CCSFWorkbookEditor
          initialWorkbook={document.content as any}
          onSave={handleSaveSpreadsheet}
          saveStatus={saveStatus}
          setSaveStatus={setSaveStatus}
          versions={versions || []}
          onRestoreSpecificVersion={handleRestoreSpreadsheetVersion}
          role={role}
        />

        {/* Optimistic Concurrency Conflict Dialog */}
        <Dialog open={isConflictDialogOpen} onOpenChange={setIsConflictDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Document Save Conflict Detected</DialogTitle>
              <DialogDescription>
                The document was modified by another user in this workspace. Please select how to
                resolve this conflict to prevent overwriting.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="flex flex-col sm:flex-row gap-2">
              <Button variant="outline" onClick={() => setIsConflictDialogOpen(false)}>
                Cancel
              </Button>
              <Button variant="secondary" onClick={handleSaveAsDuplicate}>
                Save as Duplicate
              </Button>
              <Button onClick={handleReloadLatest}>Reload Latest</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  // Route to the premium Native Document Editor if file is JSON or native content exists
  if (isNative && document.content) {
    return (
      <NativeDocumentEditor
        initialDocument={document.content as any}
        onSave={handleSaveNativeDocument}
        versions={versions || []}
        onRestoreSpecificVersion={handleRestoreSpecificVersion}
        role={role}
      />
    );
  }

  return (
    <div className="flex h-[calc(100vh-6rem)] flex-col">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-3 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" asChild>
            <Link to="/dashboard/documents">
              <ChevronLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="max-w-[260px] truncate text-lg font-semibold sm:max-w-md">
              {document.title}
            </h1>
            <p className="text-xs text-slate-500">
              {(document.file_type ?? "").split("/")[1]?.toUpperCase() || "FILE"} •{" "}
              {((document.file_size ?? 0) / 1024 / 1024).toFixed(2)} MB •{" "}
              <span className="font-medium uppercase text-primary">{document.document_status}</span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {activeSig && (
            <span className="flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs text-primary">
              <Check className="h-3 w-3" /> Click any page to place “{activeSig.name}”
            </span>
          )}

          {/* PHASE 4: ACTIVE WORKFLOW INDICATORS */}
          {activeWorkflow ? (
            <Button
              variant="outline"
              size="sm"
              asChild
              className="border-amber-400 bg-amber-50/50 text-amber-700"
            >
              <Link to={`/dashboard/workflows/${activeWorkflow.id}`}>
                <ClipboardList className="mr-2 h-4 w-4" />
                Active Workflow Run
              </Link>
            </Button>
          ) : (
            (document.created_by === user_id || isAdmin) && (
              <Button
                size="sm"
                onClick={() => setIsSubmitWorkflowOpen(true)}
                className="bg-institution-navy hover:bg-slate-800"
              >
                <Shield className="mr-1.5 h-4 w-4" /> Submit for Review
              </Button>
            )
          )}

          {placements.length > 0 && (
            <Button
              size="sm"
              onClick={() => confirmMutation.mutate()}
              disabled={confirmMutation.isPending}
            >
              {confirmMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Confirm ({placements.length})
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={handleDownload}>
            <Download className="mr-2 h-4 w-4" />
            Download
          </Button>
          <Button variant="outline" size="sm" className="hidden sm:flex">
            <Share2 className="mr-2 h-4 w-4" />
            Share
          </Button>
          <Button
            size="sm"
            onClick={() => setToolboxOpen((o) => !o)}
            variant={toolboxOpen ? "secondary" : "default"}
          >
            <PenTool className="mr-2 h-4 w-4" />
            {toolboxOpen ? "Close toolbox" : "Sign document"}
          </Button>
        </div>
      </div>

      {/* Body */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="min-h-0 flex-1">
          {signedUrl && isPdf ? (
            <PdfWorkspace
              url={signedUrl}
              onDownload={handleDownload}
              pageCursor={activeSig ? "crosshair" : undefined}
              onPageClick={handlePageClick}
              renderPageOverlay={(pageNumber, rect) => (
                <>
                  {placements
                    .filter((p) => p.page === pageNumber)
                    .map((p) => (
                      <Rnd
                        key={p.id}
                        bounds="parent"
                        size={{
                          width: p.width * rect.width,
                          height: p.height * rect.height,
                        }}
                        position={{
                          x: p.x * rect.width,
                          y: p.y * rect.height,
                        }}
                        onDragStop={(_, d) => {
                          setPlacements((arr) =>
                            arr.map((pp) =>
                              pp.id === p.id
                                ? { ...pp, x: d.x / rect.width, y: d.y / rect.height }
                                : pp,
                            ),
                          );
                        }}
                        onResizeStop={(_, __, ref, ___, pos) => {
                          setPlacements((arr) =>
                            arr.map((pp) =>
                              pp.id === p.id
                                ? {
                                    ...pp,
                                    x: pos.x / rect.width,
                                    y: pos.y / rect.height,
                                    width: ref.offsetWidth / rect.width,
                                    height: ref.offsetHeight / rect.height,
                                  }
                                : pp,
                            ),
                          );
                        }}
                        className="group !border-2 !border-dashed !border-primary bg-primary/5"
                        onClick={(e: React.MouseEvent) => e.stopPropagation()}
                      >
                        <img
                          src={p.imageUrl}
                          alt="signature"
                          className="pointer-events-none h-full w-full object-contain"
                          draggable={false}
                        />
                        <button
                          className="absolute -right-2 -top-2 rounded-full bg-destructive p-0.5 text-white opacity-0 shadow group-hover:opacity-100"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPlacements((arr) => arr.filter((x) => x.id !== p.id));
                          }}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Rnd>
                    ))}
                </>
              )}
            />
          ) : signedUrl ? (
            <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 rounded-xl border bg-white p-12 text-center dark:bg-slate-900">
              <p className="text-sm text-slate-500">Inline preview is only available for PDFs.</p>
              <Button onClick={handleDownload}>
                <Download className="mr-2 h-4 w-4" />
                Download to view
              </Button>
            </div>
          ) : (
            <div className="flex h-full items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
            </div>
          )}
        </div>

        {toolboxOpen && (
          <SignatureToolbox
            selectedId={activeSig?.id ?? null}
            onSelect={setActiveSig}
            onClose={() => {
              setToolboxOpen(false);
              setActiveSig(null);
            }}
          />
        )}
      </div>

      {/* PHASE 4: SELECT WORKFLOW RUN DIALOG */}
      <Dialog open={isSubmitWorkflowOpen} onOpenChange={setIsSubmitWorkflowOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Select Workspace Workflow Protocol</DialogTitle>
            <DialogDescription>Submit this document to a multi-stage review run.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase">
                Available Templates
              </label>
              <Select value={selectedTemplateId} onValueChange={setSelectedTemplateId}>
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder="Select protocol template..." />
                </SelectTrigger>
                <SelectContent>
                  {activeTemplates?.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsSubmitWorkflowOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => startWorkflowMutation.mutate()}
              disabled={!selectedTemplateId || startWorkflowMutation.isPending}
            >
              Start Workflow
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
