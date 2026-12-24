"""Rebuild the standalone page, reusing the media already embedded in index.html."""
from pathlib import Path
import base64
import html
import json

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
PAGE = ROOT / "index.html"


def read(name):
    return (SRC / name).read_text(encoding="utf-8")


def build():
    original = PAGE.read_text(encoding="utf-8")
    marker = '<script id="files" type="application/json">'
    assets = json.loads(original.split(marker, 1)[1].split("</script>", 1)[0])
    groups = json.loads(read("wishes.json"))
    options = ""
    for group, lines in groups.items():
        labels = "".join("<option>" + html.escape(x) + "</option>" for x in lines)
        options += f'<optgroup label="{html.escape(group)}">{labels}</optgroup>\n'

    source = read("template.html").replace("@@WISH_OPTIONS@@", options).replace("@@JS@@", read("app.js"))
    if source.count("@@FILES@@") != 1 or source.count("@@PRESET@@") != 1:
        raise ValueError("Missing or duplicate template slots")
    assets["source"] = base64.b64encode(source.encode()).decode()
    page = source.replace("@@PRESET@@", "null").replace("@@FILES@@", json.dumps(assets, ensure_ascii=False))
    if original != page:
        tmp = PAGE.with_suffix(".html.tmp")
        tmp.write_text(page, encoding="utf-8")
        tmp.replace(PAGE)


if __name__ == "__main__":
    build()
