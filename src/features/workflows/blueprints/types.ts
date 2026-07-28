import { Database } from "@/integrations/supabase/types";

export type WorkflowStepType = "review" | "approval" | "acknowledgement";
export type WorkflowAssignmentMode =
  | "user"
  | "workspace_role"
  | "document_creator"
  | "workflow_starter";

export interface WorkflowBlueprintStep {
  step_order: number;
  name: string;
  description: string;
  step_type: WorkflowStepType;
  assignment_mode: WorkflowAssignmentMode;
  assigned_user_id?: string | null;
  assigned_workspace_role?: Database["public"]["Enums"]["workspace_role"] | null;
  required_decisions: number;
  allow_changes: boolean;
  allow_reject: boolean;
  due_in_hours?: number | null;
}

export interface WorkflowBlueprint {
  id: string;
  name: string;
  description: string;
  steps: WorkflowBlueprintStep[];
}
