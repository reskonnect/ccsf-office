import { WorkflowBlueprint } from "./types";

export const distributionAcknowledgementBlueprint: WorkflowBlueprint = {
  id: "blueprint-distribution-acknowledgement",
  name: "Distribution Acknowledgement",
  description: "Distribute a document or observation register for team acknowledgement.",
  steps: [
    {
      step_order: 1,
      name: "Team Acknowledgement",
      description:
        "Acknowledge receipt and review of the shared document and security observances.",
      step_type: "acknowledgement",
      assignment_mode: "workspace_role",
      assigned_workspace_role: "member",
      required_decisions: 1,
      allow_changes: false,
      allow_reject: false,
      due_in_hours: 48,
    },
  ],
};
