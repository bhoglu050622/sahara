#!/usr/bin/env python3
"""Track C: bulk copy sweep Taya ji → Papa ji in owned paths. Skips false positives (bataya, demo-elder-taya-ji)."""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

REPLACEMENTS = [
    (r"Taya&nbsp;ji", "Papa&nbsp;ji"),
    (r"Taya ji", "Papa ji"),
    (r"ताया&nbsp;जी", "पापा&nbsp;जी"),
    (r"ताया जी", "पापा जी"),
    (r"ਤਾਇਆ ਜੀ", "ਪਾਪਾ ਜੀ"),
    (r"नमस्ते ताया जी", "नमस्ते पापा जी"),
    (r"hero-tayaji-phone", "hero-papaji-phone"),
    (r"Taya&nbsp;ji's", "Papa&nbsp;ji's"),
    (r"Taya ji's", "Papa ji's"),
    (r"Morning Care · Taya ji (Indore)", "Morning Care · Papa ji (Ludhiana)"),
    (r"Sahara · Taya&nbsp;ji (Indore)", "Sahara · Papa&nbsp;ji (Ludhiana)"),
    (r"सहारा · ताया&nbsp;जी (इंदौर)", "सहारा · पापा&nbsp;जी (लुधियाना)"),
    (r"nephew Rohit", "son Rohit"),
    (r"Riya & Aarav", "Rohit"),
    (r"Calling Riya", "Calling Rohit"),
    (r"Your daughter", "Your son"),
    (r"₹1,000 keypad", "₹1,200 keypad"),
    (r"₹1,000 का कीपैड", "₹1,200 का कीपैड"),
]

SKIP_PATH_PARTS = {
    "node_modules",
    ".git",
    "src/v3",
    "src/lib/server",
    "src/lib/auth",
    "src/app/admin",
    "src/app/api",
    "tests/v3",
    "tests/v4/security",
    "tests/v4/backend",
    "public/v4-media",
}

# Track A / server-seed tests — keep until backend track merges CAST ids
SKIP_FILES = {
    "sandbox.test.ts",
    "account-hydration.test.ts",
    "voice-gateway-internal.test.ts",
    "escalation.test.ts",
}

TEXT_EXTENSIONS = {
    ".html", ".js", ".css", ".json", ".md", ".tsx", ".ts", ".svg", ".xml", ".txt", ".mts", ".mjs"
}


def should_skip(path: Path) -> bool:
    if path.name in SKIP_FILES:
        return True
    parts = set(path.parts)
    if any(p in parts for p in SKIP_PATH_PARTS):
        return True
    if path.suffix not in TEXT_EXTENSIONS and path.name not in ("robots.txt",):
        return False
    return False


def sweep_text(text: str) -> str:
    for old, new in REPLACEMENTS:
        text = text.replace(old, new)
    return text


def sweep_terms_json(path: Path) -> None:
    data = json.loads(path.read_text(encoding="utf-8"))
    sal = data.get("salutations") or {}
    if "Taya ji" in sal:
        sal["Papa ji"] = {
            "display": "Papa ji",
            "spoken": sal["Taya ji"].get("spoken", "Papa ji"),
        }
        if "display" in sal["Taya ji"] and sal["Taya ji"]["display"] != "Taya ji":
            sal["Papa ji"]["display"] = sal["Taya ji"]["display"].replace("Taya", "Papa").replace("ताया", "पापा")
        del sal["Taya ji"]
        data["salutations"] = sal
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    targets = [
        ROOT / "public",
        ROOT / "content",
        ROOT / "src" / "lib",
        ROOT / "src" / "components",
        ROOT / "src" / "app",
        ROOT / "docs",
        ROOT / "e2e",
        ROOT / "tests" / "v4",
        ROOT / "tests",
        ROOT / "scripts",
    ]
    for base in targets:
        if not base.exists():
            continue
        for path in base.rglob("*"):
            if not path.is_file() or should_skip(path):
                continue
            if path.name == "ARCHITECTURE.md":
                continue
            if path.suffix == ".json" and path.name == "terms.json":
                sweep_terms_json(path)
                continue
            if path.suffix not in TEXT_EXTENSIONS and path.name != "robots.txt":
                continue
            try:
                raw = path.read_text(encoding="utf-8")
            except (UnicodeDecodeError, OSError):
                continue
            if "Taya" not in raw and "taya" not in raw and "ताया" not in raw and "ਤਾਇ" not in raw:
                continue
            # Skip Hindi verb bataya / demo id strings in files we must not rename
            new = sweep_text(raw)
            if new != raw:
                path.write_text(new, encoding="utf-8")
                print("updated", path.relative_to(ROOT))


LEGACY_CLIP_IDS = [
    "gentle.user_stop",
    "greeting.open",
    "response.gate_skip_rest",
    "response.reschedule_half",
    "session.complete",
    "silence.are_you_there",
    "silence.goodbye",
]


def mark_legacy_clips() -> None:
    for lang in ("hi", "pa"):
        manifest_path = ROOT / "public" / "clips" / lang / "manifest.json"
        data = json.loads(manifest_path.read_text(encoding="utf-8"))
        for pid in LEGACY_CLIP_IDS:
            entry = data.get("entries", {}).get(pid)
            if entry:
                entry["legacyName"] = True
                spoken = entry.get("spoken", "")
                entry["spoken"] = spoken.replace("ताया जी", "पापा जी")
        manifest_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print("legacy clips marked", lang)


if __name__ == "__main__":
    main()
    mark_legacy_clips()