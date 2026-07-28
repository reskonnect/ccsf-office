import { WorkflowBlueprint } from "./types";

export const formalCcsfProtocolBlueprint: WorkflowBlueprint = {
  id: "blueprint-formal-ccsf-protocol",
  name: "Formal CCSF Document Protocol",
  description:
    "Official multi-stage CCSF review and approval protocol mapping editors, reviewers, and Director sign-off.",
  steps: [
    {
      step_order: 1,
      name: "Editorial Revision",
      description: "Review spelling, structure, formatting guidelines, and policy checks.",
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
      name: "Campus Protection Services Review",
      description: "Review security protocols, campus map boundaries, and risk compliance logs.",
      step_type: "review",
      assignment_mode: "workspace_role",
      assigned_workspace_role: "admin",
      required_decisions: 1,
      allow_changes: true,
      allow_reject: true,
      due_in_hours: 48,
    },
    {
      step_order: 3,
      name: "Director Sign-off",
      description: "Final approval and flattening of administrative sign-offs by the Director.",
      step_type: "approval",
      assignment_mode: "workspace_role",
      assigned_workspace_role: "owner",
      required_decisions: 1,
      allow_changes: false,
      allow_reject: true,
      due_in_hours: 72,
    },
  ],
};
