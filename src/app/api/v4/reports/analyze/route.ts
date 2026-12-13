import { z } from "zod";
import { sameOriginOk } from "@/v4/server/csrf";
import { apiError } from "@/v4/server/errors";
import { analyzeReportWithGemini } from "@/v4/reports/analyze";

export const dynamic = "force-dynamic";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "text/plain",
]);

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

const JsonBodySchema = z.object({
  notes: z.string().max(20_000).optional(),
  fileName: z.string().max(200).optional(),
  mimeType: z.string().max(100).optional(),
  fileBase64: z.string().max(15_000_000).optional(),
  useSample: z.boolean().optional(),
});

/**
 * POST /api/v4/reports/analyze
 * Accepts multipart/form-data (PDF, JPG, PNG, WebP, TXT + optional clinical notes)
 * or application/json ({ notes, fileBase64, mimeType, fileName, useSample }).
 * Uses Gemini 2.5 Flash multimodal analysis with a deterministic fallback.
 */
export async function POST(req: Request) {
  if (!sameOriginOk(req)) return apiError("origin", "Same-origin required", 403);

  const contentType = req.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData().catch(() => null);
    if (!form) return apiError("invalid", "Could not read uploaded form data", 400);

    const notes = typeof form.get("notes") === "string" ? String(form.get("notes")) : undefined;
    const useSample = form.get("useSample") === "true";
    const file = form.get("file");

    let fileBase64: string | undefined;
    let mimeType: string | undefined;
    let fileName: string | undefined;
    let extractedNotes = notes;

    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_FILE_BYTES) {
        return apiError("file_too_large", "Report file must be 10 MB or smaller", 400);
      }
      const normalizedType = (file.type || "").toLowerCase();
      if (normalizedType && !ALLOWED_MIME_TYPES.has(normalizedType)) {
        return apiError("unsupported_type", "Please upload a PDF, JPG, PNG, or plain text report", 400);
      }
      fileName = file.name.slice(0, 200);
      const buf = Buffer.from(await file.arrayBuffer());
      if (normalizedType === "text/plain" || fileName.toLowerCase().endsWith(".txt")) {
        const textContent = buf.toString("utf8").slice(0, 15_000);
        extractedNotes = [notes, textContent].filter(Boolean).join("\n\n");
      } else {
        mimeType = normalizedType === "image/jpg" ? "image/jpeg" : normalizedType || "application/pdf";
        fileBase64 = buf.toString("base64");
      }
    }

    if (!useSample && !fileBase64 && !(extractedNotes && extractedNotes.trim().length > 0)) {
      return apiError("empty_report", "Upload a report file, paste clinical notes, or try the sample report", 400);
    }

    const result = await analyzeReportWithGemini({
      notes: extractedNotes,
      fileName,
      mimeType,
      fileBase64,
      useSample,
    });

    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  }

  const parsed = JsonBodySchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return apiError("invalid", "Invalid report analysis payload", 400);

  const { notes, fileName, mimeType, fileBase64, useSample } = parsed.data;
  if (!useSample && !fileBase64 && !(notes && notes.trim().length > 0)) {
    return apiError("empty_report", "Upload a report file, paste clinical notes, or try the sample report", 400);
  }

  if (mimeType && !ALLOWED_MIME_TYPES.has(mimeType.toLowerCase())) {
    return apiError("unsupported_type", "Please upload a PDF, JPG, PNG, or plain text report", 400);
  }

  const result = await analyzeReportWithGemini({
    notes,
    fileName,
    mimeType: mimeType?.toLowerCase() === "image/jpg" ? "image/jpeg" : mimeType?.toLowerCase(),
    fileBase64,
    useSample,
  });

  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
