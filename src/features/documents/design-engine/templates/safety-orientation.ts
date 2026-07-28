import { StructuredDocument } from "../schema";

export const safetyOrientationTemplate: StructuredDocument = {
  id: "cps-student-safety-orientation",
  title: "CPS Student Safety Orientation",
  orientation: "landscape",
  pageSize: "A4",
  theme: {
    primaryColor: "#003B7A",
    secondaryColor: "#C8102E",
    fontFamily: "Arial",
  },
  pages: [
    // Page 1: Cover Image & Title
    {
      id: "page-1",
      size: "A4",
      orientation: "landscape",
      settings: { theme: "navy_accent" },
      header: { showLogo: true, logoType: "ALL" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "center",
        footerText: "CPS Student Safety Orientation · TUT Pretoria",
      },
      blocks: [
        {
          id: "p1-b1",
          type: "title",
          content: "STUDENT SAFETY & ORIENTATION GUIDE",
          style: { alignment: "center", textColor: "#FFFFFF" },
        },
        {
          id: "p1-b2",
          type: "subtitle",
          content:
            "Pretoria Campus Protection Services (CPS) & CCSF Coordinated Onboarding Program",
          style: { alignment: "center" },
        },
        {
          id: "p1-b3",
          type: "divider",
          properties: { color: "gold", thickness: "h-[3px]" },
        },
        {
          id: "p1-b4",
          type: "image",
          properties: {
            url: "",
            caption: "Tshwane University of Technology Pretoria Main Entrance",
            focalX: 50,
            focalY: 50,
          },
        },
      ],
    },
    // Page 2: Welcome and Introduction Cards
    {
      id: "page-2",
      size: "A4",
      orientation: "landscape",
      settings: { theme: "standard" },
      header: { showLogo: true, logoType: "CPS" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "right",
        footerText: "Student Safety Orientation",
      },
      blocks: [
        {
          id: "p2-b1",
          type: "heading",
          content: "Welcome from Campus Protection Services",
        },
        {
          id: "p2-b2",
          type: "paragraph",
          content:
            "Your safety is our top priority. CPS partners with the CCSF and student leaders to provide round-the-clock safety patrols, lighting installations, and immediate response dispatch on Pretoria campus.",
        },
        {
          id: "p2-b3",
          type: "card_grid",
          properties: {
            columns: 3,
            cards: [
              {
                title: "24/7 Control Room",
                content:
                  "Manned continuously with video camera linkage across administrative, residence and perimeter blocks.",
                icon: "Shield",
              },
              {
                title: "Rapid Patrol Crews",
                content:
                  "Mobile vehicle, motorbike, and canine patrols executing routine high-frequency checks.",
                icon: "MapPin",
              },
              {
                title: "Student Marshals",
                content:
                  "Safety ambassadors assisting in light-level reports, escort walks and safety drills.",
                icon: "Users",
              },
            ],
          },
        },
      ],
    },
    // Page 3: Important Safety Topics
    {
      id: "page-3",
      size: "A4",
      orientation: "landscape",
      settings: { theme: "standard" },
      header: { showLogo: true, logoType: "CCSF" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "right",
        footerText: "Student Safety Orientation",
      },
      blocks: [
        {
          id: "p3-b1",
          type: "heading",
          content: "Core Safety Guidelines & Perimeter Awareness",
        },
        {
          id: "p3-b2",
          type: "bullet_list",
          content:
            "Always stay within lit walk-paths when traveling late between library and student residences.\nNever display high-value electronic items or currency near campus boundary gates.\nUse the 'CCSF Mobile App' to signal for escort support before leaving campus after 20:00.\nReport damaged perimeter fencing or faulty streetlamps directly to student marshals or the control room.",
        },
        {
          id: "p3-b3",
          type: "spacer",
          properties: { height: 20 },
        },
        {
          id: "p3-b4",
          type: "warning",
          content:
            "BE ALERT: The outer perimeter near transport points has experienced opportunistic muggings in past semesters. Walk in groups whenever practical.",
        },
      ],
    },
    // Page 4: Emergency Hotline Grid
    {
      id: "page-4",
      size: "A4",
      orientation: "landscape",
      settings: { theme: "standard" },
      header: { showLogo: true, logoType: "ALL" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "right",
        footerText: "Student Safety Orientation",
      },
      blocks: [
        {
          id: "p4-b1",
          type: "heading",
          content: "Pretoria Campus Emergency Contacts",
        },
        {
          id: "p4-b2",
          type: "paragraph",
          content:
            "Program these institutional emergency hotline numbers directly into your mobile phone for immediate assistance.",
        },
        {
          id: "p4-b3",
          type: "contact_hotline_grid",
          properties: {
            contacts: [
              { label: "CPS Central Command Desk", phone: "+27 12 382 5911" },
              { label: "Soshanguve Campus Emergency", phone: "+27 12 382 9111" },
              { label: "CCSF Lead Escalations", phone: "0800 112 443" },
              { label: "SAPS Pretoria Central", phone: "10111 / +27 12 352 4000" },
            ],
          },
        },
      ],
    },
    // Page 5: CCSF App Workflow
    {
      id: "page-5",
      size: "A4",
      orientation: "landscape",
      settings: { theme: "standard" },
      header: { showLogo: true, logoType: "CCSF_MARK" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "right",
        footerText: "Student Safety Orientation",
      },
      blocks: [
        {
          id: "p5-b1",
          type: "heading",
          content: "How the CCSF Coordinated Mobile App Safeguards You",
        },
        {
          id: "p5-b2",
          type: "paragraph",
          content:
            "Whenever you feel unsafe, opening the app allows you to link directly to our control center and map tools.",
        },
        {
          id: "p5-b3",
          type: "process_step",
          properties: {
            steps: ["Open App", "Press Panic Alarm", "Location Sent to GPS", "Crews Dispatched"],
            activeStep: 2,
          },
        },
      ],
    },
    // Page 6: Reporting Guidelines
    {
      id: "page-6",
      size: "A4",
      orientation: "landscape",
      settings: { theme: "standard" },
      header: { showLogo: true, logoType: "CCSF" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "right",
        footerText: "Student Safety Orientation",
      },
      blocks: [
        {
          id: "p6-b1",
          type: "heading",
          content: "What and How to Report",
        },
        {
          id: "p6-b2",
          type: "paragraph",
          content:
            "Clear and timely reporting helps protect the entire community. In case of an incident, try to supply the following details: exact location, description of individuals, and direction of travel if they left.",
        },
        {
          id: "p6-b3",
          type: "table",
          properties: {
            headers: [
              "Incident Category",
              "Priority Status",
              "Reporting Route",
              "First Responder Action",
            ],
            rows: [
              [
                "Physical threat or assault",
                "URGENT",
                "Panic button / CPS call",
                "Immediate tactical dispatch",
              ],
              [
                "Theft or property damage",
                "HIGH",
                "App reporting form",
                "Investigator dispatched in 15 mins",
              ],
              [
                "Suspicious persons",
                "MEDIUM",
                "Student marshal chat",
                "Nearest guard redirected to query",
              ],
              [
                "Defective streetlamp / gates",
                "LOW",
                "App Maintenance tab",
                "Forwarded to campus facilities daily",
              ],
            ],
          },
        },
      ],
    },
    // Page 7: Late-Night Study Safety
    {
      id: "page-7",
      size: "A4",
      orientation: "landscape",
      settings: { theme: "standard" },
      header: { showLogo: true, logoType: "CPS" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "right",
        footerText: "Student Safety Orientation",
      },
      blocks: [
        {
          id: "p7-b1",
          type: "heading",
          content: "Library & Laboratory Escort Program",
        },
        {
          id: "p7-b2",
          type: "paragraph",
          content:
            "Staying up late for tests? Our escort program ensures you do not have to walk home alone. Safe-Walk groups leave the library entrance on the hour, every hour between 20:00 and 04:00.",
        },
        {
          id: "p7-b3",
          type: "card_grid",
          properties: {
            columns: 2,
            cards: [
              {
                title: "Standard Hourly Walk",
                content:
                  "No booking needed. Meet at the library steps. Led by 2 accredited student marshals with high-visibility jackets and radio links.",
                icon: "Users",
              },
              {
                title: "Solo Escort Requests",
                content:
                  "Requested via app with 15 mins lead time. A CPS mobile vehicle or marshal will be allocated to walk you to accreditation blocks.",
                icon: "Shield",
              },
            ],
          },
        },
      ],
    },
    // Page 8: Residence Safety Rules
    {
      id: "page-8",
      size: "A4",
      orientation: "landscape",
      settings: { theme: "standard" },
      header: { showLogo: true, logoType: "ALL" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "right",
        footerText: "Student Safety Orientation",
      },
      blocks: [
        {
          id: "p8-b1",
          type: "heading",
          content: "Residence Block Safety Procedures",
        },
        {
          id: "p8-b2",
          type: "paragraph",
          content:
            "Student residences are access-controlled blocks. Please cooperate with the security team and student leaders at check-in points.",
        },
        {
          id: "p8-b3",
          type: "bullet_list",
          content:
            "Never prop open card-access doors for friends or visitors. Tailgating is a primary source of residence thefts.\nAll guests must be registered at the security desk and leave by the official curfew hour (23:00).\nReport any unauthorized or suspicious guests lingering in the stairwells directly to block marshals.",
        },
      ],
    },
    // Page 9: Transport Points and Security
    {
      id: "page-9",
      size: "A4",
      orientation: "landscape",
      settings: { theme: "standard" },
      header: { showLogo: true, logoType: "CCSF_MARK" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "right",
        footerText: "Student Safety Orientation",
      },
      blocks: [
        {
          id: "p9-b1",
          type: "heading",
          content: "Accredited Transport Points",
        },
        {
          id: "p9-b2",
          type: "paragraph",
          content:
            "When entering or exiting campus by bus or local minibus taxis, please use the designated CCSF Safe Zones located at the Main Gate and Soshanguve bus link terminal.",
        },
        {
          id: "p9-b3",
          type: "takeaway",
          content:
            "TIPS: CCSF zones feature live camera monitoring and bright LED floodlights. Avoid boarding unmarked vehicles outside accredited safe boundaries.",
        },
      ],
    },
    // Page 10: Final Summary and Onboarding Form
    {
      id: "page-10",
      size: "A4",
      orientation: "landscape",
      settings: { theme: "standard" },
      header: { showLogo: true, logoType: "ALL" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "right",
        footerText: "Student Safety Orientation",
      },
      blocks: [
        {
          id: "p10-b1",
          type: "heading",
          content: "Final Summary and Onboarding Check",
        },
        {
          id: "p10-b2",
          type: "paragraph",
          content:
            "Welcome to our university community. By adhering to these simple guidelines, reporting threats, and installing the app, you contribute directly to making TUT safer.",
        },
        {
          id: "p10-b3",
          type: "signature_block",
          properties: {
            signees: [
              {
                name: "Student Acknowledgment",
                role: "Resident / Commuter",
                date: "2026-08-01",
                signed: false,
              },
              {
                name: "CPS Onboarding Team representative",
                role: "Verifier",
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
