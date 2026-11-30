import html2canvas from "html2canvas";
import jsPDF from "jspdf";

export async function exportReport(report: HTMLElement) {
  await document.fonts.ready;
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const margin = 10;
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const width = pageWidth - 2 * margin;
  const bottom = pageHeight - margin;
  const usable = bottom - margin;
  const backgroundColor = getComputedStyle(document.body).backgroundColor;
  let y = margin;
  function nextPage() {
    pdf.addPage();
    y = margin;
  }

  // Capture a page-sized region at a time so long reports also fit on mobile canvases.
  for (const section of Array.from(report.children)) {
    if (!(section instanceof HTMLElement) || section.hasAttribute("data-html2canvas-ignore")) continue;
    const bounds = section.getBoundingClientRect();
    if (!bounds.width || !bounds.height) continue;
    const height = Math.ceil(bounds.height);
    const mmPerPixel = width / bounds.width;
    const fullHeight = height * mmPerPixel;
    if (y > margin && fullHeight > bottom - y && (fullHeight <= usable || bottom - y < usable / 3)) nextPage();
    const breaks = Array.from(section.querySelectorAll("p, tr, .grid > div, .space-y-3 > div, .recharts-responsive-container, textarea"))
      .map((row) => Math.ceil(row.getBoundingClientRect().bottom - bounds.top))
      .sort((a, b) => b - a);

    let offset = 0;
    while (offset < height) {
      const room = Math.floor((bottom - y) / mmPerPixel);
      let end = Math.min(height, offset + room);
      if (end < height) end = breaks.find((v) => v <= end && v > offset + room / 2) ?? end;
      if (end <= offset) { nextPage(); continue; }
      const slice = await html2canvas(section, {
        y: offset, height: end - offset, width: Math.ceil(bounds.width),
        scale: Math.min(2.5, 1500 / bounds.width), backgroundColor, useCORS: true, logging: false,
      });
      const blockHeight = (end - offset) * mmPerPixel;
      pdf.addImage(slice.toDataURL("image/jpeg", 0.86), "JPEG", margin, y, width, blockHeight);
      slice.width = 0;
      slice.height = 0;
      y += blockHeight;
      offset = end;
      if (offset < height) nextPage();
    }
    y += 4;
  }

  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    pdf.setPage(page);
    pdf.setTextColor(80);
    pdf.setFontSize(9);
    pdf.text(page + " / " + pages, pageWidth / 2, pageHeight - 4, { align: "center" });
  }
  pdf.save("بصيرة_تقرير_تحليلي.pdf");
}
