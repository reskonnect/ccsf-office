import { StructuredDocument } from "../schema";

export const weeklyActivityReportTemplate: StructuredDocument = {
  id: "ccsf-weekly-activity-report",
  title: "CCSF Weekly Activity Report",
  orientation: "portrait",
  pageSize: "A4",
  theme: {
    primaryColor: "#C8102E",
    secondaryColor: "#003B7A",
    fontFamily: "Arial",
  },
  pages: [
    // Page 1: Cover Page
    {
      id: "page-1",
      size: "A4",
      orientation: "portrait",
      settings: { theme: "navy_accent" },
      header: { showLogo: true, logoType: "ALL" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "center",
        footerText: "Weekly Activity Log · CCSF Confidential",
      },
      blocks: [
        {
          id: "p1-b1",
          type: "logo",
          properties: { logoType: "CCSF", height: 60 },
          style: { alignment: "center", marginTop: 20 },
        },
        {
          id: "p1-b2",
          type: "title",
          content: "CCSF WEEKLY ACTIVITY REPORT",
          style: { alignment: "center", textColor: "#C8102E", marginTop: 30 },
        },
        {
          id: "p1-b3",
          type: "subtitle",
          content:
            "Comprehensive Weekly Safety Operations, Incident Response Logs & Joint Command Patrols",
          style: { alignment: "center" },
        },
        {
          id: "p1-b4",
          type: "spacer",
          properties: { height: 100 },
        },
        {
          id: "p1-b5",
          type: "card",
          properties: { title: "Reporting Period", icon: "CalendarRange", borderColor: "red" },
          content:
            "Log Week: 31\nStartDate: 2026-07-27\nEndDate: 2026-08-02\nActive Workspace: Pretoria Campus",
        },
        {
          id: "p1-b6",
          type: "spacer",
          properties: { height: 40 },
        },
        {
          id: "p1-b7",
          type: "paragraph",
          content: "Compiled by: CCSF Platform Automated Log Server\nApproved by: Lead Controller",
          style: { alignment: "center" },
        },
      ],
    },
    // Page 2: Internal Operations
    {
      id: "page-2",
      size: "A4",
      orientation: "portrait",
      settings: { theme: "standard" },
      header: { showLogo: true, logoType: "CCSF" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "right",
        footerText: "CCSF Weekly Log - Page 2",
      },
      blocks: [
        {
          id: "p2-b1",
          type: "heading",
          content: "1. Internal Operations & Staffing Logs",
        },
        {
          id: "p2-b2",
          type: "paragraph",
          content:
            "During the logging week, our operators maintained a 24/7 watch inside the CCSF Command Centre. Joint patrols were executed across three operational shifts: Morning (06:00 - 14:00), Afternoon (14:00 - 22:00), and Night (22:00 - 06:00).",
        },
        {
          id: "p2-b3",
          type: "table",
          properties: {
            headers: [
              "Shift ID",
              "Personnel Logged",
              "Vehicles Active",
              "Total Patrol km",
              "Incidents Checked",
            ],
            rows: [
              ["Morning (AM)", "12 Patrol Officers", "2 Vehicles", "42 km", "01 Events"],
              ["Afternoon (PM)", "15 Patrol Officers", "3 Vehicles", "68 km", "03 Events"],
              ["Night (NIGHT)", "10 Patrol Officers", "2 Vehicles", "35 km", "02 Events"],
            ],
          },
        },
        {
          id: "p2-b4",
          type: "spacer",
          properties: { height: 15 },
        },
        {
          id: "p2-b5",
          type: "callout",
          content:
            "No vehicle maintenance issues or personnel shortfalls were logged during the reporting cycle.",
          properties: { type: "info" },
        },
      ],
    },
    // Page 3: Activation Detail
    {
      id: "page-3",
      size: "A4",
      orientation: "portrait",
      settings: { theme: "standard" },
      header: { showLogo: true, logoType: "CPS" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "right",
        footerText: "CCSF Weekly Log - Page 3",
      },
      blocks: [
        {
          id: "p3-b1",
          type: "heading",
          content: "2. Incident Response & System Activation Detail",
        },
        {
          id: "p3-b2",
          type: "paragraph",
          content:
            "Below is the chronological breakdown of active alarms, emergency distress triggers, and mobile-app reports logged on Pretoria campus.",
        },
        {
          id: "p3-b3",
          type: "timeline",
          properties: {
            items: [
              {
                time: "Jul 28, 14:30",
                title: "App Alarm Triggered",
                desc: "Student triggered app alarm near Residence Block C. Officers arrived within 4 mins. Resolved as panic button misfire.",
              },
              {
                time: "Jul 30, 21:15",
                title: "Suspicious Vehicle",
                desc: "Sighted near Gate 2. Vehicle license checked and logged. Vehicle requested to clear the perimeter.",
              },
              {
                time: "Aug 01, 02:40",
                title: "Fence Boundary Breach Attempt",
                desc: "A suspicious activity sighted at North perimeter fence. Response officers dispatched; suspect fled on foot before entry.",
              },
            ],
          },
        },
      ],
    },
    // Page 4: Collaboration Detail (with editable photo placeholder)
    {
      id: "page-4",
      size: "A4",
      orientation: "portrait",
      settings: { theme: "standard" },
      header: { showLogo: true, logoType: "ALL" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "right",
        footerText: "CCSF Weekly Log - Page 4",
      },
      blocks: [
        {
          id: "p4-b1",
          type: "heading",
          content: "3. Collaboration & Joint Stakeholder Operations",
        },
        {
          id: "p4-b2",
          type: "paragraph",
          content:
            "CCSF leads weekly joint audits with Campus Protection Services (CPS) management, student body safety representatives, and accredited local housing community wardens.",
        },
        {
          id: "p4-b3",
          type: "editable_photo_placeholder",
          properties: {
            label: "Upload Joint Operations / Stakeholder Meeting Photo",
            aspectRatio: "16/9",
          },
        },
        {
          id: "p4-b4",
          type: "spacer",
          properties: { height: 15 },
        },
        {
          id: "p4-b5",
          type: "quote",
          properties: { author: "Col. M. Mthembu, Head of CPS Pretoria" },
          content:
            "The real-time data flow from the CCSF panel has allowed CPS patrols to anticipate perimeter threats and allocate resources efficiently.",
        },
      ],
    },
    // Page 5: Community-Service Detail
    {
      id: "page-5",
      size: "A4",
      orientation: "portrait",
      settings: { theme: "standard" },
      header: { showLogo: true, logoType: "CCSF_MARK" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "right",
        footerText: "CCSF Weekly Log - Page 5",
      },
      blocks: [
        {
          id: "p5-b1",
          type: "heading",
          content: "4. Community Services & Support Outreach Logs",
        },
        {
          id: "p5-b2",
          type: "paragraph",
          content:
            "Aside from tactical security response, our platform coordinates late-night safe escort walks and medical assistance dispatches for campus residents.",
        },
        {
          id: "p5-b3",
          type: "card_grid",
          properties: {
            columns: 2,
            cards: [
              {
                title: "Safe Walk Escorts",
                content:
                  "42 students safely escorted from the library/labs to their residences after midnight hours.",
                icon: "Shield",
              },
              {
                title: "Medical Assist dispatches",
                content:
                  "3 cases logged and successfully handed over to Pretoria Campus ambulance crew.",
                icon: "Phone",
              },
            ],
          },
        },
        {
          id: "p5-b4",
          type: "spacer",
          properties: { height: 30 },
        },
        {
          id: "p5-b5",
          type: "heading",
          content: "4.1 Log Verification",
        },
        {
          id: "p5-b6",
          type: "signature_block",
          properties: {
            signees: [
              {
                name: "Compiled: On-duty Dispatch Officer",
                role: "Logger",
                date: "2026-08-02",
                signed: false,
              },
              {
                name: "Approved: CCSF Operations Admin",
                role: "Verifier",
                date: "2026-08-02",
                signed: false,
              },
            ],
          },
        },
      ],
    },
  ],
};
