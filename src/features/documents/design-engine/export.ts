// Helper module to trigger vector-based client-side browser print to PDF
export function triggerPrintToPdf(): void {
  // Inject CSS style overrides for printing if they aren't already present
  let styleElement = document.getElementById("ccsf-print-style-overrides");
  if (!styleElement) {
    styleElement = document.createElement("style");
    styleElement.id = "ccsf-print-style-overrides";
    styleElement.innerHTML = `
      @media print {
        @page {
          size: A4 portrait;
          margin: 0;
        }

        .landscape-print-page {
          @page {
            size: A4 landscape;
          }
        }

        body {
          background: white !important;
          color: black !important;
        }

        /* Hide all UI layout shells, scrollbars, headers, sidebars, properties panels */
        header,
        aside,
        nav,
        button,
        .editor-toolbar,
        .editor-sidebar,
        .properties-panel,
        .no-print {
          display: none !important;
        }

        /* Reset main container and offsets */
        main {
          margin: 0 !important;
          padding: 0 !important;
          overflow: visible !important;
          height: auto !important;
        }

        .document-canvas-container {
          padding: 0 !important;
          margin: 0 !important;
          background: none !important;
          box-shadow: none !important;
        }

        .document-page-printable {
          width: 210mm !important;
          min-height: 297mm !important;
          page-break-after: always !important;
          break-after: page !important;
          margin: 0 !important;
          padding: 15mm !important;
          box-shadow: none !important;
          background: white !important;
          border: none !important;
          box-sizing: border-box !important;
        }

        .document-page-printable.landscape {
          width: 297mm !important;
          min-height: 210mm !important;
        }
      }
    `;
    document.head.appendChild(styleElement);
  }

  // Trigger browser print dialog
  window.print();
}
