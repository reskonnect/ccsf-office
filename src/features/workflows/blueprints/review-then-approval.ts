import { WorkflowBlueprint } from "./types";

export const reviewThenApprovalBlueprint: WorkflowBlueprint = {
  id: "blueprint-review-then-approval",
  name: "Review Then Approval",
  description:
    "A two-stage workflow featuring an initial editorial review followed by a formal approval.",
  steps: [
    {
      step_order: 1,
      name: "Editorial Review",
      description: "Verify formatting, readability, and initial validation.",
      step_type: "review",
      assignment_mode: "workspace_role",
      assigned_workspace_role: "member",
      required_decisions: 1,
      allow_changes: true,
      allow_reject: false,
      due_in_hours: 24,
    },
    {
      step_order: 2,
      name: "Formal Approval",
      description: "Final authorization from the workspace administrator.",
      step_type: "approval",
      assignment_mode: "workspace_role",
      assigned_workspace_role: "admin",
      required_decisions: 1,
      allow_changes: true,
      allow_reject: true,
      due_in_hours: 48,
    },
  ],
};
