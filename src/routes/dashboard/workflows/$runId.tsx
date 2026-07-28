/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useMemo } from "react";
import {
  FileText,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Send,
  MessageSquare,
  History,
  RotateCcw,
  Ban,
  ArrowRight,
  Shield,
  FileSpreadsheet,
  Check,
  X,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { format } from "date-fns";
import { useWorkspaceMembership } from "@/hooks/use-workspace-membership";
import { CCSFWorkbookEditor } from "@/features/spreadsheets/components/workbook-editor";
import { NativeDocumentEditor } from "@/features/documents/design-engine/editor";
import { PdfWorkspace } from "@/components/document/pdf-workspace";
import { getSignedUrl } from "@/lib/download";

export const Route = createFileRoute("/dashboard/workflows/$runId")({
  component: WorkflowDetailView,
});

function WorkflowDetailView() {
  const { runId } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: membership } = useWorkspaceMembership();

  const role = membership?.role ?? "member";
  const user_id = membership?.userId;
  const isAdmin = role === "admin" || role === "owner";

  // Interaction State Management
  const [commentInput, setCommentInput] = useState("");
  const [decisionComment, setDecisionComment] = useState("");
  const [selectedDecision, setSelectedDecision] = useState<string | null>(null);

  // Reassignment Dialog
  const [selectedAssignId, setSelectedAssignId] = useState<string | null>(null);
  const [newAssigneeUserId, setNewAssigneeUserId] = useState("");
  const [reassignReason, setReassignReason] = useState("");
  const [isReassignOpen, setIsReassignOpen] = useState(false);

  // Cancellation Reason
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelOpen, setIsCancelOpen] = useState(false);

  // 1. Fetch Workflow Run
  const {
    data: run,
    isLoading: isRunLoading,
    refetch: refetchRun,
  } = useQuery({
    queryKey: ["workflow-run", runId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workflow_runs")
        .select("*, doc:documents(*)")
        .eq("id", runId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!runId,
  });

  // 2. Fetch Submitted Snapshot Version Details
  const { data: snapshot, isLoading: isSnapLoading } = useQuery({
    queryKey: ["workflow-snapshot", run?.document_version_id],
    queryFn: async () => {
      if (!run?.document_version_id) return null;
      const { data, error } = await supabase
        .from("document_versions")
        .select("*")
        .eq("id", run.document_version_id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!run?.document_version_id,
  });

  // 3. Fetch Workflow Steps
  const { data: steps, refetch: refetchSteps } = useQuery({
    queryKey: ["workflow-steps", runId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workflow_steps")
        .select("*, assignees:workflow_step_assignees(*)")
        .eq("run_id", runId)
        .order("step_order");
      if (error) throw error;
      return data || [];
    },
    enabled: !!runId,
  });

  // 4. Fetch Decisions history
  const { data: decisions } = useQuery({
    queryKey: ["workflow-decisions-history", runId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workflow_decisions")
        .select("*, actor:profiles(*)")
        .eq("run_id", runId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!runId,
  });

  // 5. Fetch Comments
  const { data: comments, refetch: refetchComments } = useQuery({
    queryKey: ["workflow-comments", runId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workflow_comments")
        .select("*, author:profiles(*)")
        .eq("run_id", runId)
        .order("created_at");
      if (error) throw error;
      return data || [];
    },
    enabled: !!runId,
  });

  // 6. Fetch Workspace Members
  const { data: workspaceMembers } = useQuery({
    queryKey: ["workspace-members-run", run?.workspace_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workspace_members")
        .select("*, profiles(*)")
        .eq("workspace_id", run!.workspace_id);
      if (error) throw error;
      return data || [];
    },
    enabled: !!run?.workspace_id,
  });

  // 7. Signed URL for legacy PDF snapshots
  const { data: pdfSignedUrl } = useQuery({
    queryKey: ["pdf-signed-url", snapshot?.storage_path],
    queryFn: () => getSignedUrl("documents", snapshot!.storage_path!, 60 * 60),
    enabled: !!snapshot?.storage_path,
  });

  // Active step assignee details for current logged-in user
  const activeAssignment = useMemo(() => {
    if (!steps || !user_id) return null;
    const activeStep = steps.find((s) => s.status === "active");
    if (!activeStep) return null;
    return (
      activeStep.assignees?.find((a: any) => a.user_id === user_id && a.status === "pending") ||
      null
    );
  }, [steps, user_id]);

  // Mutations
  const submitDecisionMutation = useMutation({
    mutationFn: async (payload: { decision: string; comment: string }) => {
      if (!activeAssignment) return;
      const { error } = await supabase.rpc("submit_workflow_decision", {
        p_assignment_id: activeAssignment.id,
        p_decision: payload.decision,
        p_comment: payload.comment || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workflow-steps", runId] });
      queryClient.invalidateQueries({ queryKey: ["workflow-run", runId] });
      queryClient.invalidateQueries({ queryKey: ["workflow-comments", runId] });
      toast.success("Decision submitted successfully!");
      setSelectedDecision(null);
      setDecisionComment("");
    },
    onError: (err: any) => {
      toast.error(`Submission failed: ${err.message}`);
    },
  });

  const commentMutation = useMutation({
    mutationFn: async (body: string) => {
      const activeStep = steps?.find((s) => s.status === "active");
      const { error } = await supabase.from("workflow_comments").insert({
        run_id: runId,
        step_id: activeStep?.id || null,
        author_id: user_id!,
        body: body,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      refetchComments();
      setCommentInput("");
      toast.success("Comment added.");
    },
    onError: (err: any) => {
      toast.error(`Comment failed: ${err.message}`);
    },
  });

  const resubmitMutation = useMutation({
    mutationFn: async (comment: string) => {
      const { error } = await supabase.rpc("resubmit_document_workflow", {
        p_run_id: runId,
        p_expected_document_editor_version: run!.document_editor_version_at_submission,
        p_comment: comment,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workflow-steps", runId] });
      queryClient.invalidateQueries({ queryKey: ["workflow-run", runId] });
      toast.success("Document resubmitted for active step review!");
    },
    onError: (err: any) => {
      toast.error(`Resubmission failed: ${err.message}`);
    },
  });

  const reassignMutation = useMutation({
    mutationFn: async () => {
      if (!selectedAssignId || !newAssigneeUserId || !reassignReason) return;
      const { error } = await supabase.rpc("reassign_workflow_assignment", {
        p_assignment_id: selectedAssignId,
        p_new_user_id: newAssigneeUserId,
        p_reason: reassignReason,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      refetchSteps();
      toast.success("Step assignee reassigned successfully!");
      setIsReassignOpen(false);
      setSelectedAssignId(null);
      setNewAssigneeUserId("");
      setReassignReason("");
    },
    onError: (err: any) => {
      toast.error(`Reassignment failed: ${err.message}`);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async () => {
      if (!runId || !cancelReason) return;
      const { error } = await supabase.rpc("cancel_document_workflow", {
        p_run_id: runId,
        p_reason: cancelReason,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      refetchRun();
      refetchSteps();
      toast.success("Workflow runs aborted successfully.");
      setIsCancelOpen(false);
      setCancelReason("");
    },
    onError: (err: any) => {
      toast.error(`Cancellation failed: ${err.message}`);
    },
  });

  const handleResolveComment = async (commentId: string, resolve: boolean) => {
    const { error } = await supabase.rpc("resolve_workflow_comment", {
      p_comment_id: commentId,
      p_resolved: resolve,
    });
    if (error) {
      toast.error(error.message);
    } else {
      refetchComments();
      toast.success(resolve ? "Comment resolved" : "Comment reopened");
    }
  };

  const handleEditComment = async (commentId: string, newBody: string) => {
    const { error } = await supabase.rpc("update_workflow_comment", {
      p_comment_id: commentId,
      p_body: newBody,
    });
    if (error) {
      toast.error(error.message);
    } else {
      refetchComments();
      toast.success("Comment edited.");
    }
  };

  if (isRunLoading || isSnapLoading) {
    return (
      <div className="flex h-[calc(100vh-12rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!run || !snapshot) {
    return (
      <div className="p-12 text-center text-slate-500">
        <AlertCircle className="h-10 w-10 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold">Workflow data unavailable</h2>
        <Button className="mt-4" onClick={() => navigate({ to: "/dashboard/workflows" })}>
          Back to list
        </Button>
      </div>
    );
  }

  const isNativeDoc = run.doc?.document_kind === "native_document";
  const isSpreadsheet = run.doc?.document_kind === "spreadsheet";
  const isPdf =
    run.doc?.document_kind === "file" &&
    (run.doc?.file_type?.includes("pdf") || run.doc?.title?.endsWith(".pdf"));

  // Check if live document version is newer than the submitted version
  const hasNewerLiveDraft = run.doc?.editor_version > run.document_editor_version_at_submission;

  return (
    <div className="grid lg:grid-cols-12 gap-6 h-[calc(100vh-6rem)] overflow-hidden">
      {/* LEFT CANVAS REGION: IMMUTABLE REVIEW SNAPSHOT VIEWER (7 cols) */}
      <div className="lg:col-span-8 flex flex-col h-full bg-slate-100 dark:bg-slate-900 border rounded-xl overflow-hidden shadow-sm relative">
        <div className="bg-slate-50 border-b p-3 flex justify-between items-center z-10 no-print">
          <div>
            <h2 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
              <History className="h-4 w-4 text-primary" />
              Immutable Snapshot Review
            </h2>
            <p className="text-[11px] text-slate-500 font-semibold mt-0.5">
              Ver {snapshot.version_number} • Submitted by{" "}
              {snapshot.created_by ? "preparer" : "system"} •{" "}
              {format(new Date(snapshot.created_at), "yyyy-MM-dd HH:mm")}
            </p>
          </div>
          {hasNewerLiveDraft && (
            <Badge variant="destructive" className="text-[10px] uppercase tracking-wide">
              Newer draft exists
            </Badge>
          )}
        </div>

        {/* REVIEW WARNING banner */}
        <div className="bg-blue-50 border-b border-blue-100 p-2 text-center text-xs font-bold text-blue-700 flex items-center justify-center gap-1.5 z-10 no-print">
          <AlertCircle className="h-4 w-4" />
          <span>You are reviewing the submitted snapshot. All modifications are disabled.</span>
        </div>

        {/* Dynamic Snapshots Render overlay on content */}
        <div className="flex-1 overflow-auto p-4 bg-slate-200">
          {isSpreadsheet && snapshot.content ? (
            <CCSFWorkbookEditor
              initialWorkbook={snapshot.content as any}
              onSave={async () => {}} // No saving allowed
              saveStatus="synced"
              setSaveStatus={() => {}}
              role="viewer" // Viewer read-only restricts edit menus
            />
          ) : isNativeDoc && snapshot.content ? (
            <NativeDocumentEditor
              initialDocument={snapshot.content as any}
              onSave={async () => {}} // No saving allowed
              role="viewer" // Read-only canvas restricts modification inspectors
            />
          ) : isPdf && pdfSignedUrl ? (
            <PdfWorkspace
              url={pdfSignedUrl}
              onDownload={() => {}}
              onPageClick={() => {}} // Disables sign cursor placements
            />
          ) : (
            <div className="flex flex-col items-center justify-center p-12 text-center text-slate-400">
              <FileText className="h-12 w-12 mb-3 text-slate-300" />
              <span>Snapshot file URL:</span>
              <a
                href={snapshot.file_url || ""}
                target="_blank"
                rel="noreferrer"
                className="text-primary text-xs underline mt-1"
              >
                {snapshot.title}
              </a>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT REGION: PROGRESS, COMMENT THREADS & DECISIONS (4 cols) */}
      <div className="lg:col-span-4 flex flex-col h-full bg-white border rounded-xl overflow-hidden shadow-sm">
        <Tabs defaultValue="progress" className="flex flex-col h-full">
          <TabsList className="grid grid-cols-3 bg-slate-100 p-1">
            <TabsTrigger value="progress" className="text-xs">
              Timeline
            </TabsTrigger>
            <TabsTrigger value="comments" className="text-xs">
              Comments
            </TabsTrigger>
            <TabsTrigger value="decisions" className="text-xs">
              Decisions
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: STEP-BY-STEP WORKFLOW TIMELINE */}
          <TabsContent value="progress" className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="border-b pb-3 mb-3">
              <h3 className="font-bold text-sm text-slate-900">{run.title}</h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                {run.cancellation_reason
                  ? `Cancelled: ${run.cancellation_reason}`
                  : "Operational review timeline step statuses."}
              </p>
              <div className="mt-2.5 flex items-center gap-1.5">
                <Badge
                  className={cn(
                    "capitalize text-[10px]",
                    run.status === "approved"
                      ? "bg-emerald-50 text-emerald-700"
                      : run.status === "changes_requested"
                        ? "bg-amber-50 text-amber-700"
                        : run.status === "rejected"
                          ? "bg-red-50 text-red-700"
                          : "bg-blue-50 text-blue-700",
                  )}
                >
                  {run.status.replace("_", " ")}
                </Badge>
                <Badge variant="outline" className="text-[10px] font-mono">
                  Rev {run.workflow_revision}
                </Badge>
              </div>
            </div>

            {/* TIMELINE STEM RENDERER */}
            <div className="space-y-6 relative pl-4 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-200">
              {steps?.map((step: any) => {
                const isActive = step.status === "active";
                const isApproved = step.status === "approved";
                const isRejected = step.status === "rejected";
                const isRequested = step.status === "changes_requested";

                return (
                  <div key={step.id} className="relative space-y-1">
                    {/* timeline step dot marker */}
                    <div
                      className={cn(
                        "absolute -left-[19px] top-1 h-3 w-3 rounded-full border-2",
                        isActive
                          ? "bg-primary border-primary animate-ping"
                          : isApproved
                            ? "bg-emerald-500 border-emerald-500"
                            : isRejected
                              ? "bg-red-500 border-red-500"
                              : isRequested
                                ? "bg-amber-500 border-amber-500"
                                : "bg-white border-slate-300",
                      )}
                    />

                    <div className="flex justify-between items-center">
                      <h4 className="font-bold text-xs text-slate-800">
                        Step {step.step_order}: {step.name}
                      </h4>
                      <Badge
                        className={cn(
                          "text-[9px] uppercase hover:bg-slate-100",
                          isActive
                            ? "bg-blue-50 text-blue-700"
                            : isApproved
                              ? "bg-emerald-50 text-emerald-700"
                              : isRejected
                                ? "bg-red-50 text-red-700"
                                : isRequested
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-slate-100 text-slate-600",
                        )}
                      >
                        {step.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-[10px] text-slate-400">
                      {step.description || "No description provided."}
                    </p>

                    {/* Step assignees list */}
                    <div className="pt-1.5 space-y-1">
                      {step.assignees?.map((asg: any) => {
                        const memberProf = workspaceMembers?.find(
                          (m) => m.user_id === asg.user_id,
                        )?.profiles;
                        return (
                          <div
                            key={asg.id}
                            className="flex justify-between items-center text-[10px] text-slate-500 bg-slate-50 p-1.5 rounded border border-slate-100"
                          >
                            <span className="font-semibold text-slate-700">
                              {memberProf?.full_name || "Workspace Assignee"}
                            </span>
                            <div className="flex items-center gap-1">
                              <Badge
                                className={cn(
                                  "text-[9px] scale-90 px-1 py-0 hover:bg-slate-200",
                                  asg.status === "approved"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : asg.status === "rejected"
                                      ? "bg-red-100 text-red-800"
                                      : asg.status === "changes_requested"
                                        ? "bg-amber-100 text-amber-800"
                                        : "bg-slate-200 text-slate-600",
                                )}
                              >
                                {asg.status}
                              </Badge>
                              {isAdmin && step.status === "active" && asg.status === "pending" && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-4 p-0 px-1 text-primary text-[9px]"
                                  onClick={() => {
                                    setSelectedAssignId(asg.id);
                                    setIsReassignOpen(true);
                                  }}
                                >
                                  Reassign
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* DECISION / FEEDBACK PANEL (Shows only if active task is assigned to current user) */}
            {activeAssignment && (
              <div className="bg-slate-50 border p-3 rounded-xl mt-6 space-y-3">
                <h4 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                  <UserCheck className="h-4 w-4 text-emerald-600" />
                  Your Active Assignment: Awaiting Decision
                </h4>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant={selectedDecision === "approve" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedDecision("approve")}
                    className="text-xs"
                  >
                    Approve
                  </Button>
                  <Button
                    variant={selectedDecision === "changes_requested" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedDecision("changes_requested")}
                    className="text-xs"
                  >
                    Request Changes
                  </Button>
                </div>

                {selectedDecision && (
                  <div className="space-y-2 pt-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">
                      Decision Comment {selectedDecision === "changes_requested" && "(Required)"}
                    </label>
                    <Input
                      placeholder="Enter comment details..."
                      value={decisionComment}
                      onChange={(e) => setDecisionComment(e.target.value)}
                      className="bg-white text-xs"
                    />
                    <Button
                      size="sm"
                      className="w-full text-xs"
                      onClick={() =>
                        submitDecisionMutation.mutate({
                          decision: selectedDecision,
                          comment: decisionComment,
                        })
                      }
                      disabled={
                        submitDecisionMutation.isPending ||
                        (selectedDecision === "changes_requested" && !decisionComment.trim())
                      }
                    >
                      Submit Decision
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* CHANGES REQUESTED / RESUBMIT OPTION PANEL */}
            {run.status === "changes_requested" && (run.started_by === user_id || isAdmin) && (
              <div className="bg-amber-50 border border-amber-100 p-3 rounded-xl mt-6 space-y-3">
                <h4 className="font-bold text-xs text-amber-800 flex items-center gap-1.5">
                  <RotateCcw className="h-4 w-4 text-amber-500 animate-spin-slow" />
                  Workflow Awaiting Resubmission
                </h4>
                <p className="text-[10px] text-amber-700 leading-normal">
                  Review the feedback threads in the Comments tab. Once all requested changes have
                  been corrected in the editor, click below to resubmit.
                </p>
                <div className="space-y-2">
                  <Input
                    placeholder="Resubmission comment details..."
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    className="bg-white text-xs"
                  />
                  <Button
                    size="sm"
                    className="w-full bg-amber-600 hover:bg-amber-700 text-white text-xs"
                    onClick={() => resubmitMutation.mutate(commentInput)}
                  >
                    Resubmit Corrected Document
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          {/* TAB 2: REVIEW COMMENTS / COMMENT THREADS */}
          <TabsContent value="comments" className="flex-1 flex flex-col h-full">
            <ScrollArea className="flex-1 p-4 space-y-4 max-h-[calc(100vh-17rem)]">
              {comments && comments.length > 0 ? (
                comments.map((comment) => (
                  <div
                    key={comment.id}
                    className="p-3 border rounded-xl bg-slate-50/50 space-y-1.5"
                  >
                    <div className="flex justify-between items-center text-[10px] text-slate-400">
                      <span className="font-extrabold text-slate-700">
                        {comment.author?.full_name || "Workspace Member"}
                      </span>
                      <span>{format(new Date(comment.created_at), "yyyy-MM-dd HH:mm")}</span>
                    </div>
                    <p className="text-xs text-slate-800 leading-normal">{comment.body}</p>

                    <div className="flex justify-between items-center pt-2 border-t text-[10px]">
                      {comment.is_resolved ? (
                        <span className="text-emerald-600 font-bold flex items-center gap-1">
                          <Check className="h-3 w-3" /> Resolved
                        </span>
                      ) : (
                        <span className="text-amber-600 font-bold">Unresolved</span>
                      )}

                      <div className="flex items-center gap-1.5">
                        {comment.author_id === user_id && !comment.is_resolved && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-5 p-0 px-1 text-[10px]"
                            onClick={() => {
                              const newBody = prompt("Edit comment:", comment.body);
                              if (newBody) handleEditComment(comment.id, newBody);
                            }}
                          >
                            Edit
                          </Button>
                        )}
                        {(comment.author_id === user_id || isAdmin) && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-5 p-0 px-1 text-[10px] font-bold text-institution-navy"
                            onClick={() => handleResolveComment(comment.id, !comment.is_resolved)}
                          >
                            {comment.is_resolved ? "Reopen" : "Resolve"}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-12 text-center text-slate-400 text-xs">
                  No review comments yet.
                </div>
              )}
            </ScrollArea>

            {/* Add Comment input */}
            <div className="p-3 border-t bg-slate-50 flex items-center gap-2 no-print">
              <Input
                placeholder="Type a review comment..."
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                className="bg-white text-xs"
              />
              <Button
                size="icon"
                onClick={() => commentMutation.mutate(commentInput)}
                disabled={!commentInput.trim() || commentMutation.isPending}
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </TabsContent>

          {/* TAB 3: IMMUTABLE DECISIONS HISTORIES */}
          <TabsContent value="decisions" className="flex-1 overflow-y-auto p-4 space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <History className="h-4 w-4" />
              Decision Ledger (Immutable Audit)
            </h4>

            <div className="space-y-3">
              {decisions && decisions.length > 0 ? (
                decisions.map((dec) => (
                  <div key={dec.id} className="p-3 border rounded-xl bg-slate-50 flex gap-3">
                    <div
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white font-bold text-xs",
                        dec.decision === "approve"
                          ? "bg-emerald-500"
                          : dec.decision === "changes_requested"
                            ? "bg-amber-500"
                            : dec.decision === "reject"
                              ? "bg-red-500"
                              : "bg-blue-500",
                      )}
                    >
                      {dec.decision === "approve" ? "✓" : dec.decision === "reject" ? "✗" : "!"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between items-center text-[10px] text-slate-400">
                        <span className="font-extrabold text-slate-700">
                          {dec.actor?.full_name || "Workspace Member"}
                        </span>
                        <span>{format(new Date(dec.created_at), "yyyy-MM-dd HH:mm")}</span>
                      </div>
                      <p className="text-xs text-slate-800 font-semibold mt-1">
                        Decision:{" "}
                        <span className="capitalize">{dec.decision.replace("_", " ")}</span>
                      </p>
                      {dec.comment && (
                        <p className="text-[11px] text-slate-500 italic mt-1 bg-white p-1.5 border rounded">
                          "{dec.comment}"
                        </p>
                      )}
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-2.5">
                        Revision Code: Run Ver {dec.workflow_revision}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-slate-400 text-xs">
                  No decisions recorded yet.
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* REASSIGNMENT TOOLS MODAL */}
      <Dialog open={isReassignOpen} onOpenChange={setIsReassignOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reassign Workflow Assignment</DialogTitle>
            <DialogDescription>
              Redirect the pending task to another current workspace member.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3.5 py-2">
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase">
                Select Target Member
              </label>
              <Select value={newAssigneeUserId} onValueChange={setNewAssigneeUserId}>
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder="Workspace user..." />
                </SelectTrigger>
                <SelectContent>
                  {workspaceMembers?.map((m) => (
                    <SelectItem key={m.user_id} value={m.user_id}>
                      {m.profiles?.full_name || "CCSF Officer"} ({m.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase">
                Reassignment Reason
              </label>
              <Input
                placeholder="Enter reason details..."
                value={reassignReason}
                onChange={(e) => setReassignReason(e.target.value)}
                className="bg-white"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsReassignOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => reassignMutation.mutate()}
              disabled={!newAssigneeUserId || !reassignReason}
            >
              Reassign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const cn = (...classes: any[]) => classes.filter(Boolean).join(" ");
