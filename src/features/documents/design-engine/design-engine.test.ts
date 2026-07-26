/* eslint-disable @typescript-eslint/no-explicit-any */
import { expect, test, describe } from "bun:test";
import { runPreflightCheck } from "./preflight";
import { checkPageHeightLimit, estimateBlockHeight } from "./layout-engine";
import { createBlankPage, duplicatePage } from "./pagination";
import { SYSTEM_TEMPLATES, TEMPLATE_LIST } from "./templates";
import { StructuredDocument } from "./schema";

describe("Phase 2 Design Engine Quality Gates", () => {
  // 1. Template Creation Test
  test("Template creation clones and initializes system templates correctly", () => {
    const templateId = "ccsf-crime-prevention-operating-structure";
    const template = SYSTEM_TEMPLATES[templateId];
    expect(template).toBeDefined();

    // Test clone and dynamic setup
    const cloned: StructuredDocument = JSON.parse(JSON.stringify(template));
    cloned.id = "new-dynamic-id";
    cloned.title = "Test Cloned Operating Structure";

    expect(cloned.id).toBe("new-dynamic-id");
    expect(cloned.title).toBe("Test Cloned Operating Structure");
    expect(cloned.pages.length).toBe(5);
  });

  // 2. Structured JSON Serialization Test
  test("Document schema correctly serializes and deserializes as JSONB", () => {
    const doc: StructuredDocument = {
      id: "doc-test-123",
      title: "JSON Serialisation Check",
      orientation: "portrait",
      pageSize: "A4",
      theme: { primaryColor: "#003B7A", secondaryColor: "#C8102E", fontFamily: "Arial" },
      pages: [createBlankPage("portrait")],
    };

    const serialized = JSON.stringify(doc);
    const deserialized = JSON.parse(serialized) as StructuredDocument;

    expect(deserialized.id).toBe("doc-test-123");
    expect(deserialized.pages[0].blocks.length).toBe(0);
    expect(deserialized.pageSize).toBe("A4");
  });

  // 3. Document Preflight Checks Test
  test("Preflight detects missing titles and page heights overflow correctly", () => {
    const emptyDoc: StructuredDocument = {
      id: "doc-test-empty",
      title: "  ", // empty title
      orientation: "portrait",
      pageSize: "A4",
      theme: { primaryColor: "#003B7A", secondaryColor: "#C8102E", fontFamily: "Arial" },
      pages: [
        {
          id: "page-empty",
          size: "A4",
          orientation: "portrait",
          blocks: [
            {
              id: "overflow-block",
              type: "spacer",
              properties: { height: 1200 }, // exceedsportrait A4 printable limit (950px)
            },
          ],
          settings: {},
        },
      ],
    };

    const issues = runPreflightCheck(emptyDoc);
    const errors = issues.filter((i) => issueIsError(i));

    expect(errors.length).toBeGreaterThan(0);
    // Should complain about empty title and height limit overflow
    expect(issues.some((i) => i.message.includes("title"))).toBe(true);
    expect(issues.some((i) => i.message.includes("exceeds"))).toBe(true);
  });

  // Helper type check to avoid unused import warnings
  function issueIsError(issue: any): boolean {
    return issue.type === "error";
  }

  // 4. Layout Constraints Test
  test("Height limit calculator maps Portrait and Landscape restrictions accurately", () => {
    const blocks = [{ id: "b1", type: "spacer" as const, properties: { height: 700 } }];

    const checkPortrait = checkPageHeightLimit(blocks, "portrait");
    const checkLandscape = checkPageHeightLimit(blocks, "landscape");

    // For 700px content:
    // Portrait limit is 950px -> Should be safe/near_limit, not overflowed
    expect(checkPortrait.state).not.toBe("overflow");
    // Landscape limit is 620px -> Should be overflowed
    expect(checkLandscape.state).toBe("overflow");
  });

  // 5. Page Duplication and ID Isolation
  test("Page duplicator safely clones and generates unique page and block IDs", () => {
    const originalPage = createBlankPage("portrait");
    originalPage.blocks = [{ id: "original-block-id", type: "paragraph", content: "Test content" }];

    const duplicated = duplicatePage(originalPage);

    expect(duplicated.id).not.toBe(originalPage.id);
    expect(duplicated.blocks[0].id).not.toBe(originalPage.blocks[0].id);
    expect(duplicated.blocks[0].content).toBe("Test content");
  });

  // 6. Template list exposes 4 core institutional presets
  test("Template list provides exactly 4 canonical layouts with consistent attributes", () => {
    expect(TEMPLATE_LIST.length).toBe(4);
    const keys = TEMPLATE_LIST.map((t) => t.id);
    expect(keys).toContain("ccsf-crime-prevention-operating-structure");
    expect(keys).toContain("ccsf-weekly-activity-report");
    expect(keys).toContain("cps-student-safety-orientation");
    expect(keys).toContain("pretoria-campus-map");
  });
});
