import { StructuredDocument } from "../schema";
import { operatingStructureTemplate } from "./operating-structure";
import { weeklyActivityReportTemplate } from "./weekly-activity-report";
import { safetyOrientationTemplate } from "./safety-orientation";
import { campusMapTemplate } from "./campus-map";

export const SYSTEM_TEMPLATES: Record<string, StructuredDocument> = {
  "ccsf-crime-prevention-operating-structure": operatingStructureTemplate,
  "ccsf-weekly-activity-report": weeklyActivityReportTemplate,
  "cps-student-safety-orientation": safetyOrientationTemplate,
  "pretoria-campus-map": campusMapTemplate,
};

export const TEMPLATE_LIST = [
  {
    id: "ccsf-crime-prevention-operating-structure",
    title: "CCSF Crime Prevention Operating Structure",
    description:
      "Official 5-page portrait document structure containing Cover Page, Mandate, RACI Matrix, Escalation Workflow, and sign-offs.",
    orientation: "portrait",
    pages: 5,
    logoType: "CCSF",
  },
  {
    id: "ccsf-weekly-activity-report",
    title: "CCSF Weekly Activity Report",
    description:
      "Official 5-page portrait document summarizing shifts, systems alarms triggers, joint operations, and patrol milestones.",
    orientation: "portrait",
    pages: 5,
    logoType: "ALL",
  },
  {
    id: "cps-student-safety-orientation",
    title: "CPS Student Safety Orientation",
    description:
      "10-page landscape orientation safety guide. Includes cards, warning notifications, contacts, and workflow charts.",
    orientation: "landscape",
    pages: 10,
    logoType: "CPS",
  },
  {
    id: "pretoria-campus-map",
    title: "Pretoria Campus Map",
    description:
      "Landscape oriented map outline with annotated coordinate pins, road links, and indexed building legends.",
    orientation: "landscape",
    pages: 1,
    logoType: "ALL",
  },
];
