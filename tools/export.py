"""
Export every card and the board as PNG and PDF files into assets/.
Run it after you change js/data.js so the files match.

  pip install playwright
  python -m playwright install chromium
  python tools/export.py
"""
import csv
import functools
import http.server
import json
import pathlib
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "assets"
PORT = 8799


def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    handler.log_message = lambda *a: None
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main():
    (OUT / "cards").mkdir(parents=True, exist_ok=True)
    (OUT / "print").mkdir(parents=True, exist_ok=True)
    httpd = serve()
    base = f"http://127.0.0.1:{PORT}"
    with sync_playwright() as p:
        browser = p.chromium.launch()

        # card PNGs at 300 dpi poker size (750 x 1050)
        page = browser.new_page(viewport={"width": 1400, "height": 900}, device_scale_factor=3)
        page.goto(f"{base}/gallery.html")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(400)
        for el in page.query_selector_all("[data-export]"):
            name = el.get_attribute("data-export")
            el.query_selector(".card").screenshot(path=str(OUT / "cards" / f"{name}.png"), omit_background=True)

        # card database spreadsheet (matches the proposal's columns)
        rows = page.evaluate("""() => {
          const G = window.GAME, R = window.RENDER;
          const type = { ingredient: "Ingredient", modifier: "Modifier", quick: "Quick-Time", customer: "Customer", chef: "Chef Lead" };
          const desc = (c) => {
            if (c.kind === "ingredient") { const i = R.ING[c.id]; const s = Object.entries(i.stats || {}).map(([k, v]) => `+${v} ${k}`).join(", ");
              return [s, i.text, i.supplemental ? "Supplemental. " + G.supplementalText : ""].filter(Boolean).join(" "); }
            if (c.kind === "modifier") return G.modifierText.replace("{value}", c.sign > 0 ? "+1" : "-1").replace("{attr}", R.ATTR[c.attr].name.toLowerCase());
            if (c.kind === "quick") return R.QT[c.id].text;
            if (c.kind === "customer") return `(${R.CUST[c.id].difficulty}) ` + R.CUST[c.id].text;
            if (c.kind === "chef") return R.CHEF[c.id].text;
          };
          return R.catalog().map((c) => [R.cardName(c).replace("\\u2212", "-"), type[c.kind], desc(c), "TRUE", c.count]);
        }""")
        with open(OUT / "card_database.csv", "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(["Card name", "Card type", "Card description and effects", "Implemented physically", "Number of physical copies"])
            w.writerows(rows)

        # board PNG (3000 x 3000)
        bp = browser.new_page(viewport={"width": 1100, "height": 1100}, device_scale_factor=3)
        bp.set_content(f"""<!doctype html><html><head><base href="{base}/">
          <link rel="stylesheet" href="css/fonts.css"><link rel="stylesheet" href="css/cards.css"><link rel="stylesheet" href="css/board.css">
          <style>body{{margin:0;background:transparent}} #b{{width:1000px}}</style></head>
          <body><div id="b"></div><script src="js/data.js"></script><script src="js/art.js"></script><script src="js/render.js"></script>
          <script>document.getElementById('b').innerHTML = RENDER.boardHTML('print');</script></body></html>""")
        bp.evaluate("document.fonts.ready")
        bp.wait_for_timeout(400)
        bp.query_selector(".board").screenshot(path=str(OUT / "board.png"), omit_background=True)

        # print PDFs
        pdf = browser.new_page()
        jobs = {
            "cards_poker.pdf": "size=poker&copies=all&backs=none&board=none",
            "cards_poker_with_backs.pdf": "size=poker&copies=all&backs=duplex&board=none",
            "cards_index_3x5.pdf": "size=index&copies=all&backs=none&board=none",
            "cards_one_of_each.pdf": "size=poker&copies=one&backs=none&board=none",
            "board_letter.pdf": "board=letter&decks=none",
            "board_4_pages.pdf": "board=poster&decks=none",
            "board_tabloid.pdf": "board=tabloid&decks=none",
        }
        for name, q in jobs.items():
            pdf.goto(f"{base}/print.html?{q}")
            pdf.evaluate("document.fonts.ready")
            pdf.wait_for_timeout(500)
            pdf.pdf(path=str(OUT / "print" / name), prefer_css_page_size=True, print_background=True)

        # rulebook PDF (the digital board's How to play button opens this)
        rb = browser.new_page()
        rb.goto(f"{base}/rulebook.html")
        rb.evaluate("document.fonts.ready")
        rb.wait_for_timeout(500)
        rb.pdf(path=str(ROOT / "rulebook.pdf"), prefer_css_page_size=True, print_background=True)

        browser.close()
    httpd.shutdown()
    print("Exported to", OUT)


if __name__ == "__main__":
    main()
