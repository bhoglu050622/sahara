#!/usr/bin/env node
/** Append 3s of 16-bit PCM silence so Chrome fake-mic files do not loop forever. */
import fs from "node:fs";
import path from "node:path";

const DIR = path.join(process.cwd(), "e2e/fixtures/audio");
const PAD_SECONDS = 3;

function parseWav(buf) {
  if (buf.length < 44) throw new Error("not a wav");
  const sampleRate = buf.readUInt32LE(24);
  const numChannels = buf.readUInt16LE(22);
  const bitsPerSample = buf.readUInt16LE(34);
  if (bitsPerSample !== 16) throw new Error("expected 16-bit PCM");
  const dataSize = buf.readUInt32LE(40);
  const pcm = buf.subarray(44, 44 + dataSize);
  return { sampleRate, numChannels, pcm };
}

function writeWav(path, sampleRate, numChannels, pcm) {
  const dataSize = pcm.length;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * numChannels * 2, 28);
  header.writeUInt16LE(numChannels * 2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);
  fs.writeFileSync(path, Buffer.concat([header, pcm]));
}

function padChestFixture(wavPath, { leadSeconds = 18 } = {}) {
  const parsed = parseWav(fs.readFileSync(wavPath));
  const blockAlign = parsed.numChannels * 2;
  const lead = Buffer.alloc(Math.floor(parsed.sampleRate * leadSeconds) * blockAlign, 0);
  const tail = Buffer.alloc(Math.floor(parsed.sampleRate * PAD_SECONDS) * blockAlign, 0);
  const pcm = Buffer.concat([lead, parsed.pcm, tail]);
  writeWav(wavPath, parsed.sampleRate, parsed.numChannels, pcm);
  console.log("padded", wavPath, `+${leadSeconds}s lead + ${PAD_SECONDS}s tail @ ${parsed.sampleRate}Hz`);
}

function appendSilence(wavPath) {
  const parsed = parseWav(fs.readFileSync(wavPath));
  const blockAlign = parsed.numChannels * 2;
  const tail = Buffer.alloc(Math.floor(parsed.sampleRate * PAD_SECONDS) * blockAlign, 0);
  writeWav(wavPath, parsed.sampleRate, parsed.numChannels, Buffer.concat([parsed.pcm, tail]));
  console.log("padded", wavPath, `+${PAD_SECONDS}s silence @ ${parsed.sampleRate}Hz`);
}

function main() {
  if (!fs.existsSync(DIR)) {
    console.error("missing", DIR);
    process.exit(1);
  }
  for (const name of fs.readdirSync(DIR)) {
    const full = path.join(DIR, name);
    if (!name.endsWith(".wav")) continue;
    if (name.includes("chest-pain")) padChestFixture(full);
    else appendSilence(full);
  }
}

main();