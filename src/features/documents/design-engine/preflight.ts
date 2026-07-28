/* eslint-disable @typescript-eslint/no-explicit-any */
import { StructuredDocument, PreflightIssue } from "./schema";
import { checkPageHeightLimit } from "./layout-engine";

export function runPreflightCheck(document: StructuredDocument): PreflightIssue[] {
  const issues: PreflightIssue[] = [];

  // Check general metadata
  if (!document.title.trim()) {
    issues.push({
      type: "error",
      pageIndex: 0,
      message: "Document is missing a title.",
      field: "title",
    });
  }

  document.pages.forEach((page, index) => {
    // 1. Check for page heights / overflow
    const heightCheck = checkPageHeightLimit(page.blocks, page.orientation);
    if (heightCheck.state === "overflow") {
      issues.push({
        type: "error",
        pageIndex: index,
        message: `Page ${index + 1} content exceeds the printable region (${Math.round(heightCheck.totalHeight)}px / ${heightCheck.limit}px limit). Consider shifting blocks or using page break.`,
      });
    } else if (heightCheck.state === "near_limit") {
      issues.push({
        type: "warning",
        pageIndex: index,
        message: `Page ${index + 1} content is approaching the vertical limit.`,
      });
    }

    // 2. Validate mandatory brand guidelines
    // CCSF documents require either TUT, CPS, or CCSF headers/footers.
    const hasHeader = page.header && page.header.showLogo;
    const hasFooter = page.footer && page.footer.showPageNumber;

    if (index > 0 && !hasHeader) {
      issues.push({
        type: "warning",
        pageIndex: index,
        message: `Page ${index + 1} is missing a brand header. Institutional templates require structured headers.`,
      });
    }

    if (!hasFooter) {
      issues.push({
        type: "warning",
        pageIndex: index,
        message: `Page ${index + 1} does not have page-number badges configured. Page numbering is highly recommended for security audit logs.`,
      });
    }

    // 3. Inspect individual blocks
    page.blocks.forEach((block) => {
      if (block.type === "title" && !block.content?.trim()) {
        issues.push({
          type: "warning",
          pageIndex: index,
          blockId: block.id,
          message: "Title block content is empty.",
          field: "content",
        });
      }

      if (block.type === "image" && !block.properties?.url) {
        issues.push({
          type: "info",
          pageIndex: index,
          blockId: block.id,
          message:
            "Image block has no URL or uploaded photo selected. Rendering empty placeholder.",
          field: "url",
        });
      }

      if (block.type === "signature_block") {
        const signees = block.properties?.signees ?? [];
        const unsigned = signees.filter((s: any) => !s.signed);
        if (unsigned.length > 0) {
          issues.push({
            type: "info",
            pageIndex: index,
            blockId: block.id,
            message: `${unsigned.length} verification signature(s) are pending approval on Page ${index + 1}.`,
          });
        }
      }
    });
  });

  return issues;
}
