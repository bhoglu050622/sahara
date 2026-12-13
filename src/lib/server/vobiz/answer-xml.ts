/** VobizXML answer handler: bidirectional μ-law stream to the Sahara gateway (WP-15). */

export type VobizStreamAnswerOpts = {
  streamWssUrl: string;
  statusCallbackUrl?: string;
};

export function buildVobizStreamAnswerXml(opts: VobizStreamAnswerOpts): string {
  const status =
    opts.statusCallbackUrl?.trim()
      ? ` statusCallbackUrl="${escapeXmlAttr(opts.statusCallbackUrl)}" statusCallbackMethod="POST"`
      : "";
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Stream bidirectional="true" keepCallAlive="true" contentType="audio/x-mulaw;rate=8000"${status}>
    ${escapeXmlText(opts.streamWssUrl)}
  </Stream>
</Response>`.replace(/\n\s+/g, "\n");
}

function escapeXmlAttr(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeXmlText(s: string): string {
  return escapeXmlAttr(s);
}