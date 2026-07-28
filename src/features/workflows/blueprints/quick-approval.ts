import { WorkflowBlueprint } from "./types";

export const quickApprovalBlueprint: WorkflowBlueprint = {
  id: "blueprint-quick-approval",
  name: "Quick Approval",
  description: "A single approval step mapped to a designated reviewer or authority.",
  steps: [
    {
      step_order: 1,
      name: "Authority Approval",
      description: "Approve or decline this workspace asset.",
      step_type: "approval",
      assignment_mode: "workspace_role",
      assigned_workspace_role: "admin",
      required_decisions: 1,
      allow_changes: true,
      allow_reject: true,
      due_in_hours: 24,
    },
  ],
};
