import { toDataURL } from "qrcode";
import { encodeCorrectionQr } from "./qrCorrection";
import { openPrintPopupHost } from "./export";

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);

const documentHtml = (title: string, body: string, style = "") => `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title><style>
@page{size:A4 portrait;margin:12mm}*{box-sizing:border-box}body{margin:0;color:#111;background:white;font:11pt Arial,sans-serif}
h1{font-size:18pt}p{line-height:1.5}table{border-collapse:collapse;width:100%}thead{display:table-header-group}td,th{border:1px solid #777;padding:3mm;text-align:left;overflow-wrap:anywhere}tr{break-inside:avoid}
.print-toolbar{margin:12px;padding:12px;border:1px solid #777;display:flex;gap:16px;align-items:center}.print-toolbar button{padding:10px;cursor:pointer}
.code{font:700 11pt monospace;letter-spacing:.04em}${style}
@media print{.print-toolbar{display:none}}</style></head><body>
<div class="print-toolbar"><button type="button" onclick="window.print()" aria-label="Druckdialog öffnen">Drucken / als PDF speichern</button><span>Im Druckdialog A4 und 100 % wählen; Kopf- und Fußzeilen ausschalten.</span></div>
${body}<script>
const imagesReady=Promise.all(Array.from(document.images,image=>image.complete?Promise.resolve():new Promise(resolve=>{image.onload=resolve;image.onerror=resolve})));
imagesReady.then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{window.focus();window.print()})));
</script></body></html>`;

export const buildQrLabelsHtml = (labels: { workCode: string; qr: string }[], copies: number) => {
  const repeated = labels.flatMap((label) => Array.from({ length: copies }, () => label));
  const pages = Array.from({ length: Math.ceil(repeated.length / 24) }, (_, index) => repeated.slice(index * 24, index * 24 + 24));
  return documentHtml("EWH · QR-Etiketten", pages.map((page) => `<article class="label-page">${page.map((label) =>
    `<div class="qr-label"><img width="106" height="106" src="${escapeHtml(label.qr)}" alt="QR-Arbeitscode ${escapeHtml(label.workCode)}"><div><strong>EWH · Arbeitscode</strong><p class="code">${escapeHtml(label.workCode)}</p><small>Auf jede Seite dieser Arbeit kleben.<br>Bitte ohne Namen abgeben.</small></div></div>`,
  ).join("")}</article>`).join(""),
  ".label-page{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:32mm;gap:1mm;break-after:page}.label-page:last-child{break-after:auto}.qr-label{display:flex;align-items:center;gap:1mm;padding:1mm;border:1px dashed #888;break-inside:avoid;overflow:hidden}.qr-label img{width:27mm;height:27mm;flex:none}.qr-label strong{font-size:7pt}.qr-label .code{font-size:7pt;overflow-wrap:anywhere;margin:2mm 0}.qr-label small{font-size:6pt;line-height:1.3}");
};

export const buildQrMappingHtml = (title: string, students: { workCode: string; label: string }[]) =>
  documentHtml("EWH · Vertrauliche Zuordnung", `<h1>Vertrauliche Zuordnung · nur für die Lehrkraft</h1>
<p>${escapeHtml(title)}</p><p>Diese Liste enthält die Zuordnung zu Personen. Getrennt von den Etiketten aufbewahren und niemals an eine KI weitergeben.</p>
<table><thead><tr><th>Arbeitscode</th><th>Schüler:in</th></tr></thead><tbody>${students.map((student) =>
    `<tr><td class="code">${escapeHtml(student.workCode)}</td><td>${escapeHtml(student.label)}</td></tr>`,
  ).join("")}</tbody></table>`);

export interface QrExamPaperOptions {
  pagesPerStudent: number;
  ruling: "lined" | "squared" | "blank";
  prepareDuplex: boolean;
  title: string;
}

const validatePaperOptions = (studentCount: number, options: QrExamPaperOptions) => {
  if (!studentCount || !Number.isInteger(options.pagesPerStudent) || options.pagesPerStudent < 1 || options.pagesPerStudent > 30) throw new Error("Bitte 1 bis 30 Bearbeitungsseiten je Person wählen und Arbeitscodes vorbereiten.");
  if (!["lined", "squared", "blank"].includes(options.ruling)) throw new Error("Bitte eine gültige Lineatur wählen.");
  const pages = options.pagesPerStudent + (options.prepareDuplex && options.pagesPerStudent % 2 ? 1 : 0);
  if (studentCount * pages > 1000) throw new Error("Bitte höchstens 1.000 Druckseiten je Druckauftrag vorbereiten.");
};

const paperWritingArea = (ruling: QrExamPaperOptions["ruling"], index: number) => {
  if (ruling === "blank") return '<div class="paper-empty"></div><aside class="correction-margin">Korrektur</aside>';
  const patternId = `paper-ruling-${index}`;
  const pattern = ruling === "squared"
    ? `<pattern id="${patternId}" width="5mm" height="5mm" patternUnits="userSpaceOnUse"><path d="M18.898 0H0V18.898" fill="none" stroke="#b1b1b1" stroke-width="0.6"/></pattern>`
    : `<pattern id="${patternId}" width="100%" height="8mm" patternUnits="userSpaceOnUse"><path d="M0 30.236H2000" fill="none" stroke="#aaa" stroke-width="0.7"/></pattern>`;
  return `<svg class="paper-ruling" xmlns="http://www.w3.org/2000/svg" aria-label="${ruling === "lined" ? "Linien im Abstand von 8 mm" : "Kästchen im Abstand von 5 mm"}"><defs>${pattern}</defs><rect width="100%" height="100%" fill="url(#${patternId})"/></svg><aside class="correction-margin">Korrektur</aside>`;
};

/** Blank writing papers; questions and materials are distributed separately. */
export const buildQrExamPapersHtml = (students: { workCode: string; qr: string }[], options: QrExamPaperOptions) => {
  validatePaperOptions(students.length, options);
  let index = 0;
  const header = (student: typeof students[number], pageLabel: string) => `<header class="paper-head"><div><div class="paper-eyebrow">EWH · Klausurbogen</div><h1>${escapeHtml(options.title || "Klassenarbeit")}</h1><p class="code">${escapeHtml(student.workCode)}</p><p class="paper-page-number">${pageLabel}</p></div><img width="121" height="121" src="${escapeHtml(student.qr)}" alt="QR-Arbeitscode ${escapeHtml(student.workCode)}"></header>`;
  const pages = students.map((student) => {
    const writingPages = Array.from({ length: options.pagesPerStudent }, (_, page) => `<article class="paper-page exam-sheet" data-work-code="${escapeHtml(student.workCode)}" data-page-number="${page + 1}">
${header(student, `Seite ${page + 1} von ${options.pagesPerStudent}`)}
<p class="paper-instruction">Aufgabenblätter beachten · Aufgabennummern angeben · Bitte ohne Namen abgeben.</p>
<div class="paper-writing">${paperWritingArea(options.ruling, index++)}</div>
<footer>Arbeitscode ${escapeHtml(student.workCode)} · Seite ${page + 1} von ${options.pagesPerStudent} · Alle Seiten dieser Arbeit zusammen abgeben.</footer></article>`).join("");
    const spacer = options.prepareDuplex && options.pagesPerStudent % 2
      ? `<article class="paper-page exam-spacer">${header(student, "Leere Rückseite · keine zusätzliche Bearbeitungsseite")}<p class="spacer-note">Diese Rückseite bleibt frei.<br>Die nächste Arbeit beginnt auf einem neuen Blatt.</p><footer>Arbeitscode ${escapeHtml(student.workCode)} · Rückseite für doppelseitigen Druck</footer></article>` : "";
    return writingPages + spacer;
  }).join("");
  return documentHtml("EWH · QR-Klausurbögen", pages,
    ".paper-page{height:272mm;display:flex;flex-direction:column;break-after:page;overflow:hidden}.paper-page:last-of-type{break-after:auto}.paper-head{display:flex;justify-content:space-between;gap:8mm;min-height:34mm;border-bottom:1.5px solid #111;padding-bottom:3mm}.paper-head>div{min-width:0}.paper-head h1{font-size:14pt;line-height:1.2;max-height:14mm;overflow:hidden;overflow-wrap:anywhere;margin:1mm 0}.paper-eyebrow{font-size:8pt;text-transform:uppercase;letter-spacing:.1em}.paper-head img{width:32mm;height:32mm;flex:none}.paper-head .code{margin:2mm 0}.paper-page-number{font-size:9pt;margin:0}.paper-instruction{font-size:8pt;margin:3mm 0 0}.paper-writing{display:flex;flex:1;min-height:0;margin:3mm 0;border:1px solid #888;overflow:hidden}.paper-ruling,.paper-empty{display:block;width:calc(100% - 22mm);height:100%;flex:1;min-width:0}.correction-margin{width:22mm;flex:none;border-left:1px dashed #888;text-align:center;padding-top:2mm;color:#666;font-size:7pt}.paper-page footer{font-size:7pt;border-top:1px solid #777;padding-top:2mm;min-height:7mm}.spacer-note{flex:1;display:grid;place-content:center;text-align:center;font-size:12pt;line-height:2;color:#555}");
};

export const printQrExamPapers = async (examRef: string, workCodes: string[], options: QrExamPaperOptions) => {
  validatePaperOptions(workCodes.length, options);
  const popup = openPrintPopupHost({ title: "QR-Klausurbögen" });
  if (!popup) throw new Error("Das Druckfenster wurde blockiert. Bitte Popups für EWH erlauben.");
  try {
    const students = await Promise.all(workCodes.map(async (workCode) => ({ workCode,
      qr: await toDataURL(encodeCorrectionQr(examRef, workCode), { width: 280, margin: 4, errorCorrectionLevel: "M" }),
    })));
    if (popup.closed) throw new Error("Das Druckfenster wurde geschlossen.");
    popup.document.open();
    popup.document.write(buildQrExamPapersHtml(students, options));
    popup.document.close();
  } catch (error) { popup.close(); throw error; }
};

/** Open synchronously from the click; generation may await QR rendering afterwards. */
export const printQrLabels = async (examRef: string, workCodes: string[], copies: number) => {
  if (!workCodes.length || !Number.isInteger(copies) || copies < 1 || copies > 8) throw new Error("Bitte Arbeitscodes und 1 bis 8 Etiketten je Arbeit wählen.");
  const popup = openPrintPopupHost({ title: "QR-Etiketten" });
  if (!popup) throw new Error("Das Druckfenster wurde blockiert. Bitte Popups für EWH erlauben.");
  try {
    const labels = await Promise.all(workCodes.map(async (workCode) => ({
      workCode, qr: await toDataURL(encodeCorrectionQr(examRef, workCode), { width: 240, margin: 4, errorCorrectionLevel: "M" }),
    })));
    if (popup.closed) throw new Error("Das Druckfenster wurde geschlossen.");
    popup.document.open();
    popup.document.write(buildQrLabelsHtml(labels, copies));
    popup.document.close();
  } catch (error) { popup.close(); throw error; }
};

export const printQrMapping = (title: string, students: { workCode: string; label: string }[]) => {
  const popup = openPrintPopupHost({ title: "Vertrauliche Zuordnung" });
  if (!popup) throw new Error("Das Druckfenster wurde blockiert. Bitte Popups für EWH erlauben.");
  popup.document.open();
  popup.document.write(buildQrMappingHtml(title, students));
  popup.document.close();
};
