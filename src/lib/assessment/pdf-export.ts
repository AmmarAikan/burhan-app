import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { makePdfModel } from "./pdf-model";

let fontPromise: Promise<string> | undefined;
function font() {
  return (fontPromise ??= fetch("/fonts/IBMPlexSansArabic-Regular.ttf")
    .then(async (r) => {
      if (!r.ok) throw Error("تعذر تحميل خط التقرير.");
      const bytes = new Uint8Array(await r.arrayBuffer());
      let str = "";
      for (let i = 0; i < bytes.length; i += 8192)
        str += String.fromCharCode(...bytes.subarray(i, i + 8192));
      return btoa(str);
    })
    .catch((e) => {
      fontPromise = undefined;
      throw e;
    }));
}
async function logo() {
  const response = await fetch("/brand/burhan-on-dark.svg");
  if (!response.ok) throw Error("تعذر تحميل شعار التقرير.");
  const source = URL.createObjectURL(await response.blob());
  try {
    const img = new Image();
    img.src = source;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 386;
    canvas.getContext("2d")!.drawImage(img, 0, 0, 320, 386);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(source);
  }
}
export async function loadPdfAssets() {
  const [encodedFont, mark] = await Promise.all([font(), logo()]);
  return { encodedFont, mark };
}
// Paragraph direction follows the first strong character. English source/code
// containing an Arabic phrase must keep its Latin token order.
const arabic = (s: string) =>
  /^[\u0600-\u06ff\ufb50-\ufeff]$/.test(
    s.match(/[A-Za-z\u0600-\u06ff\ufb50-\ufeff]/)?.[0] ?? "",
  );
const clean = (s: string) =>
  s.replace(
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e\u2066-\u2069]/g,
    "",
  );
export async function createReportPdf(
  report: object,
  filename: string,
  participant?: string,
  print = false,
): Promise<Blob> {
  const [encodedFont, mark] = await Promise.all([font(), logo()]);
  const model = makePdfModel(report, filename);
  const pdf = new jsPDF({
    format: "a4",
    unit: "mm",
    compress: true,
    putOnlyUsedFonts: true,
  });
  pdf.addFileToVFS("PlexArabic.ttf", encodedFont);
  pdf.addFont("PlexArabic.ttf", "Plex", "normal");
  pdf.setFont("Plex");
  pdf.setLanguage("ar-SA");
  pdf.setProperties({
    title: `بُرهان — ${model.title}`,
    author: "BURHAN",
    subject: "تقرير أدلة — ليس شهادة مهنية",
    creator: "BURHAN · local browser export",
  });
  let y = 42;
  const text = (
    value: string,
    x: number,
    top: number,
    size = 10,
    align: "right" | "left" = "right",
  ) => {
    pdf.setFont("Plex", "normal");
    pdf.setFontSize(size);
    pdf.text(clean(value), x, top, {
      align,
      isInputRtl: arabic(value),
      isOutputRtl: false,
      isInputVisual: false,
      isOutputVisual: true,
    });
  };
  const heading = (title: string) => {
    if (y > 240) {
      pdf.addPage();
      y = 42;
    }
    pdf.setFillColor("#EAF6F5");
    pdf.roundedRect(16, y, 178, 11, 2, 2, "F");
    pdf.setTextColor("#006D70");
    text(title, 190, y + 7, 12);
    y += 15;
  };
  heading("تقرير أدلة المهارات العملية");
  pdf.setTextColor("#062A52");
  text(model.title, 194, y + 4, 15);
  y += 13;
  const intro = pdf.splitTextToSize(
    model.complete
      ? "اكتمل تسليم متطلبات المحاولة. اجتياز الفحوص موضح بصورة مستقلة، والجودة المهنية تحتاج مراجعة بشرية."
      : "تقرير مرحلي — المحاولة غير مكتملة. لا يُستنتج اكتمال المهمة أو مستوى مهني من المخرجات الحالية.",
    174,
  ) as string[];
  for (const line of intro) {
    text(line, 194, y);
    y += 6;
  }
  y += 4;
  if (participant) {
    for (const line of pdf.splitTextToSize(
      "اسم اختاره صاحب التصدير: " + participant,
      174,
    ) as string[]) {
      text(line, 194, y);
      y += 6;
    }
    y += 2;
  }
  for (const section of model.sections) {
    heading(section.title);
    autoTable(pdf, {
      startY: y,
      margin: { top: 42, bottom: 24, left: 16, right: 16 },
      showHead: "everyPage",
      rowPageBreak: "avoid",
      head: [["القيمة أو الدليل", "البند"]],
      body: section.rows.map((r) => [clean(r.value), clean(r.label)]),
      styles: {
        font: "Plex",
        fontStyle: "normal",
        fontSize: 10,
        cellPadding: 3,
        halign: "right",
        valign: "top",
        overflow: "linebreak",
        textColor: "#062A52",
        lineColor: "#E2E8EA",
        lineWidth: 0.15,
      },
      headStyles: {
        fillColor: "#006D70",
        textColor: "#ffffff",
        fontStyle: "normal",
      },
      alternateRowStyles: { fillColor: "#F6F8FA" },
      columnStyles: { 0: { cellWidth: 124 }, 1: { cellWidth: 54 } },
      willDrawCell(data) {
        // Render each wrapped line with explicit bidi direction. AutoTable still
        // owns measurement, repeated headers, row splitting and pagination.
        const lines = [...data.cell.text];
        data.cell.text = [];
        pdf.setTextColor(data.section === "head" ? "#ffffff" : "#062A52");
        // Background must precede text, so draw in didDrawCell below instead.
        (data.cell as typeof data.cell & { bidiLines?: string[] }).bidiLines =
          lines;
      },
      didDrawCell(data) {
        const lines =
          (data.cell as typeof data.cell & { bidiLines?: string[] })
            .bidiLines ?? [];
        lines.forEach((line, i) =>
          text(
            line,
            data.cell.x + data.cell.width - 3,
            data.cell.y + 3 + 3.5 + i * 4.1,
            10,
          ),
        );
        // AutoTable reuses header objects on subsequent pages. Restore their
        // content after custom bidi drawing so repeated headers stay visible.
        data.cell.text = lines;
      },
    });
    y =
      (pdf as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable
        .finalY + 8;
  }
  const count = pdf.getNumberOfPages();
  for (let i = 1; i <= count; i++) {
    pdf.setPage(i);
    pdf.setFillColor("#062A52");
    pdf.rect(0, 0, 210, 32, "F");
    pdf.addImage(mark, "PNG", 181, 5, 13, 16);
    pdf.setTextColor("#ffffff");
    text("بُرهان | BURHAN", 176, 14, 14);
    text("تقرير أدلة قابل للمراجعة", 176, 23, 9);
    text(
      new Date().toLocaleDateString("ar-SA", {
        timeZone: "Asia/Riyadh",
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
      16,
      14,
      9,
      "left",
    );
    pdf.setDrawColor("#E2E8EA");
    pdf.line(16, 276, 194, 276);
    pdf.setTextColor("#475569");
    text(`صفحة ${i} من ${count} · أدلة محاكاة وليست شهادة`, 194, 282, 8);
    text("https://burhan-app-jade.vercel.app/", 16, 288, 8, "left");
    // Long IDs are safely wrapped in the summary; footer only carries a short reference.
    text(model.id.slice(0, 50), 16, 282, 7, "left");
  }
  if (print) pdf.autoPrint();
  return pdf.output("blob");
}
