"""Construction des PDF du dossier RIPOSE x BEC.
Source : industrial/docs_src/PDFxx_*.md (Markdown pandoc + bloc YAML).
Marqueurs : {{T:nom_tableau}}  {{V:expression python}}  {{IMG:chemin relatif à out/|légende|largeur%}}
Pipeline : Markdown -> (marqueurs) -> pandoc HTML5 (sommaire) -> Chromium (Playwright) PDF A4 avec
en-tête/pied de page (n° document, révision, pagination, mention de confidentialité)."""
import os, re, sys, subprocess, json, glob, html
import yaml
import tables, calc
from tables import M, f0, f1, f2

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC = os.path.join(ROOT, "docs_src")
OUT = os.path.join(ROOT, "out")
CONF = "DOCUMENT CONFIDENTIEL — RIPOSE — DOSSIER DE PRÉCONCEPTION DESTINÉ À BEC — NON LIBÉRÉ POUR FABRICATION"
REQUIRED = ["Hypothèses", "Points à valider"]

CTX = dict(M=M, calc=calc, tables=tables, f0=f0, f1=f1, f2=f2)


def expand(text, docnum):
    def t(mo):
        return "\n\n" + tables.render(mo.group(1).strip()) + "\n\n"
    def v(mo):
        return str(eval(mo.group(1), CTX))
    def img(mo):
        parts = mo.group(1).split("|")
        p = parts[0].strip(); cap = parts[1].strip() if len(parts) > 1 else ""; w = parts[2].strip() if len(parts) > 2 else "100%"
        full = os.path.join(OUT, p)
        if not os.path.exists(full):
            raise FileNotFoundError(f"{docnum}: image introuvable {p}")
        return f'\n\n<figure><img src="file://{full}" style="width:{w}"/><figcaption>{html.escape(cap)}</figcaption></figure>\n\n'
    text = re.sub(r"\{\{T:([^}]+)\}\}", t, text)
    text = re.sub(r"\{\{IMG:([^}]+)\}\}", img, text)
    text = re.sub(r"\{\{V:([^}]+)\}\}", v, text)
    return text


CSS = """
@page { size: A4; margin: 22mm 15mm 20mm 15mm; }
body { font-family: 'DejaVu Sans', Arial, sans-serif; font-size: 9.6pt; line-height: 1.38; color: #1b1f23; }
h1 { font-size: 17pt; color: #0f2a3d; border-bottom: 2px solid #0f2a3d; padding-bottom: 3px; margin-top: 18px; page-break-before: always; }
h1.nobreak, .cover + h1 { page-break-before: avoid; }
h2 { font-size: 13pt; color: #0f2a3d; margin-top: 16px; }
h3 { font-size: 11pt; color: #2f6f8f; }
h1, h2, h3, h4 { break-after: avoid; page-break-after: avoid; }
h4 { font-size: 10pt; }
table { border-collapse: collapse; width: 100%; margin: 6px 0 12px; font-size: 7.6pt; page-break-inside: auto; }
tr { page-break-inside: avoid; }
th { background: #0f2a3d; color: #fff; padding: 3px 4px; text-align: left; vertical-align: bottom; }
td { border-bottom: 1px solid #d5dde5; padding: 2.5px 4px; vertical-align: top; }
tr:nth-child(even) td { background: #f5f8fa; }
code { font-size: 8.5pt; background: #f2f4f6; padding: 0 2px; }
pre { background: #f2f4f6; padding: 6px; font-size: 7.8pt; white-space: pre-wrap; }
figure { margin: 8px 0; text-align: center; page-break-inside: avoid; }
figure img { max-width: 100%; border: 1px solid #ccd; }
figcaption { font-size: 8pt; color: #555; margin-top: 2px; }
blockquote { border-left: 4px solid #c0392b; margin: 8px 0; padding: 4px 10px; background: #fdf3f2; }
.cover { position: relative; }
.cover .band { background: #0f2a3d; color: #fff; padding: 16mm 14mm 10mm; margin: -2mm -2mm 0; }
.cover .logo { font-size: 40pt; font-weight: bold; letter-spacing: 6px; }
.cover .tag { font-size: 11pt; color: #cfe3ef; letter-spacing: 2px; }
.cover .doc { font-size: 22pt; margin-top: 10mm; font-weight: bold; color: #0f2a3d; }
.cover .sub { font-size: 12pt; color: #2f6f8f; margin-top: 4mm; }
.cover table.meta { width: 70%; margin-top: 8mm; font-size: 10pt; }
.cover table.meta td { padding: 4px 6px; }
.cover .conf { margin-top: 8mm; border: 2px solid #c0392b; color: #c0392b; padding: 6px; font-weight: bold; text-align: center; font-size: 10pt; }
nav#TOC { page-break-after: always; }
nav#TOC ul { list-style: none; padding-left: 12px; }
nav#TOC > ul > li { margin-top: 4px; font-weight: bold; }
nav#TOC li li { font-weight: normal; }
nav#TOC a { color: #1b1f23; text-decoration: none; }
.status { display: inline-block; padding: 0 4px; border-radius: 3px; font-size: 8pt; }
.warn { background: #fff4e5; border-left: 4px solid #f0ad4e; padding: 4px 10px; margin: 8px 0; }
"""


def cover(meta):
    hist = meta.get("history", [["A", "2026-12-15", "Première émission (préconception)", "RIPOSE Industrial Engineering", "Non libéré"]])
    rows = "".join(f"<tr><td>{html.escape(str(h[0]))}</td><td>{html.escape(str(h[1]))}</td><td>{html.escape(str(h[2]))}</td>"
                   f"<td>{html.escape(str(h[3]))}</td><td>{html.escape(str(h[4]))}</td></tr>" for h in hist)
    return f"""<div class="cover"><div class="band"><div class="logo">RIPOSE</div><div class="tag">EXPERIENCE YOUR BEST SLEEP · REST BEYOND EXTREMES</div>
<div style="margin-top:6mm;font-size:10pt;color:#cfe3ef">RIPOSE Industrial Engineering — projet fondé par Baptiste Krempff</div></div>
<div class="doc">{html.escape(meta['docnum'])} — {html.escape(meta['title'])}</div><div class="sub">{html.escape(meta.get('subtitle', 'Dossier de conception, prototypage et industrialisation — BEC × RIPOSE'))}</div>
<table class="meta"><tr><td><b>N° document</b></td><td>{html.escape(meta['ref'])}</td></tr><tr><td><b>Révision</b></td><td>{meta.get('rev', 'A')}</td></tr>
<tr><td><b>Date</b></td><td>{meta.get('date', '2026-12-15')}</td></tr><tr><td><b>Statut</b></td><td>{html.escape(meta.get('status', 'Préconception — pour revue BEC — NON LIBÉRÉ POUR FABRICATION'))}</td></tr>
<tr><td><b>Destinataire</b></td><td>BEC (étude de faisabilité et devis industriel)</td></tr><tr><td><b>Émetteur</b></td><td>RIPOSE</td></tr></table>
<h3 style="margin-top:10mm">Historique des modifications</h3><table><tr><th>Rév.</th><th>Date</th><th>Objet</th><th>Rédaction</th><th>Statut</th></tr>{rows}</table>
<p style="font-size:8.5pt;color:#555;margin-top:6mm">Conventions : cotes en mm ; référentiel O = coin extérieur avant-droit au sol, +X avant→arrière, +Y droite→gauche, +Z haut.
Statuts d'exigence : Définie · Hypothèse · Calcul préliminaire · À valider par BEC · À valider par un spécialiste · À tester · Non résolue.
Aucune certification, aucun résultat d'essai et aucune référence fournisseur ne sont revendiqués dans ce document.</p>
<div class="conf">{CONF}</div></div>"""


def build_one(md_path, pdf_dir, html_dir):
    raw = open(md_path, encoding="utf-8").read()
    m = re.match(r"^---\n(.*?)\n---\n", raw, re.S)
    meta = yaml.safe_load(m.group(1)); body = raw[m.end():]
    for req in REQUIRED:
        if not re.search(r"^#+ .*" + req, body, re.M | re.I):
            print(f"  ! {meta['docnum']} : section « {req} » absente", file=sys.stderr)
    body = expand(body, meta["docnum"])
    tmp_md = os.path.join(html_dir, os.path.basename(md_path))
    open(tmp_md, "w", encoding="utf-8").write(body)
    css_path = os.path.join(html_dir, "style.css")
    open(css_path, "w").write(CSS)
    before = os.path.join(html_dir, "cover_" + meta["ref"] + ".html")
    open(before, "w").write(cover(meta))
    out_html = os.path.join(html_dir, meta["ref"] + ".html")
    subprocess.run(["pandoc", tmp_md, "-f", "markdown+pipe_tables+raw_html-implicit_figures", "-t", "html5", "-s", "--toc", "--toc-depth=2",
                    "--metadata", f"title={meta['ref']}", "--metadata", "pagetitle=" + meta["ref"], "-c", css_path,
                    "--include-before-body", before, "-o", out_html, "--variable", "toc-title=Sommaire"], check=True)
    h = open(out_html, encoding="utf-8").read()
    h = re.sub(r'<header id="title-block-header">.*?</header>', "", h, flags=re.S)
    # placer le sommaire après la page de garde
    toc = re.search(r'<nav id="TOC".*?</nav>', h, re.S)
    if toc:
        h = h.replace(toc.group(0), "")
        h = h.replace('<div class="conf">' + CONF + '</div></div>', '<div class="conf">' + CONF + '</div></div>' + "<div style='page-break-before:always'></div>" + toc.group(0), 1)
    open(out_html, "w", encoding="utf-8").write(h)
    pdf = os.path.join(pdf_dir, f"{meta['ref']}_{meta['slug']}.pdf")
    head = (f"<div style='font-size:7px;width:100%;margin:0 15mm;display:flex;justify-content:space-between;color:#0f2a3d;font-family:DejaVu Sans'>"
            f"<span><b>RIPOSE</b> · {html.escape(meta['docnum'])} — {html.escape(meta['title'])}</span><span>{meta['ref']} · Rév. {meta.get('rev','A')} · {meta.get('date','2026-12-15')}</span></div>")
    foot = (f"<div style='font-size:6.5px;width:100%;margin:0 15mm;display:flex;justify-content:space-between;color:#c0392b;font-family:DejaVu Sans'>"
            f"<span>{CONF}</span><span style='color:#333'>Page <span class='pageNumber'></span> / <span class='totalPages'></span></span></div>")
    return dict(html=out_html, pdf=pdf, head=head, foot=foot), meta


def main(only=None):
    pdf_dir = os.path.join(OUT, "pdf"); html_dir = os.path.join(OUT, "_html")
    os.makedirs(pdf_dir, exist_ok=True); os.makedirs(html_dir, exist_ok=True)
    files = sorted(glob.glob(os.path.join(SRC, "PDF*.md")))
    if only:
        files = [f for f in files if any(os.path.basename(f).startswith(o) for o in only)]
    jobs = []
    for f in files:
        job, meta = build_one(f, pdf_dir, html_dir)
        jobs.append(job)
    jf = os.path.join(html_dir, "jobs.json")
    json.dump(jobs, open(jf, "w"))
    subprocess.run(["node", os.path.join(os.path.dirname(__file__), "html2pdf.js"), jf], check=True)
    from pypdf import PdfReader
    res = []
    for j in jobs:
        n = len(PdfReader(j["pdf"]).pages)
        print(f"{os.path.basename(j['pdf'])} : {n} pages")
        res.append((j["pdf"], n))
    return res


if __name__ == "__main__":
    main(sys.argv[1:] or None)
