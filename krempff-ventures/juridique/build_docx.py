"""Convertit juridique/sources/*.md en Word, avec un bandeau PROJET sur chaque page. Usage : python3 build_docx.py"""
import re
from pathlib import Path
from docx import Document
from docx.enum.text import WD_COLOR_INDEX
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor
HERE = Path(__file__).parent; NIGHT = RGBColor(11, 27, 51); RED = RGBColor(0x9A, 0x1F, 0x1F)
def runs(p, text):
    for t in re.split(r"(\*\*.+?\*\*|\*[^*]+\*|\[[^\]]+\])", text):
        if not t: continue
        if t.startswith("**"): p.add_run(t[2:-2]).bold = True
        elif t.startswith("*"): p.add_run(t[1:-1]).italic = True
        elif t == "[ ]": p.add_run("☐").font.name = "DejaVu Sans"
        elif t.startswith("["): p.add_run(t).font.highlight_color = WD_COLOR_INDEX.YELLOW
        else: p.add_run(t)
def field(p, code):
    for typ, txt in (("begin", None), (None, code), ("end", None)):
        r = p.add_run(); e = OxmlElement("w:fldChar" if typ else "w:instrText")
        if typ: e.set(qn("w:fldCharType"), typ)
        else: e.text = txt
        r._r.append(e)
for f in sorted((HERE / "sources").glob("*.md")):
    d = Document(); s = d.sections[0]; s.page_width, s.page_height = Cm(21), Cm(29.7); s.left_margin = s.right_margin = Cm(2.3); s.top_margin = Cm(2.6); s.bottom_margin = Cm(2)
    st = d.styles["Normal"]; st.font.name = "Arial"; st.font.size = Pt(10.5); st.paragraph_format.space_after = Pt(6); st.paragraph_format.line_spacing = 1.12
    for n, z in (("Title", 21), ("Heading 1", 13)):
        x = d.styles[n]; x.font.name = "Arial"; x.font.size = Pt(z); x.font.bold = True; x.font.color.rgb = NIGHT; x.paragraph_format.keep_with_next = True
        rf = x.element.get_or_add_rPr().find(qn("w:rFonts"))
        if rf is not None:
            for a in list(rf.attrib): del rf.attrib[a]
            for a in ("ascii", "hAnsi", "cs", "eastAsia"): rf.set(qn(f"w:{a}"), "Arial")
        b = x.element.find(qn("w:pPr")).find(qn("w:pBdr"))
        if b is not None: b.getparent().remove(b)
    d.styles["Heading 1"].paragraph_format.space_before = Pt(14); d.styles["Heading 1"].paragraph_format.space_after = Pt(4)
    h = s.header.paragraphs[0]; r = h.add_run("PROJET NON VALIDÉ. NE PAS SIGNER. À faire relire par un professionnel du droit français."); r.bold = True; r.font.size = Pt(8.5); r.font.color.rgb = RED
    p = s.footer.paragraphs[0]; p.add_run("KREMPFF VENTURES, document de travail, page "); field(p, "PAGE")
    for r in p.runs: r.font.size = Pt(8)
    lines = f.read_text().splitlines(); i = 0
    while i < len(lines):
        l = lines[i].strip(); i += 1
        if not l: continue
        if l.startswith("# "): d.add_paragraph(l[2:], style="Title"); d.core_properties.title = l[2:] + " (projet)"
        elif l.startswith("## "): d.add_paragraph(l[3:], style="Heading 1")
        elif l.startswith("- "): runs(d.add_paragraph(style="List Bullet"), l[2:])
        elif l.startswith("|"):
            rows = [l]
            while i < len(lines) and lines[i].startswith("|"): rows.append(lines[i]); i += 1
            rows = [[c.strip() for c in x.strip("|").split("|")] for x in rows if not re.match(r"^\|[-| ]+\|$", x)]
            t = d.add_table(len(rows), len(rows[0]), style="Table Grid")
            for a, row in enumerate(rows):
                for b, c in enumerate(row):
                    q = t.cell(a, b).paragraphs[0]; runs(q, c); q.paragraph_format.space_after = Pt(3); q.paragraph_format.space_before = Pt(3)
                    for r in q.runs: r.font.size = Pt(9); r.bold = r.bold or a == 0
                    if a == 0: z = OxmlElement("w:shd"); z.set(qn("w:val"), "clear"); z.set(qn("w:fill"), "E4E8EE"); t.cell(a, b)._tc.get_or_add_tcPr().append(z)
            tr = t.rows[0]._tr.get_or_add_trPr(); e = OxmlElement("w:tblHeader"); tr.append(e); d.add_paragraph().paragraph_format.space_after = Pt(2)
        else: runs(d.add_paragraph(), l)
    d.core_properties.author = "KREMPFF VENTURES"; d.save(HERE / f"{f.stem}-PROJET.docx")
