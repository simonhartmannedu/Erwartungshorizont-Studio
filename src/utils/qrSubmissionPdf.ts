import { BinaryBitmap, DecodeHintType, HybridBinarizer, QRCodeReader, RGBLuminanceSource } from "@zxing/library";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { resolveSubmissionPage, type QrSubmissionIndex } from "./qrSubmissionPages";

// Vite emits these assets locally, including on subpath deployments. No CDN.
const binaryAssets = {
  ...import.meta.glob("/node_modules/pdfjs-dist/wasm/*.wasm", { query: "?url", import: "default", eager: true }),
  ...import.meta.glob("/node_modules/pdfjs-dist/cmaps/*.bcmap", { query: "?url", import: "default", eager: true }),
  ...import.meta.glob("/node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}", { query: "?url", import: "default", eager: true }),
} as Record<string, string>;
class LocalPdfBinaryDataFactory {
  async fetch({ kind, filename }: { kind: string; filename: string }) {
    const directory = { wasmUrl: "wasm", cMapUrl: "cmaps", standardFontDataUrl: "standard_fonts" }[kind];
    const url = directory && binaryAssets[`/node_modules/pdfjs-dist/${directory}/${filename}`];
    if (!url) throw new Error("Unbekannte lokale PDF-Ressource.");
    const response = await fetch(url, { credentials: "omit" });
    if (!response.ok) throw new Error("Lokale PDF-Ressource konnte nicht geladen werden.");
    return new Uint8Array(await response.arrayBuffer());
  }
}

/** PDF bytes and rendered pages stay local and are discarded after recognition. */
export const scanSubmissionPdf = async (file: File, examRef: string, workCodes: string[], onProgress: (value: { page: number; total: number }) => void, signal: AbortSignal): Promise<QrSubmissionIndex> => {
  signal.throwIfAborted();
  const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist");
  GlobalWorkerOptions.workerSrc = workerUrl;
  const loading = getDocument({ data: new Uint8Array(await file.arrayBuffer()), useSystemFonts: true, useWorkerFetch: false, BinaryDataFactory: LocalPdfBinaryDataFactory });
  let rendering: { cancel: () => void } | null = null;
  loading.onPassword = () => { void loading.destroy().catch(() => undefined); };
  const abort = () => { rendering?.cancel(); void loading.destroy().catch(() => undefined); };
  signal.addEventListener("abort", abort, { once: true });
  const canvas = document.createElement("canvas");
  const hints = new Map([[DecodeHintType.TRY_HARDER, true]]);
  const reader = new QRCodeReader();
  const readRegion = (context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) => {
    const rgba = context.getImageData(x, y, width, height).data;
    const gray = new Uint8ClampedArray(width * height);
    for (let index = 0; index < gray.length; index += 1) gray[index] = (rgba[index * 4] + 2 * rgba[index * 4 + 1] + rgba[index * 4 + 2]) >> 2;
    try { return reader.decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(gray, width, height))), hints).getText(); }
    catch { return null; }
    finally { reader.reset(); }
  };
  try {
    signal.throwIfAborted();
    const pdf = await loading.promise;
    if (!pdf.numPages || pdf.numPages > 1000) throw new Error("Bitte eine Sammel-PDF mit 1 bis 1.000 Seiten auswählen.");
    const pages: QrSubmissionIndex["pages"] = [];
    onProgress({ page: 0, total: pdf.numPages });
    for (let number = 1; number <= pdf.numPages; number += 1) {
      signal.throwIfAborted();
      const page = await pdf.getPage(number);
      try {
        const content = await page.getTextContent();
        const text = content.items.map((item) => "str" in item ? item.str : "").join(" ");
        const textResult = resolveSubmissionPage(number, [], text, examRef, workCodes);
        if (textResult.workCode || textResult.issue === "ambiguous") pages.push(textResult);
        else {
          const original = page.getViewport({ scale: 1 });
          const qrValues: string[] = [];
          const longestEdge = Math.max(original.width, original.height);
          // Resampling can blur small QR modules differently across browsers.
          // Retry missing codes at a second resolution; never guess page ownership.
          const scales = new Set([Math.min(2.5, 2800 / longestEdge), Math.min(2, 2240 / longestEdge)]);
          for (const scale of scales) {
            signal.throwIfAborted();
            const viewport = page.getViewport({ scale });
            canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
            const context = canvas.getContext("2d", { willReadFrequently: true });
            if (!context) throw new Error("Der Browser kann die PDF-Seiten nicht lesen.");
            const task = page.render({ canvas, canvasContext: context, viewport, background: "white", annotationMode: 0 });
            rendering = task;
            await task.promise;
            rendering = null;
            signal.throwIfAborted();
            // A full page handles arbitrary QR positions and rotation. Quadrants also
            // expose conflicting codes on sheets accidentally scanned side by side.
            const full = readRegion(context, 0, 0, canvas.width, canvas.height);
            if (full) qrValues.push(full);
            const halfWidth = Math.ceil(canvas.width / 2), halfHeight = Math.ceil(canvas.height / 2);
            for (const [x, y] of [[0, 0], [Math.floor(canvas.width / 2), 0], [0, Math.floor(canvas.height / 2)], [Math.floor(canvas.width / 2), Math.floor(canvas.height / 2)]]) {
              const value = readRegion(context, x, y, halfWidth, halfHeight);
              if (value) qrValues.push(value);
            }
            if (resolveSubmissionPage(number, qrValues, text, examRef, workCodes).issue !== "missing") break;
          }
          pages.push(resolveSubmissionPage(number, qrValues, text, examRef, workCodes));
        }
      } finally { rendering = null; page.cleanup(); canvas.width = 0; canvas.height = 0; }
      onProgress({ page: number, total: pdf.numPages });
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
    signal.throwIfAborted();
    return { pages };
  } catch (cause) {
    if (signal.aborted) throw signal.reason;
    if (cause instanceof Error && /1 bis 1.000|Browser kann/.test(cause.message)) throw cause;
    throw Object.assign(new Error("Die Sammel-PDF konnte nicht gelesen werden. Eine vollständige, ungeschützte PDF auswählen."), { cause });
  } finally {
    signal.removeEventListener("abort", abort);
    canvas.width = 0; canvas.height = 0;
    await loading.destroy().catch(() => undefined);
  }
};

/** Inspection only: no metadata is removed and no PDF scripting is enabled. */
export const inspectPdfPrivacy = async (file: File, localTerms: string[], signal: AbortSignal) => {
  signal.throwIfAborted();
  const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist");
  GlobalWorkerOptions.workerSrc = workerUrl;
  const loading = getDocument({ data: new Uint8Array(await file.arrayBuffer()), useSystemFonts: true, useWorkerFetch: false, BinaryDataFactory: LocalPdfBinaryDataFactory });
  loading.onPassword = () => { void loading.destroy().catch(() => undefined); };
  const abort = () => { void loading.destroy().catch(() => undefined); };
  signal.addEventListener("abort", abort, { once: true });
  try {
    const pdf = await loading.promise;
    if (!pdf.numPages || pdf.numPages > 1000) throw new Error("PDF-Prüfung auf 1.000 Seiten begrenzt.");
    const metadata = await pdf.getMetadata();
    const attachments = await pdf.getAttachments();
    const fields = await pdf.getFieldObjects();
    const actions = await pdf.getJSActions();
    const info = metadata.info as Record<string, unknown>;
    const hasMetadata = Boolean(metadata.metadata?.getRaw()) || ["Title", "Author", "Subject", "Keywords", "Creator", "Producer"].some((key) => Boolean(info[key]));
    let annotations = 0, textPages = 0, identityMatches = 0;
    const terms = localTerms.map((term) => term.normalize("NFKC").toLocaleLowerCase("de-DE")).filter((term) => term.length >= 3);
    for (let number = 1; number <= pdf.numPages; number += 1) {
      signal.throwIfAborted();
      const page = await pdf.getPage(number);
      try {
        const content = await page.getTextContent();
        const text = content.items.map((item) => "str" in item ? item.str : "").join(" ").normalize("NFKC").toLocaleLowerCase("de-DE");
        if (text.trim()) textPages += 1;
        if (terms.some((term) => text.includes(term))) identityMatches += 1;
        annotations += (await page.getAnnotations()).length;
      } finally { page.cleanup(); }
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
    return { pages: pdf.numPages, textPages, identityMatches, hasMetadata, embeddedFiles: (attachments instanceof Map ? attachments.size : Object.keys(attachments ?? {}).length),
      formFields: (fields instanceof Map ? fields.size : Object.keys(fields ?? {}).length), annotations, hasScriptActions: Boolean(actions && (actions instanceof Map ? actions.size : Object.keys(actions).length)) };
  } finally {
    signal.removeEventListener("abort", abort);
    await loading.destroy();
  }
};
