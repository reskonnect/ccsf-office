import { DocumentPage, DocumentBlock, StructuredDocument, DocumentOrientation } from "./schema";
import { checkPageHeightLimit, estimateBlockHeight } from "./layout-engine";

export function createBlankPage(orientation: DocumentOrientation = "portrait"): DocumentPage {
  return {
    id: crypto.randomUUID(),
    size: "A4",
    orientation,
    blocks: [],
    settings: {
      paddingTop: 48,
      paddingBottom: 48,
      paddingLeft: 48,
      paddingRight: 48,
      theme: "standard",
    },
    header: {
      showLogo: true,
      logoType: "CCSF",
      title: "CCSF Office Native Layout",
      subtitle: "Official Operational Communication",
    },
    footer: {
      showPageNumber: true,
      pageNumberPosition: "right",
      footerText: "CONFIDENTIAL - Community Campus Safety Forum",
    },
  };
}

export function duplicatePage(page: DocumentPage): DocumentPage {
  // Deep copy the page and assign new block and page IDs
  return {
    ...JSON.parse(JSON.stringify(page)),
    id: crypto.randomUUID(),
    blocks: page.blocks.map((block) => ({
      ...block,
      id: crypto.randomUUID(),
    })),
  };
}

// Shifts overflowing blocks from a target page to a subsequent page
export function moveOverflowToNextPage(
  document: StructuredDocument,
  pageIndex: number,
): StructuredDocument {
  const pages = [...document.pages];
  const currentPage = pages[pageIndex];
  if (!currentPage) return document;

  const orientation = currentPage.orientation;
  const limit = orientation === "portrait" ? 950 : 620;

  let currentHeight = 0;
  const keptBlocks: DocumentBlock[] = [];
  const overflowingBlocks: DocumentBlock[] = [];

  for (const block of currentPage.blocks) {
    const blockHeight = estimateBlockHeight(block);
    if (currentHeight + blockHeight > limit && keptBlocks.length > 0) {
      overflowingBlocks.push(block);
    } else {
      keptBlocks.push(block);
      currentHeight += blockHeight;
    }
  }

  if (overflowingBlocks.length === 0) {
    return document; // Nothing to flow
  }

  currentPage.blocks = keptBlocks;

  // Insert or flow onto next page
  const nextPageIndex = pageIndex + 1;
  if (nextPageIndex < pages.length) {
    const nextPage = pages[nextPageIndex];
    nextPage.blocks = [...overflowingBlocks, ...nextPage.blocks];
  } else {
    const newPage = createBlankPage(orientation);
    newPage.blocks = overflowingBlocks;
    pages.push(newPage);
  }

  return {
    ...document,
    pages,
  };
}

export function reorderPages(
  document: StructuredDocument,
  fromIndex: number,
  toIndex: number,
): StructuredDocument {
  if (
    fromIndex < 0 ||
    fromIndex >= document.pages.length ||
    toIndex < 0 ||
    toIndex >= document.pages.length
  ) {
    return document;
  }

  const pages = [...document.pages];
  const [removed] = pages.splice(fromIndex, 1);
  pages.splice(toIndex, 0, removed);

  return {
    ...document,
    pages,
  };
}
