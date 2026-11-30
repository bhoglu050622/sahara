/** Hindi wording for the provider event log, whose labels are stored in English on the server. */
const EXACT: Record<string, string> = {
  "Daily WhatsApp summary to family": "परिवार को रोज़ का WhatsApp सारांश",
  "URGENT WhatsApp alert to family": "परिवार को ज़रूरी WhatsApp अलर्ट",
  "WhatsApp alert to family": "परिवार को WhatsApp अलर्ट",
  "WhatsApp summary to family": "परिवार को WhatsApp सारांश",
  "Summary wording polish": "सारांश के शब्दों में सुधार",
  "Optional summary wording polish (skipped — using template)": "सारांश के शब्दों में सुधार (छोड़ा गया, टेम्पलेट से)",
  "Demo mode: this is exactly what would be sent": "डेमो मोड: असल में ठीक यही भेजा जाता",
};

export function eventLabelHi(label: string): string {
  if (EXACT[label]) return EXACT[label];
  const morning = label.match(/^Outbound morning call to (.+)$/);
  if (morning) return `${morning[1]} को सुबह की कॉल`;
  const call = label.match(/^Outbound call to (.+)$/);
  if (call) return `${call[1]} को कॉल`;
  return label;
}

export function eventModeHi(mode: string): string {
  return mode === "mock" ? "डेमो" : mode === "live" ? "लाइव" : mode;
}
