/* eslint-disable @typescript-eslint/no-explicit-any */
import { BlockType } from "./schema";

export interface BlockDefinition {
  type: BlockType;
  label: string;
  description: string;
  icon: string;
  defaultProperties: Record<string, any>;
  defaultContent?: string;
}

export const BLOCK_DEFINITIONS: Record<BlockType, BlockDefinition> = {
  title: {
    type: "title",
    label: "Title",
    description: "Main document title with prominent styling.",
    icon: "Type",
    defaultProperties: {
      fontSize: "text-4xl",
      fontWeight: "font-bold",
    },
    defaultContent: "Main Document Title",
  },
  subtitle: {
    type: "subtitle",
    label: "Subtitle",
    description: "Sub-heading text to support the main title.",
    icon: "Heading2",
    defaultProperties: {
      fontSize: "text-lg",
      fontWeight: "font-medium",
    },
    defaultContent: "Supporting subtitle or document overview",
  },
  paragraph: {
    type: "paragraph",
    label: "Paragraph",
    description: "Standard body text block.",
    icon: "AlignLeft",
    defaultProperties: {},
    defaultContent:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Aliquam nec arcu egestas, sodales ipsum eget, maximus diam.",
  },
  rich_text: {
    type: "rich_text",
    label: "Rich Text",
    description: "Text block supporting formatted html styles.",
    icon: "FileJson",
    defaultProperties: {},
    defaultContent:
      "<strong>Bold text</strong> and <em>italics</em>. Built for official corporate communication.",
  },
  bullet_list: {
    type: "bullet_list",
    label: "Bullet List",
    description: "Bullet point items.",
    icon: "List",
    defaultProperties: {},
    defaultContent: "Item 1\nItem 2\nItem 3",
  },
  numbered_list: {
    type: "numbered_list",
    label: "Numbered List",
    description: "Ordered numbered list items.",
    icon: "ListOrdered",
    defaultProperties: {},
    defaultContent: "First requirement\nSecond requirement\nThird requirement",
  },
  heading: {
    type: "heading",
    label: "Heading",
    description: "Sub-section headings.",
    icon: "Heading3",
    defaultProperties: {
      level: 2, // 1, 2, 3
    },
    defaultContent: "Section Heading",
  },
  divider: {
    type: "divider",
    label: "Colored Divider Rule",
    description: "Colored border separator rule.",
    icon: "Minus",
    defaultProperties: {
      color: "red", // red, navy, gold, gray
      thickness: "h-[2px]",
    },
  },
  brand_header: {
    type: "brand_header",
    label: "Brand Header",
    description: "Repeated official brand logo header.",
    icon: "LayoutGrid",
    defaultProperties: {
      logoType: "CCSF",
    },
  },
  brand_footer: {
    type: "brand_footer",
    label: "Brand Footer",
    description: "Repeated institutional brand footer.",
    icon: "Dock",
    defaultProperties: {},
  },
  page_number: {
    type: "page_number",
    label: "Page Number Badge",
    description: "Highly visible page number indicator.",
    icon: "Binary",
    defaultProperties: {},
  },
  logo: {
    type: "logo",
    label: "Logo Element",
    description: "TUT, CPS, or CCSF individual logo container.",
    icon: "Image",
    defaultProperties: {
      logoType: "CCSF", // TUT, CPS, CCSF, CCSF_MARK
      height: 48,
    },
  },
  image: {
    type: "image",
    label: "Image / Image Slot",
    description: "Image with focal adjustment controls.",
    icon: "Image",
    defaultProperties: {
      url: "",
      focalX: 50,
      focalY: 50,
      aspectRatio: "16/9",
      caption: "",
    },
  },
  image_grid: {
    type: "image_grid",
    label: "Photo Grid",
    description: "Grid layout for multiple images.",
    icon: "Grid",
    defaultProperties: {
      columns: 2,
      images: [
        { url: "", caption: "Photo 1", focalX: 50, focalY: 50 },
        { url: "", caption: "Photo 2", focalX: 50, focalY: 50 },
      ],
    },
  },
  editable_photo_placeholder: {
    type: "editable_photo_placeholder",
    label: "Photo Placeholder",
    description: "Editable slot for uploading and adjusting operational photos.",
    icon: "ImagePlay",
    defaultProperties: {
      label: "Select Photo Asset",
      aspectRatio: "4/3",
    },
  },
  card: {
    type: "card",
    label: "Information Card",
    description: "Single structured card with header and content.",
    icon: "CreditCard",
    defaultProperties: {
      title: "Card Title",
      icon: "Shield", // Shield, Phone, AlertTriangle, MapPin
      borderColor: "navy",
    },
    defaultContent: "Detailed card contents and operations description.",
  },
  card_grid: {
    type: "card_grid",
    label: "Information Card Grid",
    description: "Multi-column grid of Information Cards.",
    icon: "LayoutGrid",
    defaultProperties: {
      columns: 3,
      cards: [
        { title: "Card 1", content: "Details 1", icon: "Shield" },
        { title: "Card 2", content: "Details 2", icon: "Phone" },
        { title: "Card 3", content: "Details 3", icon: "AlertTriangle" },
      ],
    },
  },
  callout: {
    type: "callout",
    label: "Callout Panel",
    description: "Highlighted panel for instructions or tips.",
    icon: "MessageSquare",
    defaultProperties: {
      type: "info", // info, success, primary
    },
    defaultContent: "Important operational instruction or takeaway.",
  },
  warning: {
    type: "warning",
    label: "Warning Panel",
    description: "High-contrast panel for alert or warning states.",
    icon: "AlertTriangle",
    defaultProperties: {
      type: "hazard", // hazard, escalation, attention
    },
    defaultContent:
      "CRITICAL: Follow immediate escalation procedures in case of physical breaches.",
  },
  takeaway: {
    type: "takeaway",
    label: "Key Takeaway",
    description: "Highlighted bullet item with premium focus.",
    icon: "Lightbulb",
    defaultProperties: {},
    defaultContent: "Key operational outcome and focus metric.",
  },
  quote: {
    type: "quote",
    label: "Institutional Quote",
    description: "Quoted speech with stylized borders.",
    icon: "Quote",
    defaultProperties: {
      author: "Director of Public Safety",
    },
    defaultContent:
      "CCSF remains committed to developing and supporting a culture of institutional excellence.",
  },
  table: {
    type: "table",
    label: "Standard Grid Table",
    description: "Dynamic editable spreadsheet table.",
    icon: "Table",
    defaultProperties: {
      headers: ["Phase", "Activity Title", "Target Completion", "Status"],
      rows: [
        ["Phase 1", "Verify Shell Deployment", "Complete", "Active"],
        ["Phase 2", "Native Document System", "August 2026", "In-Progress"],
      ],
    },
  },
  responsibility_matrix: {
    type: "responsibility_matrix",
    label: "Responsibility Matrix",
    description: "RACI or role delegation matrix table.",
    icon: "CheckSquare",
    defaultProperties: {
      roles: ["TUT Mgmt", "CCSF Admin", "CPS Officers", "Community"],
      tasks: [
        {
          name: "Incident Response",
          roles: ["Accountable", "Responsible", "Consulted", "Informed"],
        },
        { name: "Daily Patrols", roles: ["Informed", "Accountable", "Responsible", "Informed"] },
      ],
    },
  },
  workflow: {
    type: "workflow",
    label: "Workflow Path",
    description: "Process step connection layout.",
    icon: "GitBranch",
    defaultProperties: {
      steps: [
        { label: "Trigger Event", description: "Breach or report logged" },
        { label: "Assessment", description: "Control room analysis" },
        { label: "Deployment", description: "First responders dispatch" },
      ],
    },
  },
  process_step: {
    type: "process_step",
    label: "Process Step Arrow",
    description: "Horizontal connected chevron process bar.",
    icon: "ArrowRight",
    defaultProperties: {
      steps: ["Report", "Analyse", "Deploy", "Verify"],
      activeStep: 0,
    },
  },
  timeline: {
    type: "timeline",
    label: "Timeline Block",
    description: "Chronological vertical event line.",
    icon: "CalendarRange",
    defaultProperties: {
      items: [
        { time: "08:00", title: "Shift Briefing", desc: "Orientation & status briefing" },
        { time: "12:00", title: "Perimeter Check", desc: "Main entrance verification completed" },
        { time: "16:00", title: "Handover", desc: "Night-shift readiness verify" },
      ],
    },
  },
  contact_hotline_grid: {
    type: "contact_hotline_grid",
    label: "Hotline Contact Grid",
    description: "Institutional hotline phone grids.",
    icon: "PhoneCall",
    defaultProperties: {
      contacts: [
        { label: "Pretoria Campus Hotline", phone: "+27 12 382 5911" },
        { label: "Soshanguve Campus Emergency", phone: "+27 12 382 9111" },
        { label: "CCSF Escalation Cell", phone: "0800 112 443" },
      ],
    },
  },
  map: {
    type: "map",
    label: "Campus Map Block",
    description: "Interactive visual map canvas representation.",
    icon: "Map",
    defaultProperties: {
      mapUrl: "",
      focalX: 50,
      focalY: 50,
      zoom: 100,
      labels: [
        { x: 30, y: 40, text: "Main Gate" },
        { x: 60, y: 55, text: "Admin Block" },
      ],
    },
  },
  legend: {
    type: "legend",
    label: "Map Building Legend",
    description: "Numbered building lists for map configurations.",
    icon: "ListCollapse",
    defaultProperties: {
      items: [
        { number: "1", label: "Administration Offices" },
        { number: "2", label: "Student Services & Dining" },
        { number: "3", label: "CCSF Operational Control Room" },
      ],
    },
  },
  signature_block: {
    type: "signature_block",
    label: "Verification Signatures",
    description: "Multiple signature verification block.",
    icon: "PenTool",
    defaultProperties: {
      signees: [
        { name: "Campus Safety Director", role: "Approver", date: "2026-08-01", signed: false },
        { name: "CCSF Lead Administrator", role: "Verifier", date: "2026-08-01", signed: false },
      ],
    },
  },
  spacer: {
    type: "spacer",
    label: "Vertical Spacer",
    description: "Adjustable vertical empty spacing.",
    icon: "Space",
    defaultProperties: {
      height: 24, // height in pixels
    },
  },
  page_break: {
    type: "page_break",
    label: "Page Break Indicator",
    description: "Forces following blocks onto a new page.",
    icon: "FileUp",
    defaultProperties: {},
  },
};
