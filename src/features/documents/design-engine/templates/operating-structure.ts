import { StructuredDocument } from "../schema";

export const operatingStructureTemplate: StructuredDocument = {
  id: "ccsf-crime-prevention-operating-structure",
  title: "CCSF Crime Prevention Operating Structure",
  orientation: "portrait",
  pageSize: "A4",
  theme: {
    primaryColor: "#003B7A",
    secondaryColor: "#C8102E",
    fontFamily: "Arial",
  },
  pages: [
    // Page 1: Cover Page
    {
      id: "page-1",
      size: "A4",
      orientation: "portrait",
      settings: { theme: "navy_accent" },
      header: { showLogo: true, logoType: "CCSF_MARK" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "center",
        footerText: "TUT Community Campus Safety Forum · Public Copy",
      },
      blocks: [
        {
          id: "p1-b1",
          type: "logo",
          properties: { logoType: "CCSF", height: 70 },
          style: { alignment: "center", marginTop: 40, marginBottom: 40 },
        },
        {
          id: "p1-b2",
          type: "title",
          content: "CRIME PREVENTION OPERATING STRUCTURE",
          style: { alignment: "center", textColor: "#003B7A", marginTop: 20 },
        },
        {
          id: "p1-b3",
          type: "divider",
          properties: { color: "gold", thickness: "h-[3px]" },
          style: { marginTop: 15, marginBottom: 15 },
        },
        {
          id: "p1-b4",
          type: "subtitle",
          content:
            "Coordinated Security Framework and Safety Protocols for Tshwane University of Technology",
          style: { alignment: "center", textColor: "#64748B" },
        },
        {
          id: "p1-b5",
          type: "spacer",
          properties: { height: 120 },
        },
        {
          id: "p1-b6",
          type: "callout",
          content:
            "This document establishes the official operational boundaries, communication escalations, and command structure of the Community Campus Safety Forum.",
          properties: { type: "primary" },
        },
        {
          id: "p1-b7",
          type: "spacer",
          properties: { height: 60 },
        },
        {
          id: "p1-b8",
          type: "paragraph",
          content: "Date: August 2026\nVersion: 2.1.0\nStatus: Approved Framework",
          style: { alignment: "center" },
        },
      ],
    },
    // Page 2: Mandate and Operating Boundary
    {
      id: "page-2",
      size: "A4",
      orientation: "portrait",
      settings: { theme: "standard" },
      header: { showLogo: true, logoType: "ALL" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "right",
        footerText: "CCSF Operating Structure",
      },
      blocks: [
        {
          id: "p2-b1",
          type: "heading",
          content: "1. Mandate & Scope of Operations",
        },
        {
          id: "p2-b2",
          type: "paragraph",
          content:
            "Under the joint resolution of the Tshwane University of Technology (TUT) Management and the Community Campus Safety Forum (CCSF), this framework defines the joint enforcement operations designed to safeguard campus perimeters, academic blocks, student residences, and immediate transport corridors.",
        },
        {
          id: "p2-b3",
          type: "divider",
          properties: { color: "red", thickness: "h-[1px]" },
        },
        {
          id: "p2-b4",
          type: "heading",
          content: "1.1 Operational Boundaries",
        },
        {
          id: "p2-b5",
          type: "paragraph",
          content:
            "The boundary covers a 1.5km patrol radius extending outwards from the Pretoria Central Campus gates. Security elements focus on: crime hot-spots, public boarding zones, and student walk-paths.",
        },
        {
          id: "p2-b6",
          type: "card_grid",
          properties: {
            columns: 3,
            cards: [
              {
                title: "Inner Perimeter",
                content: "TUT owned facilities, laboratories, and administrative centers.",
                icon: "Shield",
              },
              {
                title: "Outer Perimeter",
                content: "Transit corridors, walkways, and private accredited housing blocks.",
                icon: "MapPin",
              },
              {
                title: "Joint Patrol Zone",
                content: "Liaison area coordinated with South African Police Service (SAPS).",
                icon: "Users",
              },
            ],
          },
        },
      ],
    },
    // Page 3: Responsibility Matrix
    {
      id: "page-3",
      size: "A4",
      orientation: "portrait",
      settings: { theme: "standard" },
      header: { showLogo: true, logoType: "CCSF" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "right",
        footerText: "CCSF Operating Structure",
      },
      blocks: [
        {
          id: "p3-b1",
          type: "heading",
          content: "2. Responsibility & Delegation Matrix (RACI)",
        },
        {
          id: "p3-b2",
          type: "paragraph",
          content:
            "A RACI matrix to govern operations and clearly delineate security roles between CCSF administrators, Campus Protection Services (CPS) officers, and institutional executives.",
        },
        {
          id: "p3-b3",
          type: "responsibility_matrix",
          properties: {
            roles: ["TUT Executive", "CCSF Admin", "CPS Officers", "Student Reps"],
            tasks: [
              {
                name: "Strategic Direction & Funding",
                roles: ["Accountable", "Consulted", "Informed", "Consulted"],
              },
              {
                name: "Daily Perimeter Patrols",
                roles: ["Informed", "Accountable", "Responsible", "Consulted"],
              },
              {
                name: "Emergency Crisis Dispatch",
                roles: ["Consulted", "Accountable", "Responsible", "Informed"],
              },
              {
                name: "Community Safety Audits",
                roles: ["Responsible", "Responsible", "Consulted", "Responsible"],
              },
            ],
          },
        },
        {
          id: "p3-b4",
          type: "spacer",
          properties: { height: 20 },
        },
        {
          id: "p3-b5",
          type: "takeaway",
          content:
            "KEY RULE: All physical patrols must be initiated, authorized, and audited via the CCSF digital platform to log active officer GPS locations.",
        },
      ],
    },
    // Page 4: Escalation Workflow
    {
      id: "page-4",
      size: "A4",
      orientation: "portrait",
      settings: { theme: "standard" },
      header: { showLogo: true, logoType: "CPS" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "right",
        footerText: "CCSF Operating Structure",
      },
      blocks: [
        {
          id: "p4-b1",
          type: "heading",
          content: "3. Escalation & Response Workflow",
        },
        {
          id: "p4-b2",
          type: "paragraph",
          content:
            "When a security alarm or critical breach event is triggered, teams must adhere to the three-tiered escalation standard below without exception.",
        },
        {
          id: "p4-b3",
          type: "workflow",
          properties: {
            steps: [
              {
                label: "Level 1: Local Alert",
                description:
                  "Breach triggered or reported. Local dispatch logs event and monitors live feeds.",
              },
              {
                label: "Level 2: Mobilization",
                description:
                  "CPS response crew dispatched. Nearby student blocks placed on perimeter containment alert.",
              },
              {
                label: "Level 3: Joint Command",
                description:
                  "Severe threat. SAPS notified, and CCSF leadership establishes crisis control room.",
              },
            ],
          },
        },
        {
          id: "p4-b4",
          type: "spacer",
          properties: { height: 20 },
        },
        {
          id: "p4-b5",
          type: "warning",
          content:
            "CRITICAL NOTIFICATION: Under no circumstances should individual security guards attempt arrests beyond physical university property without tactical CCSF coordination.",
        },
      ],
    },
    // Page 5: Finance and Rollout Controls
    {
      id: "page-5",
      size: "A4",
      orientation: "portrait",
      settings: { theme: "standard" },
      header: { showLogo: true, logoType: "ALL" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "right",
        footerText: "CCSF Operating Structure",
      },
      blocks: [
        {
          id: "p5-b1",
          type: "heading",
          content: "4. Rollout Schedule & Resource Controls",
        },
        {
          id: "p5-b2",
          type: "paragraph",
          content:
            "The operational rollout spans 3 physical phases to ensure all student marshals and campus protective services are fully aligned on tool usage and reporting routes.",
        },
        {
          id: "p5-b3",
          type: "table",
          properties: {
            headers: ["Phase", "Activity / Milestones", "Responsible Partner", "Target Date"],
            rows: [
              ["Phase 1", "Hardware Setup & Radio Link", "TUT Telecomms", "Completed"],
              ["Phase 2", "Platform Training & Digital Logging", "CCSF Admin", "August 2026"],
              ["Phase 3", "Full Live Operations & Patrol Sync", "Joint Command", "October 2026"],
            ],
          },
        },
        {
          id: "p5-b4",
          type: "spacer",
          properties: { height: 24 },
        },
        {
          id: "p5-b5",
          type: "heading",
          content: "4.1 Approvals & Executive Sign-off",
        },
        {
          id: "p5-b6",
          type: "signature_block",
          properties: {
            signees: [
              {
                name: "TUT Vice-Chancellor representative",
                role: "Executive Approver",
                date: "2026-08-01",
                signed: false,
              },
              {
                name: "Director of Public Safety",
                role: "Joint Verifier",
                date: "2026-08-01",
                signed: false,
              },
            ],
          },
        },
      ],
    },
  ],
};
