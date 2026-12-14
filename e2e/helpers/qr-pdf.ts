import { toDataURL } from "qrcode";
import type { Page } from "@playwright/test";

const assemblePdf = (objects: Buffer[]) => {
  const chunks = [Buffer.from("%PDF-1.4\n")];
  const offsets = [0];
  let length = chunks[0].length;
  objects.forEach((object, index) => {
    offsets.push(length);
    const chunk = Buffer.concat([Buffer.from(`${index + 1} 0 obj\n`), object, Buffer.from("\nendobj\n")]);
    chunks.push(chunk); length += chunk.length;
  });
  const xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${length}\n%%EOF\n`;
  return Buffer.concat([...chunks, Buffer.from(xref)]);
};

/** Real image-only scanned PDF; deliberately has no extractable text IDs. */
export const scannedQrPdf = async (page: Page, values: { code: string; rotated?: boolean }[]) => {
  const images = await Promise.all(values.map(async (entry) => ({ ...entry, url: await toDataURL(entry.code, { width: 240, margin: 4 }) })));
  const jpegPages = await page.evaluate(async (entries) => Promise.all(entries.map(async ({ url, rotated }, index) => {
    const image = new Image(); image.src = url; await image.decode();
    const canvas = document.createElement("canvas"); canvas.width = 1200; canvas.height = 1680;
    const ctx = canvas.getContext("2d")!; ctx.fillStyle = "white"; ctx.fillRect(0, 0, 1200, 1680);
    if (rotated) { ctx.translate(1200, 1680); ctx.rotate(Math.PI); }
    // Roughly 22 mm on A4 at 144 dpi: the size of a glued QR label.
    ctx.drawImage(image, 1040, 40, 128, 128);
    ctx.fillStyle = "black"; ctx.font = "40px sans-serif"; ctx.fillText(`Fiktive Antworten auf Scanseite ${index + 1}`, 60, 620);
    return canvas.toDataURL("image/jpeg", 0.95).split(",")[1];
  })), images);
  const objects = [Buffer.from("<< /Type /Catalog /Pages 2 0 R >>"), Buffer.from(`<< /Type /Pages /Count ${values.length} /Kids [${values.map((_, index) => `${3 + index * 3} 0 R`).join(" ")}] >>`)];
  jpegPages.forEach((data, index) => {
    const number = 3 + index * 3;
    const jpeg = Buffer.from(data, "base64");
    const content = Buffer.from("q 600 0 0 840 0 0 cm /Im0 Do Q");
    objects.push(Buffer.from(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 840] /Resources << /XObject << /Im0 ${number + 1} 0 R >> >> /Contents ${number + 2} 0 R >>`));
    objects.push(Buffer.concat([Buffer.from(`<< /Type /XObject /Subtype /Image /Width 1200 /Height 1680 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`), jpeg, Buffer.from("\nendstream")]));
    objects.push(Buffer.concat([Buffer.from(`<< /Length ${content.length} >>\nstream\n`), content, Buffer.from("\nendstream")]));
  });
  return { name: "PRIVATE_SAMMELSCAN.pdf", mimeType: "application/pdf", buffer: assemblePdf(objects) };
};

export const textIdPdf = (code: string) => {
  const content = Buffer.from(`BT /F1 20 Tf 40 760 Td (${code}) Tj ET`);
  return { name: "text-id.pdf", mimeType: "application/pdf", buffer: assemblePdf([
    Buffer.from("<< /Type /Catalog /Pages 2 0 R >>"), Buffer.from("<< /Type /Pages /Count 1 /Kids [3 0 R] >>"),
    Buffer.from("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 840] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>"),
    Buffer.from("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"),
    Buffer.concat([Buffer.from(`<< /Length ${content.length} >>\nstream\n`), content, Buffer.from("\nendstream")]),
  ]) };
};
