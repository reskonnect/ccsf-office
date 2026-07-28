import { WorkflowBlueprint } from "./types";

export const multiReviewerQuorumBlueprint: WorkflowBlueprint = {
  id: "blueprint-multi-reviewer-quorum",
  name: "Multi-Reviewer Quorum",
  description: "Enforces a required quorum (e.g. 2 of 5 members) to agree and approve the stage.",
  steps: [
    {
      step_order: 1,
      name: "Quorum Review",
      description:
        "Gather feedback and reviews from the designated panel. Requires multiple decisions.",
      step_type: "review",
      assignment_mode: "workspace_role",
      assigned_workspace_role: "member",
      required_decisions: 2,
      allow_changes: true,
      allow_reject: false,
      due_in_hours: 48,
    },
    {
      step_order: 2,
      name: "Final Executive Approval",
      description: "Final approval step following the quorum consensus.",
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
