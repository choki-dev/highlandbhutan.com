"""
Static site builder for Highland Glamping.

Each page's content lives in _src/pages/<name>.html (one flat folder, no
subfolders). The first line is a comment with metadata:

    <!-- title: Page title | description: Meta description | nav: glamping -->

The builder wraps that content in the shared header and footer
(_src/partials/header.html, footer.html) and writes the finished page to
<name>.html in the project root, e.g.

    _src/pages/index.html -> index.html
    _src/pages/rooms.html -> rooms.html

All pages sit side by side, so link to them by file name: href="rooms.html".

Run:  python build.py
"""
import re
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / "_src"
PAGES = SRC / "pages"

TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{description}">
  <script>(function(){{var t;try{{t=localStorage.getItem('theme')}}catch(e){{}}if(t!=='dark')t='light';document.documentElement.setAttribute('data-theme',t)}})();</script>
  <link rel="icon" href="{{{{root}}}}img/logo.webp">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant:wght@400;500;600&family=Karla:wght@300;400;500&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{{{{root}}}}css/style.css">
</head>
<body class="page-{slug}">

{header}
<main>
{body}
</main>

{footer}
<script src="{{{{root}}}}js/main.js"></script>
</body>
</html>
"""

META_RE = re.compile(r"^\s*<!--(.*?)-->\s*", re.S)


def parse_meta(text):
    m = META_RE.match(text)
    meta = {}
    if m:
        for part in m.group(1).split("|"):
            if ":" in part:
                k, v = part.split(":", 1)
                meta[k.strip()] = v.strip()
        text = text[m.end():]
    return meta, text


def main():
    header = (SRC / "partials" / "header.html").read_text(encoding="utf-8")
    footer = (SRC / "partials" / "footer.html").read_text(encoding="utf-8")
    count = 0
    for src in sorted(PAGES.glob("*.html")):
        rel = src.relative_to(PAGES)
        root = ""
        meta, body = parse_meta(src.read_text(encoding="utf-8"))
        nav = meta.get("nav", "")
        head = header
        if nav:
            head = re.sub(
                r'<li( class="([^"]*)")? data-nav="%s">' % re.escape(nav),
                lambda m: '<li class="%s" data-nav="%s">' % (((m.group(2) or "") + " is-current").strip(), nav),
                head,
            )
        slug = "home" if src.stem == "index" else src.stem
        html = TEMPLATE.format(
            title=meta.get("title", "Highland Glamping"),
            description=meta.get("description", ""),
            slug=slug,
            header=head.strip(),
            body=body.strip(),
            footer=footer.strip(),
        ).replace("{{root}}", root)
        out = ROOT / rel
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(html, encoding="utf-8")
        count += 1
        print(f"built {rel.as_posix()}")
    print(f"{count} pages")


if __name__ == "__main__":
    main()
