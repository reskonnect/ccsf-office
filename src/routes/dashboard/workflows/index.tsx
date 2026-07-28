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
  UserCheck,
  Search,
  Plus,
  ArrowRight,
  UserPlus,
  Ban,
  ClipboardList,
  Filter,
  Users,
  Copy,
  LayoutTemplate,
  Trash2,
  Calendar,
  Check,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { format } from "date-fns";
import { useWorkspaceMembership } from "@/hooks/use-workspace-membership";
import { SYSTEM_BLUEPRINTS, WorkflowBlueprint } from "@/features/workflows/blueprints";

export const Route = createFileRoute("/dashboard/workflows/")({
  component: WorkflowsDashboard,
});

function WorkflowsDashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: membership } = useWorkspaceMembership();

  const role = membership?.role ?? "member";
  const workspaceId = membership?.workspaceId;
  const isAdmin = role === "admin" || role === "owner";

  // State Management
  const [activeTab, setActiveTab] = useState("queue");
  const [textSearch, setTextSearch] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  // Reassignment & Cancellation Dialog States
  const [selectedAssignId, setSelectedAssignId] = useState<string | null>(null);
  const [newAssigneeUserId, setNewAssigneeUserId] = useState<string>("");
  const [reassignReason, setReassignReason] = useState("");
  const [isReassignOpen, setIsReassignOpen] = useState(false);

  const [selectedCancelRunId, setSelectedCancelRunId] = useState<string | null>(null);
  const [cancelReason, setCancelledReason] = useState("");
  const [isCancelOpen, setIsCancelOpen] = useState(false);

  // Template Creator State
  const [isCreateTemplateOpen, setIsCreateOpen] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState("");
  const [newTemplateDesc, setNewTemplateDesc] = useState("");
  const [newTemplateSteps, setNewTemplateSteps] = useState<any[]>([]);

  // 1. Fetch Work Queue (using workflow_work_queue view)
  const { data: workQueue, isLoading: isQueueLoading } = useQuery({
    queryKey: ["workflows-queue", workspaceId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workflow_work_queue")
        .select("*")
        .eq("workspace_id", workspaceId);
      if (error) throw error;
      return data || [];
    },
    enabled: !!workspaceId,
  });

  // 2. Fetch Workspace Members
  const { data: workspaceMembers } = useQuery({
    queryKey: ["workspace-members", workspaceId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workspace_members")
        .select("*, profiles(*)")
        .eq("workspace_id", workspaceId);
      if (error) throw error;
      return data || [];
    },
    enabled: !!workspaceId,
  });

  // 3. Fetch Completed Assignments (from decided step assignees)
  const { data: completedQueue } = useQuery({
    queryKey: ["completed-queue", workspaceId],
    queryFn: async () => {
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) return [];

      const { data, error } = await supabase
        .from("workflow_step_assignees")
        .select("*, step:workflow_steps(*, run:workflow_runs(*, doc:documents(*)))")
        .eq("user_id", user.id)
        .neq("status", "pending")
        .order("decided_at", { ascending: false });

      if (error) throw error;
      return data || [];
    },
    enabled: !!workspaceId,
  });

  // 4. Fetch All Active / Workspace Workflow Runs
  const { data: workspaceRuns, isLoading: isRunsLoading } = useQuery({
    queryKey: ["workspace-runs", workspaceId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workflow_runs")
        .select("*, doc:documents(*)")
        .eq("workspace_id", workspaceId)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!workspaceId,
  });

  // 5. Fetch Templates
  const { data: templates, refetch: refetchTemplates } = useQuery({
    queryKey: ["workspace-templates", workspaceId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workflow_templates")
        .select("*, steps:workflow_template_steps(*)")
        .eq("workspace_id", workspaceId)
        .order("name");
      if (error) throw error;
      return data || [];
    },
    enabled: !!workspaceId,
  });

  // 6. Mutators & State transitions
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
      queryClient.invalidateQueries({ queryKey: ["workflows-queue"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-runs"] });
      toast.success("Task reassigned successfully!");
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
      if (!selectedCancelRunId || !cancelReason) return;
      const { error } = await supabase.rpc("cancel_document_workflow", {
        p_run_id: selectedCancelRunId,
        p_reason: cancelReason,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-runs"] });
      queryClient.invalidateQueries({ queryKey: ["workflows-queue"] });
      toast.success("Workflow cancelled successfully.");
      setIsCancelOpen(false);
      setSelectedCancelRunId(null);
      setCancelledReason("");
    },
    onError: (err: any) => {
      toast.error(`Cancellation failed: ${err.message}`);
    },
  });

  // Template Seeder / Creator Mutation
  const createTemplateMutation = useMutation({
    mutationFn: async (payload: { name: string; description: string; steps: any[] }) => {
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) throw new Error("Not authenticated");

      // Validate contiguity
      const sorted = [...payload.steps].sort((a, b) => a.step_order - b.step_order);
      if (sorted.length === 0) throw new Error("At least one step is required.");
      if (sorted[0].step_order !== 1) throw new Error("Steps must begin at 1.");
      for (let i = 0; i < sorted.length; i++) {
        if (sorted[i].step_order !== i + 1) {
          throw new Error("Steps must be contiguous (1, 2, 3...).");
        }
        if (sorted[i].required_decisions <= 0) {
          throw new Error("Required decisions must be a positive integer.");
        }
      }

      // Insert template header
      const { data: temp, error: tempErr } = await supabase
        .from("workflow_templates")
        .insert({
          workspace_id: workspaceId,
          name: payload.name,
          description: payload.description,
          entity_type: "document",
          version: 1,
          is_active: true,
          created_by: user.id,
        })
        .select()
        .single();

      if (tempErr) throw tempErr;

      // Insert steps
      const stepsPayload = sorted.map((s) => ({
        template_id: temp.id,
        step_order: s.step_order,
        name: s.name,
        description: s.description,
        step_type: s.step_type,
        assignment_mode: s.assignment_mode,
        assigned_user_id: s.assigned_user_id || null,
        assigned_workspace_role: s.assigned_workspace_role || null,
        required_decisions: s.required_decisions,
        allow_changes: s.allow_changes ?? true,
        allow_reject: s.allow_reject ?? true,
        due_in_hours: s.due_in_hours || null,
      }));

      const { error: stepsErr } = await supabase
        .from("workflow_template_steps")
        .insert(stepsPayload);
      if (stepsErr) throw stepsErr;

      return temp;
    },
    onSuccess: () => {
      refetchTemplates();
      toast.success("Workspace template registered successfully!");
      setIsCreateOpen(false);
      setNewTemplateName("");
      setNewTemplateDesc("");
      setNewTemplateSteps([]);
    },
    onError: (err: any) => {
      toast.error(`Validation Failed: ${err.message}`);
    },
  });

  const handleCopyBlueprint = (bp: WorkflowBlueprint) => {
    // Automatically map defaults
    const payloadSteps = bp.steps.map((s) => ({
      ...s,
      assigned_user_id: "",
      assigned_workspace_role: s.assigned_workspace_role || "member",
    }));

    setNewTemplateName(bp.name);
    setNewTemplateDesc(bp.description);
    setNewTemplateSteps(payloadSteps);
    setIsCreateOpen(true);
    toast.info(`Loaded blueprint "${bp.name}". Map assignees to save!`);
  };

  const handleDuplicateTemplate = async (template: any) => {
    try {
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) return;

      const { data: newTemp, error: tempErr } = await supabase
        .from("workflow_templates")
        .insert({
          workspace_id: workspaceId,
          name: `${template.name} (Copy)`,
          description: template.description,
          created_by: user.id,
          is_active: true,
        })
        .select()
        .single();

      if (tempErr) throw tempErr;

      const steps = template.steps.map((s: any) => ({
        template_id: newTemp.id,
        step_order: s.step_order,
        name: s.name,
        description: s.description,
        step_type: s.step_type,
        assignment_mode: s.assignment_mode,
        assigned_user_id: s.assigned_user_id,
        assigned_workspace_role: s.assigned_workspace_role,
        required_decisions: s.required_decisions,
        allow_changes: s.allow_changes,
        allow_reject: s.allow_reject,
        due_in_hours: s.due_in_hours,
      }));

      const { error: stepsErr } = await supabase.from("workflow_template_steps").insert(steps);
      if (stepsErr) throw stepsErr;

      refetchTemplates();
      toast.success("Template duplicated successfully!");
    } catch (err: any) {
      toast.error(`Duplication failed: ${err.message}`);
    }
  };

  // Grouped Work Queue logic
  const now = new Date();
  const nowPlus24 = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const categorizedQueue = useMemo(() => {
    const list = workQueue || [];
    const overdue: any[] = [];
    const dueNow: any[] = [];
    const upcoming: any[] = [];
    const noDeadline: any[] = [];

    // Filter by options
    const filtered = list.filter((item) => {
      const matchesSearch =
        textSearch === "" || item.document_title?.toLowerCase().includes(textSearch.toLowerCase());
      const matchesType = filterType === "all" || item.step_type === filterType;
      const matchesStatus = filterStatus === "all" || item.workflow_status === filterStatus;
      return matchesSearch && matchesType && matchesStatus;
    });

    filtered.forEach((item) => {
      if (!item.due_at) {
        noDeadline.push(item);
        return;
      }
      const due = new Date(item.due_at);
      if (due < now) {
        overdue.push(item);
      } else if (due <= nowPlus24) {
        dueNow.push(item);
      } else {
        upcoming.push(item);
      }
    });

    return { overdue, dueNow, upcoming, noDeadline };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workQueue, textSearch, filterType, filterStatus]);

  // Dashboard counter aggregates
  const dashboardCounters = useMemo(() => {
    const list = workQueue || [];
    const overdueCount = list.filter((i) => i.due_at && new Date(i.due_at) < now).length;
    const awaitingChanges =
      workspaceRuns?.filter((r) => r.status === "changes_requested").length || 0;

    // Approved this week count
    const approvedThisWeek =
      workspaceRuns?.filter(
        (r) =>
          r.status === "approved" &&
          new Date(r.completed_at || r.updated_at) >=
            new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
      ).length || 0;

    return {
      pending: list.length,
      overdue: overdueCount,
      awaitingChanges,
      approvedThisWeek,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workQueue, workspaceRuns]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Workflows & Reviews</h1>
          <p className="text-slate-500">
            Premium multi-stage approval runs and unified operational queue.
          </p>
        </div>
      </div>

      {/* DASHBOARD INDICATOR SUMMARY WIDGETS */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="bg-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">My Active Tasks</CardTitle>
            <Clock className="h-4 w-4 text-primary animate-pulse" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{dashboardCounters.pending}</div>
            <p className="text-xs text-slate-500">Awaiting your decision</p>
          </CardContent>
        </Card>
        <Card className="bg-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-red-500">Overdue Tasks</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{dashboardCounters.overdue}</div>
            <p className="text-xs text-red-500">Passed deadline limit</p>
          </CardContent>
        </Card>
        <Card className="bg-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-amber-600">
              Awaiting Resubmission
            </CardTitle>
            <ClipboardList className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">
              {dashboardCounters.awaitingChanges}
            </div>
            <p className="text-xs text-amber-500">Changes requested</p>
          </CardContent>
        </Card>
        <Card className="bg-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-emerald-600">
              Approved This Week
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">
              {dashboardCounters.approvedThisWeek}
            </div>
            <p className="text-xs text-emerald-500">Completed cycles</p>
          </CardContent>
        </Card>
      </div>

      {/* CORE WORKSPACE TABS */}
      <Tabs defaultValue="queue" onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4 max-w-2xl bg-slate-100 p-1">
          <TabsTrigger value="queue">My Work Queue</TabsTrigger>
          <TabsTrigger value="submitted">Submitted by Me</TabsTrigger>
          {isAdmin && <TabsTrigger value="workspace">Workspace runs</TabsTrigger>}
          <TabsTrigger value="templates">Manage Templates</TabsTrigger>
        </TabsList>

        {/* TAB 1: WORK QUEUE SECTION */}
        <TabsContent value="queue" className="space-y-4 pt-2">
          {/* Filters Bar */}
          <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-xl border border-slate-150 shadow-sm">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Search document title..."
                className="pl-10"
                value={textSearch}
                onChange={(e) => setTextSearch(e.target.value)}
              />
            </div>

            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-[160px] bg-white">
                <SelectValue placeholder="Step Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All step types</SelectItem>
                <SelectItem value="review">Review</SelectItem>
                <SelectItem value="approval">Approval</SelectItem>
                <SelectItem value="acknowledgement">Acknowledgement</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-[160px] bg-white">
                <SelectValue placeholder="Workflow Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="changes_requested">Changes Requested</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Categorised lists */}
          {isQueueLoading ? (
            <div className="flex justify-center p-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-6">
              {/* Categorization sections */}
              {renderQueueSection(
                "Overdue Tasks",
                categorizedQueue.overdue,
                "text-red-600 font-extrabold bg-red-50",
                navigate,
              )}
              {renderQueueSection(
                "Due Today",
                categorizedQueue.dueNow,
                "text-amber-600 font-extrabold bg-amber-50",
                navigate,
              )}
              {renderQueueSection(
                "Upcoming Assignments",
                categorizedQueue.upcoming,
                "text-blue-600 bg-blue-50",
                navigate,
              )}
              {renderQueueSection(
                "No Deadline",
                categorizedQueue.noDeadline,
                "text-slate-600 bg-slate-50",
                navigate,
              )}

              {/* TAB RECENTLY COMPLETED BY ME */}
              {completedQueue && completedQueue.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    Completed Recently (Previous 7 Days)
                  </h3>
                  <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-50">
                          <TableHead>Document</TableHead>
                          <TableHead>Workflow Run</TableHead>
                          <TableHead>My Role</TableHead>
                          <TableHead>Decision</TableHead>
                          <TableHead>Completed Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {completedQueue.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell className="font-semibold text-slate-800">
                              {item.step?.run?.doc?.title || "Workspace Document"}
                            </TableCell>
                            <TableCell>{item.step?.run?.title || "System Workflow"}</TableCell>
                            <TableCell className="capitalize font-medium text-slate-500">
                              {item.participant_role}
                            </TableCell>
                            <TableCell>
                              <Badge
                                className={cn(
                                  "capitalize text-[10px]",
                                  item.status === "approved"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-red-50 text-red-700",
                                )}
                              >
                                {item.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs text-slate-500">
                              {format(new Date(item.decided_at), "yyyy-MM-dd HH:mm")}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
            </div>
          )}
        </TabsContent>

        {/* TAB 2: SUBMITTED BY ME */}
        <TabsContent value="submitted" className="space-y-4 pt-2">
          {renderRunsTable(
            workspaceRuns?.filter((r) => r.started_by === membership?.userId) || [],
            isAdmin,
            setIsReassignOpen,
            setSelectedAssignId,
            setIsCancelOpen,
            setSelectedCancelRunId,
            navigate,
          )}
        </TabsContent>

        {/* TAB 3: WORKSPACE OVERSEER */}
        {isAdmin && (
          <TabsContent value="workspace" className="space-y-4 pt-2">
            {renderRunsTable(
              workspaceRuns || [],
              isAdmin,
              setIsReassignOpen,
              setSelectedAssignId,
              setIsCancelOpen,
              setSelectedCancelRunId,
              navigate,
            )}
          </TabsContent>
        )}

        {/* TAB 4: MANAGE TEMPLATES & SEEDER */}
        <TabsContent value="templates" className="space-y-4 pt-2">
          {/* Blueprints Seeder panel */}
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="bg-slate-50 border-2 border-dashed">
              <CardHeader>
                <CardTitle className="flex items-center gap-1.5 text-base font-bold text-institution-navy">
                  <LayoutTemplate className="h-5 w-5" />
                  Official CCSF Blueprints
                </CardTitle>
                <CardDescription>
                  Copy standard protocol patterns directly into your active workspace registry.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 max-h-[350px] overflow-y-auto">
                {SYSTEM_BLUEPRINTS.map((bp) => (
                  <div
                    key={bp.id}
                    className="p-3 bg-white border rounded-xl hover:border-primary transition flex justify-between items-center gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <h5 className="font-bold text-xs text-slate-900">{bp.name}</h5>
                      <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-2">
                        {bp.description}
                      </p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => handleCopyBlueprint(bp)}>
                      Use Blueprint
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Workspace Templates List */}
            <Card className="bg-white">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-base font-bold">Workspace Template Register</CardTitle>
                  <CardDescription>
                    Custom protocols configured for this CCSF workspace.
                  </CardDescription>
                </div>
                <Button size="sm" onClick={() => setIsCreateOpen(true)}>
                  <Plus className="mr-1 h-3.5 w-3.5" /> Custom
                </Button>
              </CardHeader>
              <CardContent className="space-y-3 max-h-[350px] overflow-y-auto">
                {templates && templates.length > 0 ? (
                  templates.map((temp) => (
                    <div
                      key={temp.id}
                      className="p-3 border rounded-xl flex justify-between items-center gap-3"
                    >
                      <div>
                        <h5 className="font-bold text-xs text-slate-800">{temp.name}</h5>
                        <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">
                          {temp.description}
                        </p>
                        <div className="flex gap-1.5 mt-1">
                          <Badge className="bg-slate-100 text-slate-700 text-[9px] hover:bg-slate-100">
                            {temp.steps?.length || 0} Steps
                          </Badge>
                          <Badge
                            className={cn(
                              "text-[9px] hover:bg-slate-100",
                              temp.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100",
                            )}
                          >
                            {temp.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleDuplicateTemplate(temp)}
                          title="Duplicate"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center text-slate-400 text-xs">
                    No template protocols registered.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* REASSIGNMENT TOOL MODAL */}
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

      {/* CANCELLATION TOOL MODAL */}
      <Dialog open={isCancelOpen} onOpenChange={setIsCancelOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-1">
              <Ban className="h-5 w-5" /> Cancel Active Workflow Run
            </DialogTitle>
            <DialogDescription>
              This action will abort the active workflow run and skip all remaining step decisions.
              This action cannot be treated as an approval.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase">
                Cancellation Reason
              </label>
              <Input
                placeholder="Enter cancellation reason..."
                value={cancelReason}
                onChange={(e) => setCancelledReason(e.target.value)}
                className="bg-white"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCancelOpen(false)}>
              Back
            </Button>
            <Button
              variant="destructive"
              onClick={() => cancelMutation.mutate()}
              disabled={!cancelReason}
            >
              Abort Workflow
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* TEMPLATE CREATOR / EDITOR DIALOG */}
      <Dialog open={isCreateTemplateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Save Workspace Template</DialogTitle>
            <DialogDescription>
              Create a custom template or review blueprint mappings before saving.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase">Template Name</label>
                <Input
                  value={newTemplateName}
                  onChange={(e) => setNewTemplateName(e.target.value)}
                  className="bg-white"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase">Description</label>
                <Input
                  value={newTemplateDesc}
                  onChange={(e) => setNewTemplateDesc(e.target.value)}
                  className="bg-white"
                />
              </div>
            </div>

            <div className="border-t pt-3">
              <div className="flex justify-between items-center mb-2">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Configure Steps Order
                </h4>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setNewTemplateSteps([
                      ...newTemplateSteps,
                      {
                        step_order: newTemplateSteps.length + 1,
                        name: `Step ${newTemplateSteps.length + 1}`,
                        description: "",
                        step_type: "review",
                        assignment_mode: "workspace_role",
                        assigned_workspace_role: "member",
                        required_decisions: 1,
                      },
                    ]);
                  }}
                >
                  + Step
                </Button>
              </div>

              <div className="space-y-3">
                {newTemplateSteps.map((step, idx) => (
                  <div
                    key={idx}
                    className="p-3 border rounded-xl bg-slate-50 grid gap-3 md:grid-cols-4 items-center"
                  >
                    <div>
                      <span className="text-xs font-extrabold text-slate-400">
                        #{step.step_order}
                      </span>
                      <Input
                        value={step.name}
                        onChange={(e) => {
                          const copy = [...newTemplateSteps];
                          copy[idx].name = e.target.value;
                          setNewTemplateSteps(copy);
                        }}
                        className="bg-white text-xs mt-1"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Type</span>
                      <Select
                        value={step.step_type}
                        onValueChange={(val) => {
                          const copy = [...newTemplateSteps];
                          copy[idx].step_type = val;
                          setNewTemplateSteps(copy);
                        }}
                      >
                        <SelectTrigger className="bg-white text-xs mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="review">Review</SelectItem>
                          <SelectItem value="approval">Approval</SelectItem>
                          <SelectItem value="acknowledgement">Acknowledgement</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">
                        Assignment Mode
                      </span>
                      <Select
                        value={step.assignment_mode}
                        onValueChange={(val) => {
                          const copy = [...newTemplateSteps];
                          copy[idx].assignment_mode = val;
                          if (val === "user") {
                            copy[idx].assigned_workspace_role = null;
                            copy[idx].assigned_user_id = workspaceMembers?.[0]?.user_id || "";
                          } else if (val === "workspace_role") {
                            copy[idx].assigned_user_id = null;
                            copy[idx].assigned_workspace_role = "member";
                          } else {
                            copy[idx].assigned_user_id = null;
                            copy[idx].assigned_workspace_role = null;
                          }
                          setNewTemplateSteps(copy);
                        }}
                      >
                        <SelectTrigger className="bg-white text-xs mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="user">Specific User</SelectItem>
                          <SelectItem value="workspace_role">Workspace Role</SelectItem>
                          <SelectItem value="document_creator">Document Creator</SelectItem>
                          <SelectItem value="workflow_starter">Workflow Starter</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">
                          Assignee
                        </span>
                        {step.assignment_mode === "user" ? (
                          <Select
                            value={step.assigned_user_id}
                            onValueChange={(val) => {
                              const copy = [...newTemplateSteps];
                              copy[idx].assigned_user_id = val;
                              setNewTemplateSteps(copy);
                            }}
                          >
                            <SelectTrigger className="bg-white text-xs mt-1">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {workspaceMembers?.map((m) => (
                                <SelectItem key={m.user_id} value={m.user_id}>
                                  {m.profiles?.full_name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : step.assignment_mode === "workspace_role" ? (
                          <Select
                            value={step.assigned_workspace_role}
                            onValueChange={(val) => {
                              const copy = [...newTemplateSteps];
                              copy[idx].assigned_workspace_role = val;
                              setNewTemplateSteps(copy);
                            }}
                          >
                            <SelectTrigger className="bg-white text-xs mt-1">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="viewer">Viewer</SelectItem>
                              <SelectItem value="member">Member</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                              <SelectItem value="owner">Owner</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <div className="text-xs text-slate-500 font-semibold p-2 mt-1">
                            Dynamic
                          </div>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-red-500 self-end"
                        onClick={() => {
                          const next = newTemplateSteps
                            .filter((_, sIdx) => sIdx !== idx)
                            .map((s, index) => ({
                              ...s,
                              step_order: index + 1,
                            }));
                          setNewTemplateSteps(next);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() =>
                createTemplateMutation.mutate({
                  name: newTemplateName,
                  description: newTemplateDesc,
                  steps: newTemplateSteps,
                })
              }
              disabled={!newTemplateName || newTemplateSteps.length === 0}
            >
              Save Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Subrenderers helper
function renderQueueSection(title: string, list: any[], badgeStyle: string, navigate: any) {
  if (list.length === 0) return null;
  return (
    <div className="space-y-3">
      <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
        <Clock className="h-4 w-4" />
        {title}
        <Badge className={badgeStyle}>{list.length}</Badge>
      </h3>
      <div className="grid gap-3 md:grid-cols-2">
        {list.map((item) => (
          <Card
            key={item.assignment_id}
            className="bg-white border rounded-xl hover:border-primary cursor-pointer transition"
            onClick={() => navigate({ to: `/dashboard/workflows/${item.run_id}` })}
          >
            <CardContent className="p-4 flex gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500 border border-slate-100">
                <FileText className="h-5 w-5 text-institution-navy" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between items-start">
                  <h4 className="font-bold text-sm text-slate-800 truncate pr-2">
                    {item.document_title}
                  </h4>
                  <Badge className="bg-slate-100 text-slate-600 text-[10px] capitalize hover:bg-slate-100 shrink-0">
                    {item.step_type}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 font-semibold mt-1">
                  Workflow: {item.workflow_title} • Step: {item.step_name}
                </p>
                <div className="flex justify-between items-center mt-3 pt-2 border-t text-[11px] text-slate-400">
                  <span>
                    Assigned as{" "}
                    <strong className="capitalize text-slate-600">{item.participant_role}</strong>
                  </span>
                  {item.due_at && (
                    <span className="flex items-center gap-1 font-bold text-red-500">
                      <Clock className="h-3 w-3" /> Due{" "}
                      {format(new Date(item.due_at), "yyyy-MM-dd")}
                    </span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function renderRunsTable(
  list: any[],
  isAdmin: boolean,
  setIsReassignOpen: any,
  setSelectedAssignId: any,
  setIsCancelOpen: any,
  setSelectedCancelRunId: any,
  navigate: any,
) {
  if (list.length === 0) {
    return (
      <div className="p-12 text-center text-slate-400 text-xs bg-white rounded-xl border">
        No active workflow runs registered.
      </div>
    );
  }
  return (
    <div className="rounded-xl border bg-white overflow-hidden shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="bg-slate-50">
            <TableHead>Workflow Run</TableHead>
            <TableHead>Document</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Current Step</TableHead>
            <TableHead>Revision</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {list.map((run) => (
            <TableRow key={run.id} className="hover:bg-slate-50/50">
              <TableCell className="font-bold text-slate-800">{run.title}</TableCell>
              <TableCell className="font-medium">
                {run.doc?.title || "Workspace Document"}
              </TableCell>
              <TableCell>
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
              </TableCell>
              <TableCell className="text-xs text-slate-600 font-semibold">
                Step {run.current_step_order}
              </TableCell>
              <TableCell className="text-xs text-slate-500 font-mono">
                Ver {run.workflow_revision}
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate({ to: `/dashboard/workflows/${run.id}` })}
                  >
                    <ExternalLink className="h-3.5 w-3.5 mr-1" /> View
                  </Button>
                  {isAdmin && run.status === "in_progress" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-500 hover:text-red-600"
                      onClick={() => {
                        setSelectedCancelRunId(run.id);
                        setIsCancelOpen(true);
                      }}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

const cn = (...classes: any[]) => classes.filter(Boolean).join(" ");
