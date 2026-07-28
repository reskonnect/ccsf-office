import { quickApprovalBlueprint } from "./quick-approval";
import { reviewThenApprovalBlueprint } from "./review-then-approval";
import { formalCcsfProtocolBlueprint } from "./formal-ccsf-protocol";
import { multiReviewerQuorumBlueprint } from "./multi-reviewer-quorum";
import { distributionAcknowledgementBlueprint } from "./distribution-acknowledgement";
import { WorkflowBlueprint } from "./types";

export * from "./types";

export const SYSTEM_BLUEPRINTS: WorkflowBlueprint[] = [
  quickApprovalBlueprint,
  reviewThenApprovalBlueprint,
  formalCcsfProtocolBlueprint,
  multiReviewerQuorumBlueprint,
  distributionAcknowledgementBlueprint,
];
