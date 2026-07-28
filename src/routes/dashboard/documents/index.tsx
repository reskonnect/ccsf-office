/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  FileText,
  Grid,
  List as ListIcon,
  Search,
  Filter,
  MoreVertical,
  Plus,
  Download,
  Trash2,
  ExternalLink,
  Loader2,
  FileJson,
  Layout,
  LayoutTemplate,
  FileSpreadsheet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/lib/errors";
import { Card, CardContent } from "@/components/ui/card";
import { TEMPLATE_LIST, SYSTEM_TEMPLATES } from "@/features/documents/design-engine/templates";
import { createBlankPage } from "@/features/documents/design-engine/pagination";
import { StructuredDocument } from "@/features/documents/design-engine/schema";
import {
  SPREADSHEET_TEMPLATES,
  SPREADSHEET_TEMPLATE_LIST,
} from "@/features/spreadsheets/templates";
import { useWorkspaceMembership } from "@/hooks/use-workspace-membership";

export const Route = createFileRoute("/dashboard/documents/")({
  component: DocumentsIndex,
});

function DocumentsIndex() {
  const [view, setView] = useState<"grid" | "table">("table");
  const [searchQuery, setSearchQuery] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newDocOrientation, setNewDocOrientation] = useState<"portrait" | "landscape">("portrait");

  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: membership } = useWorkspaceMembership();
  const isReadOnly = membership?.role === "viewer";

  // Fetch documents
  const { data: documents, isLoading } = useQuery({
    queryKey: ["documents", searchQuery],
    queryFn: async () => {
      let query = supabase.from("documents").select("*").order("updated_at", { ascending: false });

      if (searchQuery) {
        query = query.ilike("title", `%${searchQuery}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  // Create Native Document Mutation
  const createNativeDocMutation = useMutation({
    mutationFn: async ({
      title,
      templateId,
      isSpreadsheet,
    }: {
      title: string;
      templateId?: string;
      isSpreadsheet?: boolean;
    }) => {
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) throw new Error("Not authenticated");

      const workspaceId = membership?.workspaceId;
      if (!workspaceId) throw new Error("No active workspace found");

      let finalContent: any;
      const kind = isSpreadsheet ? "spreadsheet" : "native_document";

      if (isSpreadsheet) {
        if (templateId && SPREADSHEET_TEMPLATES[templateId]) {
          finalContent = JSON.parse(JSON.stringify(SPREADSHEET_TEMPLATES[templateId]));
        } else {
          // Initialize blank workbook
          finalContent = {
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
        }
      } else {
        if (templateId && SYSTEM_TEMPLATES[templateId]) {
          // Deep clone template
          finalContent = JSON.parse(JSON.stringify(SYSTEM_TEMPLATES[templateId]));
          finalContent.id = crypto.randomUUID();
          finalContent.title = title;
          // Generate new block IDs
          finalContent.pages = finalContent.pages.map((p: any) => ({
            ...p,
            id: crypto.randomUUID(),
            blocks: p.blocks.map((b: any) => ({
              ...b,
              id: crypto.randomUUID(),
            })),
          }));
        } else {
          // Create blank document
          const initialPage = createBlankPage(newDocOrientation);
          finalContent = {
            id: crypto.randomUUID(),
            title,
            orientation: newDocOrientation,
            pageSize: "A4",
            theme: {
              primaryColor: "#003B7A",
              secondaryColor: "#C8102E",
              fontFamily: "Arial",
            },
            pages: [initialPage],
          };
        }
      }

      const { data, error } = await supabase
        .from("documents")
        .insert({
          title,
          file_type: "application/json",
          file_size: JSON.stringify(finalContent).length,
          storage_path: null,
          workspace_id: workspaceId,
          created_by: user.id,
          document_status: "draft",
          content: finalContent as any,
          template_id: templateId || null,
          document_kind: kind,
          sheet_count: isSpreadsheet ? finalContent.sheets.length : 0,
          cell_count: isSpreadsheet ? Object.keys(finalContent.sheets[0].cells).length : 0,
          formula_count: isSpreadsheet
            ? Object.values(finalContent.sheets[0].cells).filter((c: any) => c.formula).length
            : 0,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      toast.success("Native Document created successfully!");
      setIsCreateOpen(false);
      navigate({ to: `/dashboard/documents/${data.id}` });
    },
    onError: (error) => {
      toast.error(`Creation failed: ${errorMessage(error)}`);
    },
  });

  // Upload mutation
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      setIsUploading(true);
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) throw new Error("Not authenticated");

      const workspaceId = membership?.workspaceId;
      if (!workspaceId) throw new Error("No workspace found");

      // 1. Upload to storage at <workspace>/<user>/<rand>.<ext>
      const fileExt = file.name.split(".").pop();
      const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `${workspaceId}/${user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("documents")
        .upload(filePath, file, { contentType: file.type, upsert: false });

      if (uploadError) throw uploadError;

      // 2. Create database record
      const { error: dbError } = await supabase.from("documents").insert({
        title: file.name,
        file_type: file.type,
        file_size: file.size,
        storage_path: filePath,
        workspace_id: workspaceId,
        created_by: user.id,
        document_status: "draft",
      });

      if (dbError) throw dbError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      toast.success("Document uploaded successfully");
      setIsUploading(false);
    },
    onError: (error: unknown) => {
      toast.error(`Upload failed: ${errorMessage(error)}`);
      setIsUploading(false);
    },
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadMutation.mutate(file);
    }
  };

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("documents").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      toast.success("Document deleted");
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Documents Library</h1>
          <p className="text-slate-500">
            Premium native designer documents & PDF signing archives.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden items-center rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900 sm:flex">
            <Button
              variant={view === "table" ? "secondary" : "ghost"}
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => setView("table")}
            >
              <ListIcon className="h-4 w-4" />
            </Button>
            <Button
              variant={view === "grid" ? "secondary" : "ghost"}
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => setView("grid")}
            >
              <Grid className="h-4 w-4" />
            </Button>
          </div>

          {!isReadOnly && (
            <>
              {/* Create Native Document Dialog */}
              <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="border-institution-navy text-institution-navy hover:bg-slate-50"
                  >
                    <LayoutTemplate className="mr-2 h-4 w-4" />
                    New Document
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-xl">
                  <DialogHeader>
                    <DialogTitle>Create Premium Workspace Asset</DialogTitle>
                    <DialogDescription>
                      Initialize an official, deterministic CCSF document or interactive workbook
                      spreadsheet.
                    </DialogDescription>
                  </DialogHeader>

                  <Tabs defaultValue="document" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="document">Branded Document</TabsTrigger>
                      <TabsTrigger value="spreadsheet">CCSF Sheets</TabsTrigger>
                    </TabsList>

                    <TabsContent value="document" className="space-y-4 pt-2">
                      {/* Blank Document Selection */}
                      <div className="p-4 border rounded-xl bg-slate-50 flex justify-between items-center">
                        <div>
                          <h4 className="font-bold text-sm text-slate-800">Start Blank Layout</h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Customize orientation before creating.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Select
                            value={newDocOrientation}
                            onValueChange={(val: any) => setNewDocOrientation(val)}
                          >
                            <SelectTrigger className="w-[120px] bg-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="portrait">Portrait</SelectItem>
                              <SelectItem value="landscape">Landscape</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            onClick={() =>
                              createNativeDocMutation.mutate({
                                title: `Blank CCSF Document (${newDocOrientation})`,
                              })
                            }
                            disabled={createNativeDocMutation.isPending}
                          >
                            Create
                          </Button>
                        </div>
                      </div>

                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        CCSF / CPS Institutional Templates
                      </h4>

                      {/* Pre-configured System Templates List */}
                      <div className="grid gap-2.5 max-h-[220px] overflow-y-auto pr-1">
                        {TEMPLATE_LIST.map((template) => (
                          <div
                            key={template.id}
                            className="p-3 border rounded-xl hover:border-primary cursor-pointer transition flex items-center justify-between bg-white"
                            onClick={() =>
                              createNativeDocMutation.mutate({
                                title: template.title,
                                templateId: template.id,
                              })
                            }
                          >
                            <div className="min-w-0 flex-1 pr-4">
                              <h5 className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                                <Layout className="h-3.5 w-3.5 text-institution-navy" />
                                {template.title}
                              </h5>
                              <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">
                                {template.description}
                              </p>
                            </div>
                            <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100 capitalize shrink-0 text-[10px]">
                              {template.pages} Page {template.orientation}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </TabsContent>

                    <TabsContent value="spreadsheet" className="space-y-4 pt-2">
                      {/* Blank Spreadsheet Selection */}
                      <div className="p-4 border rounded-xl bg-slate-50 flex justify-between items-center">
                        <div>
                          <h4 className="font-bold text-sm text-slate-800">Start Blank Workbook</h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Create a blank A-Z multi-tab spreadsheet.
                          </p>
                        </div>
                        <Button
                          size="sm"
                          onClick={() =>
                            createNativeDocMutation.mutate({
                              title: "Blank CCSF Workbook",
                              isSpreadsheet: true,
                            })
                          }
                          disabled={createNativeDocMutation.isPending}
                        >
                          Create Workbook
                        </Button>
                      </div>

                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        CCSF / CPS Spreadsheet Templates
                      </h4>

                      {/* Spreadsheet Templates List */}
                      <div className="grid gap-2.5 max-h-[220px] overflow-y-auto pr-1">
                        {SPREADSHEET_TEMPLATE_LIST.map((template) => (
                          <div
                            key={template.id}
                            className="p-3 border rounded-xl hover:border-primary cursor-pointer transition flex items-center justify-between bg-white"
                            onClick={() =>
                              createNativeDocMutation.mutate({
                                title: template.title,
                                templateId: template.id,
                                isSpreadsheet: true,
                              })
                            }
                          >
                            <div className="min-w-0 flex-1 pr-4">
                              <h5 className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                                {template.title}
                              </h5>
                              <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">
                                {template.description}
                              </p>
                            </div>
                            <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100 capitalize shrink-0 text-[10px]">
                              {template.sheets} Sheet {template.orientation}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </TabsContent>
                  </Tabs>
                </DialogContent>
              </Dialog>

              {/* Upload Dialog */}
              <Dialog>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Upload PDF
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Upload Signed / Legacy PDF</DialogTitle>
                    <DialogDescription>
                      Select an existing PDF document to verify or apply signatures.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 p-12 dark:border-slate-800">
                      {isUploading ? (
                        <div className="flex flex-col items-center gap-2">
                          <Loader2 className="h-8 w-8 animate-spin text-primary" />
                          <p className="text-sm text-slate-500">Uploading...</p>
                        </div>
                      ) : (
                        <>
                          <FileText className="mb-4 h-12 w-12 text-slate-300" />
                          <p className="mb-2 text-sm font-medium">
                            Click to upload or drag and drop
                          </p>
                          <p className="text-xs text-slate-400">PDF, DOCX, XLSX (max. 10MB)</p>
                          <input
                            type="file"
                            className="absolute inset-0 cursor-pointer opacity-0"
                            onChange={handleFileUpload}
                            disabled={isUploading}
                            accept=".pdf,.docx,.xlsx,.xls"
                          />
                        </>
                      )}
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search documents..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Button variant="outline" size="icon">
          <Filter className="h-4 w-4" />
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
          ))}
        </div>
      ) : documents?.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-24 text-center dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-50 dark:bg-slate-800">
            <FileText className="h-8 w-8 text-slate-400" />
          </div>
          <h3 className="text-lg font-medium">No documents found</h3>
          <p className="mt-1 text-slate-500">
            Get started by creating a native document or uploading.
          </p>
        </div>
      ) : view === "table" ? (
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Modified</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {documents?.map((doc) => {
                const isNativeJson = doc.file_type === "application/json";
                const isSpreadsheet = doc.document_kind === "spreadsheet";
                const isNativeDoc = isNativeJson && !isSpreadsheet;
                return (
                  <TableRow key={doc.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            "flex h-8 w-8 items-center justify-center rounded text-white font-bold text-xs",
                            isSpreadsheet
                              ? "bg-emerald-600"
                              : isNativeDoc
                                ? "bg-institution-navy"
                                : "bg-blue-600",
                          )}
                        >
                          {isSpreadsheet ? (
                            <FileSpreadsheet className="h-4 w-4" />
                          ) : isNativeDoc ? (
                            <FileJson className="h-4 w-4" />
                          ) : (
                            <FileText className="h-4 w-4" />
                          )}
                        </div>
                        {doc.title}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs font-semibold text-slate-500 uppercase">
                        {isSpreadsheet
                          ? "Spreadsheet"
                          : isNativeDoc
                            ? "Native Document"
                            : "Uploaded PDF"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
                          doc.document_status === "signed"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400"
                            : doc.document_status === "draft"
                              ? "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400"
                              : "bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400",
                        )}
                      >
                        {doc.document_status.charAt(0).toUpperCase() + doc.document_status.slice(1)}
                      </span>
                    </TableCell>
                    <TableCell className="text-slate-500">
                      {format(new Date(doc.updated_at), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem asChild>
                            <Link
                              to="/dashboard/documents/$documentId"
                              params={{ documentId: doc.id }}
                            >
                              <ExternalLink className="mr-2 h-4 w-4" />
                              Open
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-red-600 focus:text-red-600"
                            disabled={isReadOnly}
                            onClick={() => deleteMutation.mutate(doc.id)}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
          {documents?.map((doc) => {
            const isNativeJson = doc.file_type === "application/json";
            const isSpreadsheet = doc.document_kind === "spreadsheet";
            const isNativeDoc = isNativeJson && !isSpreadsheet;
            return (
              <Card key={doc.id} className="group overflow-hidden bg-white">
                <CardContent className="p-0">
                  <Link to="/dashboard/documents/$documentId" params={{ documentId: doc.id }}>
                    <div
                      className={cn(
                        "flex h-32 items-center justify-center transition",
                        isSpreadsheet
                          ? "bg-emerald-50/30 text-emerald-600 hover:bg-emerald-50/50"
                          : isNativeDoc
                            ? "bg-slate-50 text-institution-navy hover:bg-slate-100"
                            : "bg-blue-50/20 text-blue-600 hover:bg-blue-50/50",
                      )}
                    >
                      {isSpreadsheet ? (
                        <FileSpreadsheet className="h-12 w-12 transition-transform group-hover:scale-110" />
                      ) : isNativeDoc ? (
                        <FileJson className="h-12 w-12 transition-transform group-hover:scale-110" />
                      ) : (
                        <FileText className="h-12 w-12 transition-transform group-hover:scale-110" />
                      )}
                    </div>
                  </Link>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to="/dashboard/documents/$documentId"
                        params={{ documentId: doc.id }}
                        className="flex-1 truncate"
                      >
                        <p className="truncate text-sm font-bold text-slate-800">{doc.title}</p>
                        <p className="text-[10px] text-slate-400 uppercase font-semibold mt-0.5">
                          {isSpreadsheet
                            ? "Sheets Workbook"
                            : isNativeDoc
                              ? "Native Designer"
                              : "Legacy PDF"}
                        </p>
                      </Link>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            disabled={isReadOnly}
                            onClick={() => deleteMutation.mutate(doc.id)}
                          >
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
