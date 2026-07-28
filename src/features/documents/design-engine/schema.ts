/* eslint-disable @typescript-eslint/no-explicit-any */
export type DocumentOrientation = "portrait" | "landscape";
export type DocumentPageSize = "A4" | "PRESENTATION_16_9";

export interface HeaderConfig {
  showLogo: boolean;
  logoType: "TUT" | "CPS" | "CCSF" | "CCSF_MARK" | "ALL";
  title?: string;
  subtitle?: string;
  dividerColor?: string;
}

export interface FooterConfig {
  showPageNumber: boolean;
  pageNumberPosition: "left" | "right" | "center";
  footerText?: string;
  showDivider?: boolean;
}

export type BlockType =
  | "title"
  | "subtitle"
  | "paragraph"
  | "rich_text"
  | "bullet_list"
  | "numbered_list"
  | "heading"
  | "divider"
  | "brand_header"
  | "brand_footer"
  | "page_number"
  | "logo"
  | "image"
  | "image_grid"
  | "editable_photo_placeholder"
  | "card"
  | "card_grid"
  | "callout"
  | "warning"
  | "takeaway"
  | "quote"
  | "table"
  | "responsibility_matrix"
  | "workflow"
  | "process_step"
  | "timeline"
  | "contact_hotline_grid"
  | "map"
  | "legend"
  | "signature_block"
  | "spacer"
  | "page_break";

export interface DocumentBlock {
  id: string;
  type: BlockType;
  // Content values based on block type
  content?: string;
  properties?: Record<string, any>;
  style?: {
    marginTop?: number;
    marginBottom?: number;
    textColor?: string;
    bgColor?: string;
    borderColor?: string;
    alignment?: "left" | "center" | "right" | "justify";
  };
}

export interface PageSettings {
  paddingTop?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  paddingRight?: number;
  theme?: "standard" | "alert" | "minimal" | "navy_accent";
}

export interface DocumentPage {
  id: string;
  size: DocumentPageSize;
  orientation: DocumentOrientation;
  header?: HeaderConfig;
  footer?: FooterConfig;
  blocks: DocumentBlock[];
  settings: PageSettings;
}

export interface StructuredDocument {
  id: string;
  title: string;
  orientation: DocumentOrientation;
  pageSize: DocumentPageSize;
  theme: {
    primaryColor: string;
    secondaryColor: string;
    fontFamily: string;
  };
  pages: DocumentPage[];
}

export type OverflowState = "safe" | "near_limit" | "overflow";

export interface PreflightIssue {
  type: "error" | "warning" | "info";
  pageIndex: number;
  blockId?: string;
  message: string;
  field?: string;
}
