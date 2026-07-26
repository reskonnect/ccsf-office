import { DocumentBlock, OverflowState } from "./schema";

// Estimate heights (in pixels) for blocks to detect overflow deterministically
export function estimateBlockHeight(block: DocumentBlock): number {
  let baseHeight = 16; // Minimum base padding/margin height
  let chars = 0;
  let lines = 0;
  let cardChars = 0;
  let maxCards = 0;
  let calloutChars = 0;
  let quoteChars = 0;
  let rows = 0;
  let tasks = 0;
  let steps = 0;
  let items = 0;
  let numbers = 0;
  let legendLines = 0;
  let signees = 0;

  switch (block.type) {
    case "title":
      baseHeight += 48 + ((block.content?.length ?? 0) > 30 ? 32 : 0);
      break;
    case "subtitle":
      baseHeight += 24 + ((block.content?.length ?? 0) > 60 ? 20 : 0);
      break;
    case "paragraph":
    case "rich_text":
      chars = block.content?.length ?? 0;
      baseHeight += Math.max(20, Math.ceil(chars / 80) * 18);
      break;
    case "heading":
      baseHeight += 36;
      break;
    case "divider":
      baseHeight += 12;
      break;
    case "logo":
      baseHeight += block.properties?.height ?? 48;
      break;
    case "image":
    case "editable_photo_placeholder":
      baseHeight += 180; // Standard image size block
      break;
    case "image_grid":
      baseHeight += 140;
      break;
    case "bullet_list":
    case "numbered_list":
      lines = (block.content ?? "").split("\n").length;
      baseHeight += lines * 22;
      break;
    case "card":
      cardChars = block.content?.length ?? 0;
      baseHeight += 40 + Math.ceil(cardChars / 60) * 16;
      break;
    case "card_grid":
      maxCards = block.properties?.cards?.length ?? 0;
      baseHeight += Math.ceil(maxCards / (block.properties?.columns ?? 3)) * 120;
      break;
    case "callout":
    case "warning":
      calloutChars = block.content?.length ?? 0;
      baseHeight += 36 + Math.ceil(calloutChars / 70) * 16;
      break;
    case "takeaway":
    case "quote":
      quoteChars = block.content?.length ?? 0;
      baseHeight += 30 + Math.ceil(quoteChars / 60) * 16;
      break;
    case "table":
      rows = block.properties?.rows?.length ?? 0;
      baseHeight += 32 + rows * 28;
      break;
    case "responsibility_matrix":
      tasks = block.properties?.tasks?.length ?? 0;
      baseHeight += 40 + tasks * 30;
      break;
    case "workflow":
      steps = block.properties?.steps?.length ?? 0;
      baseHeight += steps * 44;
      break;
    case "process_step":
      baseHeight += 50;
      break;
    case "timeline":
      items = block.properties?.items?.length ?? 0;
      baseHeight += items * 54;
      break;
    case "contact_hotline_grid":
      numbers = block.properties?.contacts?.length ?? 0;
      baseHeight += Math.ceil(numbers / 2) * 44;
      break;
    case "map":
      baseHeight += 240;
      break;
    case "legend":
      legendLines = block.properties?.items?.length ?? 0;
      baseHeight += legendLines * 24;
      break;
    case "signature_block":
      signees = block.properties?.signees?.length ?? 0;
      baseHeight += Math.ceil(signees / 2) * 80;
      break;
    case "spacer":
      baseHeight += block.properties?.height ?? 24;
      break;
    case "page_break":
      baseHeight += 5;
      break;
    default:
      baseHeight += 30;
  }

  // Add styles height margins
  if (block.style?.marginTop) baseHeight += block.style.marginTop;
  if (block.style?.marginBottom) baseHeight += block.style.marginBottom;

  return baseHeight;
}

// Check vertical constraints on an A4 page (A4 has standard dimensions in px: ~1123 height, ~794 width)
// Normal printable area for Portrait: height 1123px. Margins take ~120px (60px top/bottom).
// Max content height: ~960px.
// For Landscape: height 794px. Margins take ~100px. Max content height: ~640px.
export function checkPageHeightLimit(
  blocks: DocumentBlock[],
  orientation: "portrait" | "landscape",
): { totalHeight: number; limit: number; state: OverflowState } {
  const limit = orientation === "portrait" ? 950 : 620;
  let totalHeight = 0;

  for (const block of blocks) {
    totalHeight += estimateBlockHeight(block);
    if (block.type === "page_break") {
      break; // Page break forces next blocks to next page
    }
  }

  let state: OverflowState = "safe";
  if (totalHeight > limit) {
    state = "overflow";
  } else if (totalHeight > limit - 120) {
    state = "near_limit";
  }

  return { totalHeight, limit, state };
}
