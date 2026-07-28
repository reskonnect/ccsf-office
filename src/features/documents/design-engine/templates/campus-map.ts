import { StructuredDocument } from "../schema";

export const campusMapTemplate: StructuredDocument = {
  id: "pretoria-campus-map",
  title: "Pretoria Campus Map",
  orientation: "landscape",
  pageSize: "A4",
  theme: {
    primaryColor: "#003B7A",
    secondaryColor: "#FFB300",
    fontFamily: "Arial",
  },
  pages: [
    {
      id: "page-1",
      size: "A4",
      orientation: "landscape",
      settings: { theme: "standard" },
      header: { showLogo: true, logoType: "ALL" },
      footer: {
        showPageNumber: true,
        pageNumberPosition: "right",
        footerText: "Pretoria Campus Security Layout · Map Version 1.0.4",
      },
      blocks: [
        {
          id: "p1-b1",
          type: "heading",
          content: "Pretoria Campus Layout & Patrol Boundaries Map",
        },
        {
          id: "p1-b2",
          type: "paragraph",
          content:
            "Use this map and coordinate system to navigate patrol pathways, locate security boxes, identify accredited student transit stations, and refer to specific building structures.",
        },
        {
          id: "p1-b3",
          type: "map",
          properties: {
            zoom: 100,
            labels: [
              { x: 15, y: 35, text: "Main Entrance (Gate 1)" },
              { x: 80, y: 40, text: "East Perimeter Fence" },
              { x: 45, y: 50, text: "CCSF Headquarters" },
              { x: 50, y: 20, text: "Student Residence Block A" },
              { x: 30, y: 75, text: "Staff Parking Block P3" },
            ],
          },
        },
        {
          id: "p1-b4",
          type: "spacer",
          properties: { height: 15 },
        },
        {
          id: "p1-b5",
          type: "heading",
          content: "Campus Building Legend & Reference System",
        },
        {
          id: "p1-b6",
          type: "legend",
          properties: {
            items: [
              { number: "01", label: "Administration Main Office Block" },
              { number: "02", label: "TUT Central Science Laboratories & IT Annex" },
              { number: "03", label: "CCSF Emergency Command & dispatch Center" },
              { number: "04", label: "Accredited Student Residence Block A (West)" },
              { number: "05", label: "Accredited Student Residence Block B (South)" },
            ],
          },
        },
      ],
    },
  ],
};
