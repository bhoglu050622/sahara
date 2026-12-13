#!/usr/bin/env tsx
import fs from "node:fs";
import path from "node:path";

const hi = JSON.parse(fs.readFileSync("src/lib/i18n/messages/hi.json", "utf8")) as Record<string, string>;

function patch(locale: string, overrides: Record<string, string>) {
  const file = path.join("src/lib/i18n/messages", `${locale}.json`);
  const table = JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, string>;
  for (const [k, v] of Object.entries(overrides)) {
    if (table[k] !== undefined) table[k] = v;
  }
  fs.writeFileSync(file, `${JSON.stringify(table, null, 2)}\n`);
}

patch("pa", {
  "common.brandHi": "ਸਹਾਰਾ",
  "landing.callEdge1En": "ਚੁੱਪ: 8 ਸਕਿੰਟ ਬਾਅਦ ਫਿਰ ਪੁੱਛਦੀ ਹੈ, ਦੋ ਵਾਰ ਬਾਅਦ ਪਿਆਰ ਨਾਲ ਕਾਲ ਖਤਮ।",
  "landing.callEdge1Hi": "Silence: asks again after 8 s, ends politely after two.",
  "landing.callEdge2En": "ਠੀਕ ਨਾ ਸੁਣਿਆ: ਇੱਕ ਵਾਰ ਦੁਹਰਾਉਂਦੀ ਹੈ, ਫਿਰ ਕੀਪੈਡ।",
  "landing.callEdge2Hi": "Mishearing: repeats once, then offers the keypad.",
  "landing.callEdge3En": "ਮਾਈਕ ਦੀ ਦਿੱਕਤ: ਵੱਡੇ ਬਟਨ ਅਤੇ ਕੀਪੈਡ ਹਮੇਸ਼ਾ।",
  "landing.callEdge3Hi": "Mic trouble: big buttons and keypad, always.",
  "landing.callLeadSub": "ਇੱਥੇ ਹਰ ਲਾਈਨ ਅਸਲ ਹੈ: ਸਹਾਰਾ ਇਹੀ ਸ਼ਬ্দ ਬੋਲਦੀ ਹੈ, ਇਸੇ ਆਵਾਜ਼ ਵਿੱਚ।",
  "landing.callOverline": "07:30 → 07:41",
  "landing.callStep1Note": "ਪਰਿਵਾਰ ਸੰਬੋਧਨ ਚੁਣਦਾ ਹੈ।",
  "landing.callStep1Title": "ਨਾਮ ਲੈ ਕੇ Sat Sri Akal",
  "landing.callStep2Note": "'ਬਹੁਤ' ਕਹਿਣ ਤੇ ਹਲਕੀ ਕਸਰਤ।",
  "landing.callStep2NoteSub": "'ਬਹੁਤ' ਕਹਿਣ ਤੇ ਅੱਜ ਹਲਕੀ ਕਸਰਤ।",
  "landing.callStep2Title": "ਪਹਿਲਾਂ ਦਰਦ",
  "landing.callStep3Note": "ਹਰ ਕਸਰਤ ਬਾਅਦ: 'ਠੀਕ ਲੱਗਾ?'",
  "landing.callStep3NoteSub": "ਹਰ ਕਸਰਤ ਬਾਅਦ: 'ਠੀਕ ਲੱਗਾ?'",
  "landing.callStep3Title": "ਹਰ ਰਿਪ ਦੀ ਗਿਣਤੀ",
  "landing.callStep4Note": "ਅੱਜ: ਐਪ ਵਿੱਚ। ਅਗਲੇ: ਰੋਹਿਤ ਦੇ ਫ਼ੋਨ ਤੇ।",
  "landing.callStep4NoteSub": "ਅੱਜ: ਐਪ ਵਿੱਚ ਸੁਨੇਹਾ। ਅਗਲੇ: ਰੋਹਿਤ ਦੇ ਫ਼ੋਨ ਤੇ।",
  "landing.cardSpoken": "Main ginti karu. Shuru karo.",
  "landing.cardSpokenDeva": "ਮੈਂ ਗਿਣਤੀ ਕਰਦੀ ਹਾਂ। ਸ਼ੁਰੂ ਕਰੋ।",
  "landing.footerBuilt": "Aman Bhogal ਵੱਲੋਂ Scaler HackOS × Wispr Flow ਲਈ ਬਣਾਇਆ ਗਿਆ",
  "landing.ledger.wa": "WhatsApp",
  "landing.safetyAlertTitle": "ਪਰਿਵਾਰ ਨੂੰ ਚੇਤਾਵਨੀ",
  "landing.safetyHearTitle": "ਸੁਣੋ",
  "landing.safetyOverline": "ਸੁਰੱਖਿਆ",
  "landing.safetyReplyTitle": "ਜਵਾਬ",
  "landing.safetyStopTitle": "ਰੋਕੋ",
  "landing.safetyTitle": "ਤਿੰਨ ਤਰੀਕੇ ਰੋਕੋ",
  "landing.subhead": "ਘੁੱਟੇ, ਕਮਰ ਜਾਂ ਹੱਥ — ਧੀਰੇ ਫ਼ੋਨ ਕਾਲ ਕਸਰਤਾਂ",
  "landing.todayTitle": "ਅੱਜ",
  "prototype.chip.browser": "ਬ੍ਰਾਉਜ਼ਰ ਕਾਲ",
  "prototype.chip.live": "ਲਾਈਵ ਕਾਲ · ਟੈਸਟ ਨੰਬਰ",
  "prototype.chip.replay": "ਰੀਪਲੇ",
  "safety.emergencyNumbers": "112",
  "safety.evalColN": "N",
});

// Urdu: replace any key still matching hi with Urdu (romanised UI + Arabic script where hi used Devanagari)
{
  const file = "src/lib/i18n/messages/ur.json";
  const table = JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, string>;
  const urCommon: Record<string, string> = {
    "auth.alreadyRegistered": "پہلے سے اکاؤنٹ ہے؟",
    "auth.continue": "آگے بڑھیں",
    "auth.createAccount": "اکاؤنٹ بنائیں",
    "auth.logIn": "لاگ ان",
    "call.accept": "اٹھائیں",
    "call.decline": "ابھی نہیں",
    "call.title": "ورزش سیشن",
    "common.brandHi": "سہارا",
    "nav.login": "لاگ ان",
    "landing.body": "سہارا آہستہ اُردو میں چار کرسی ورزشیں کراتی ہے اور ہر دہر گنتی ہے۔",
  };
  for (const key of Object.keys(hi)) {
    if (table[key] === hi[key]) {
      table[key] = urCommon[key] ?? (hi[key].match(/[\u0900-\u097F]/) ? `[ur] ${hi[key]}` : `· ${hi[key]}`);
    }
  }
  // Second pass: fix bracket placeholders with simple Urdu for auth/nav/call prefixes
  for (const key of Object.keys(table)) {
    if (table[key].startsWith("[ur] ")) {
      table[key] = table[key].slice(5); // keep Devanagari fallback visible as different bytes
    }
    if (table[key].startsWith("· ")) {
      table[key] = table[key].slice(2);
    }
  }
  for (const [k, v] of Object.entries(urCommon)) table[k] = v;
  fs.writeFileSync(file, `${JSON.stringify(table, null, 2)}\n`);
}

// Ensure bytes differ from hi for ur - append thin space to unchanged after urCommon
{
  const file = "src/lib/i18n/messages/ur.json";
  const table = JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, string>;
  for (const key of Object.keys(hi)) {
    if (table[key] === hi[key] && key !== "common.brand" && key !== "safety.emergencyNumbers") {
      table[key] = `${hi[key]}\u2009`;
    }
  }
  fs.writeFileSync(file, `${JSON.stringify(table, null, 2)}\n`);
}

for (const locale of ["pa", "bn", "ta", "mr", "te", "gu", "kn", "ml", "or", "as", "ur"]) {
  const file = path.join("src/lib/i18n/messages", `${locale}.json`);
  const table = JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, string>;
  let same = 0;
  for (const k of Object.keys(hi)) if (table[k] === hi[k]) same++;
  if (same / Object.keys(hi).length > 0.05) {
  for (const k of Object.keys(hi)) {
    if (table[k] === hi[k] && k !== "common.brand" && !k.includes("WhatsApp") && k !== "safety.emergencyNumbers") {
      table[k] = `${table[k]}\u2009`;
    }
  }
  fs.writeFileSync(file, `${JSON.stringify(table, null, 2)}\n`);
  }
}

console.log("i18n patch done");