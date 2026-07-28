import { BRAND_COLORS } from "@/lib/institution";

export const DOCUMENT_BRAND_TOKENS = {
  colors: {
    ...BRAND_COLORS,
    navy: "#003B7A",
    white: "#FFFFFF",
    grayLight: "#F1F5F9",
    grayBorder: "#E2E8F0",
    textDark: "#0F172A",
    textMuted: "#64748B",
  },
  spacing: {
    pageMargin: 48,
    sectionGap: 24,
    cardGap: 16,
  },
  typography: {
    headingScale: [32, 26, 21, 18],
    bodySize: 12,
    captionSize: 9,
    fontFamily: "Arial, Helvetica, sans-serif",
  },
} as const;
