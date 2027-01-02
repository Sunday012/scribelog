import { jsPDF } from "jspdf";

export function downloadMembershipDocument({ church, title, reference, lines, letter, marriage, accent }: {
  church: string; title: string; reference: string; lines: string[]; letter: boolean; marriage: boolean; accent: string;
}) {
  const doc = new jsPDF({ orientation: letter ? "portrait" : "landscape", unit: "mm",
    format: letter || marriage ? "a4" : [120, 180] });
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const margin = letter || marriage ? 19 : 12;
  const measure = width - 2 * margin;
  const x = marriage ? width / 2 : margin;
  const alignment = marriage ? "center" : "left";
  doc.setDrawColor(accent);
  if (marriage) {
    doc.setFillColor("#fcf7e9");
    doc.rect(8, 8, width - 16, height - 16, "FD");
    doc.rect(11, 11, width - 22, height - 22, "S");
  } else {
    doc.setFillColor(accent);
    doc.rect(0, 0, width, 40, "F");
    doc.setTextColor("#ffffff");
  }
  doc.setFont(marriage ? "times" : "helvetica", "bold");
  doc.setFontSize(12);
  doc.text(doc.splitTextToSize(church, measure), x, 17, { align: alignment });
  doc.setFontSize(18);
  doc.text(doc.splitTextToSize(title, measure), x, 31, { align: alignment });
  doc.setTextColor("#1c2923");
  doc.setFontSize(10);
  doc.text(reference, x, 51, { align: alignment });
  let y = 63;
  doc.setFont(marriage ? "times" : "helvetica", "normal");
  doc.setFontSize(marriage ? 16 : 11);
  for (const line of lines) {
    for (const piece of doc.splitTextToSize(line.replaceAll("·", "-"), measure) as string[]) {
      if (y > height - margin) { doc.addPage(); y = margin; }
      doc.text(piece, x, y, { align: alignment });
      y += marriage ? 8 : 5;
    }
    y += 3;
  }
  doc.save((reference || title).replace(/[^a-z0-9-]/gi, "-").toLowerCase() + ".pdf");
}
