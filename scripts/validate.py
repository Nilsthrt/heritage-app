#!/usr/bin/env python3
"""Lightweight integrity checks for the static HÉRITAGE application."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import json
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / "index.html"
SW = ROOT / "sw.js"

class AppParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.assets = []
        self.inline_scripts = []
        self._in_script = False
        self._script_parts = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in ("link", "script"):
            attr = "href" if tag == "link" else "src"
            value = attrs.get(attr)
            if value:
                self.assets.append(value)
        if tag == "script" and not attrs.get("src"):
            self._in_script = True
            self._script_parts = []

    def handle_data(self, data):
        if self._in_script:
            self._script_parts.append(data)

    def handle_endtag(self, tag):
        if tag == "script" and self._in_script:
            self.inline_scripts.append("".join(self._script_parts))
            self._in_script = False
            self._script_parts = []

def local_path(url):
    parts = urlsplit(url)
    if parts.scheme or parts.netloc or not parts.path or parts.path.startswith("#"):
        return None
    return parts.path.lstrip("./")

def main():
    errors = []
    html = INDEX.read_text(encoding="utf-8")
    parser = AppParser()
    parser.feed(html)

    for asset in parser.assets:
        path = local_path(asset)
        if path and not (ROOT / path).is_file():
            errors.append(f"Ressource locale introuvable : {asset}")

    try:
        manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
        for icon in manifest.get("icons", []):
            path = local_path(icon.get("src", ""))
            if path and not (ROOT / path).is_file():
                errors.append(f"Icône du manifeste introuvable : {icon['src']}")
    except (OSError, json.JSONDecodeError) as exc:
        errors.append(f"Manifest JSON invalide : {exc}")

    sw = SW.read_text(encoding="utf-8")
    match = re.search(r"const APP_FILES = \[(.*?)\];", sw, re.S)
    if not match:
        errors.append("Liste APP_FILES absente du service worker.")
    else:
        cached = {local_path(item) for item in re.findall(r'"([^"]+)"', match.group(1))}
        for asset in parser.assets:
            path = local_path(asset)
            if path and path.endswith(".css") and path not in cached:
                errors.append(f"Feuille CSS absente du précache PWA : {asset}")

    for number, script in enumerate(parser.inline_scripts, start=1):
        if not script.strip():
            continue
        with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8") as temp:
            temp.write(script)
            temp.flush()
            result = subprocess.run(
                ["node", "--check", temp.name],
                capture_output=True, text=True, check=False
            )
        if result.returncode:
            errors.append(f"JavaScript inline #{number} invalide : {result.stderr.strip()}")

    if errors:
        print("ÉCHEC — contrôles HÉRITAGE")
        for error in errors:
            print(f"- {error}")
        raise SystemExit(1)
    print(f"OK — {len(parser.assets)} références locales, manifeste, précache PWA et {len(parser.inline_scripts)} scripts inline vérifiés.")

if __name__ == "__main__":
    main()
