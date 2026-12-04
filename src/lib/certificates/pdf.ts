import { jsPDF } from "jspdf";
import { loadPdfAssets } from "../assessment/pdf-export";
import {
  demoCertificateSchema,
  certificateViewSchema,
  type DemoCertificate,
  type CertificateView,
} from "./model";
type Display = {
  demo: boolean;
  id: string;
  issuedAt: string;
  displayName: string;
  trackName: string;
  scope: "task" | "track";
};
export function createDemoCertificatePdf(input: DemoCertificate) {
  return render(demoCertificateSchema.parse(input));
}
export function createIssuedCertificatePdf(input: CertificateView) {
  const c = certificateViewSchema.parse(input);
  return render({
    demo: false,
    id: c.id,
    issuedAt: c.issuedAt,
    displayName: c.displayNameSnapshot,
    trackName: c.trackNameSnapshot,
    scope: "track",
  });
}
async function asset(path: string) {
  const r = await fetch(path);
  if (!r.ok) throw Error("Certificate asset unavailable");
  return new Uint8Array(await r.arrayBuffer());
}
async function render(data: Display): Promise<Blob> {
  const [{ encodedFont, mark }, symbol, signature, boldFont] =
    await Promise.all([
      loadPdfAssets(),
      asset("/brand/burhan-icon-512.png"),
      asset("/brand/founder-signature-white.png"),
      asset("/fonts/NotoSansArabic-Bold.ttf"),
    ]);
  const pdf = new jsPDF({
    orientation: "landscape",
    format: "a4",
    unit: "mm",
    compress: true,
    putOnlyUsedFonts: true,
  });
  pdf.addFileToVFS("PlexArabic.ttf", encodedFont);
  pdf.addFont("PlexArabic.ttf", "Plex", "normal");
  pdf.setFont("Plex");
  let binary = "";
  for (let i = 0; i < boldFont.length; i += 8192)
    binary += String.fromCharCode(...boldFont.subarray(i, i + 8192));
  pdf.addFileToVFS("NotoBold.ttf", btoa(binary));
  pdf.addFont("NotoBold.ttf", "NotoBold", "normal");
  pdf.setLanguage("ar-SA");
  pdf.setCreationDate(new Date(data.issuedAt));
  pdf.setFileId(
    data.demo
      ? "B1300000000000000000000020261204"
      : data.id.replaceAll("-", ""),
  );
  pdf.setProperties({
    title: data.demo
      ? "بُرهان — نموذج توضيحي لشهادة الإتمام"
      : "بُرهان — شهادة إتمام المسار",
    author: "BURHAN",
    subject: data.demo
      ? "DEMONSTRATION ONLY — unissued preview"
      : "Track completion certificate",
    creator: "BURHAN",
  });
  pdf.setFillColor("#081F34");
  pdf.rect(0, 0, 297, 210, "F");
  pdf.setFillColor("#006D70");
  pdf.setGState(pdf.GState({ opacity: 0.1 }));
  pdf.circle(297, 0, 75, "F");
  pdf.circle(-10, 230, 70, "F");
  pdf.setGState(pdf.GState({ opacity: 0.045 }));
  pdf.addImage(symbol, "PNG", 100, 60, 97, 97);
  pdf.setGState(pdf.GState({ opacity: 1 }));
  pdf.setDrawColor("#008C88");
  pdf.setLineWidth(0.45);
  pdf.line(17, 10, 280, 10);
  pdf.line(17, 192, 280, 192);
  pdf.addImage(mark, "PNG", 138.5, 16, 20, 24);
  const bidi = {
    isInputRtl: true,
    isOutputRtl: false,
    isInputVisual: false,
    isOutputVisual: true,
  };
  function text(
    value: string,
    y: number,
    size: number,
    color = "#FFFFFF",
    max = 250,
    x = 148.5,
    align: "left" | "center" | "right" = "center",
    maxLines = 2,
  ) {
    pdf.setFont(size >= 23 ? "NotoBold" : "Plex");
    pdf.setTextColor(color);
    let lines: string[] = [];
    const minimum = Math.min(size, 10);
    for (; size >= minimum; size--) {
      pdf.setFontSize(size);
      lines = pdf.splitTextToSize(value, max) as string[];
      if (lines.length <= maxLines) break;
    }
    lines.forEach((line, i) =>
      pdf.text(line, x, y + i * size * 0.43, {
        align,
        ...bidi,
        isInputRtl: /[\u0600-\u06ff]/.test(line),
      }),
    );
  }
  if (data.demo)
    text("نموذج توضيحي · غير صادر", 19, 9, "#B5CED9", 68, 278, "right", 1);
  text(
    data.scope === "track" ? "شهادة إتمام المسار" : "شهادة إتمام مهمة",
    57,
    32,
  );
  text("تشهد منصة بُرهان بأن", 71, 16, "#BCD0DB");
  text(data.displayName, 91, 34, "#27DCA0", 235);
  text(
    data.scope === "track"
      ? "قد أتم المهام العملية واستوفى شروط الإتمام في مسار"
      : "قد أتم المهمة العملية ضمن مسار",
    111,
    15,
    "#D3E1E9",
    250,
  );
  text(data.trackName, 128, 23, "#FFFFFF", 250);
  // Source-derived owner-approved signature. Fixed aspect ratio, no raw image embedded.
  pdf.addImage(signature, "PNG", 32, 138, 60, (60 * 857) / 1835);
  pdf.setDrawColor("#7994A2");
  pdf.setLineWidth(0.25);
  pdf.line(34, 166, 90, 166);
  text("Ammar Aikan", 173, 14, "#FFFFFF", 80, 62);
  text("مؤسس منصة بُرهان", 179, 9, "#BCD0DB", 80, 62);
  text("Founder of BURHAN", 184, 9, "#BCD0DB", 80, 62);
  pdf.setDrawColor("#10B8A1");
  pdf.setLineWidth(0.4);
  pdf.circle(236, 156, 10);
  pdf.addImage(symbol, "PNG", 227.5, 147.5, 17, 17);
  text("ختم منصة بُرهان", 172, 10, "#BCD0DB", 65, 236);
  if (data.demo) text("نموذج توضيحي غير صادر", 183, 9, "#BCD0DB", 120);
  const date = new Date(data.issuedAt).toLocaleDateString("ar-SA", {
    timeZone: "Asia/Riyadh",
    calendar: "gregory",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  text(
    (data.demo ? "تاريخ النموذج: " : "تاريخ الإصدار: ") + date,
    189,
    9,
    "#BCD0DB",
    115,
    279,
    "right",
    1,
  );
  text(data.id, 189, 9, "#BCD0DB", 130, 18, "left", 1);
  text("BURHAN · https://burhan-app-jade.vercel.app/", 201, 9, "#BCD0DB", 260);
  return pdf.output("blob");
}
