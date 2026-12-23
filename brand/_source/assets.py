"""Logo vectoriel (texte converti en tracés), pictogrammes. Sortie: ../assets"""
import os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
H=os.path.dirname(os.path.abspath(__file__)); A=H+"/../assets"
NAVY,SKY,WHITE,OAK="#12284C","#BFDDF2","#FFFFFF","#C99F6E"
def path(s,font,size,x,y,track=0):
    f=TTFont(f"{H}/fonts/{font}"); gs=f.getGlyphSet(); cm=f.getBestCmap(); k=size/f["head"].unitsPerEm; d=""
    for c in s:
        g=cm[ord(c)]; p=SVGPathPen(gs,lambda v:f"{v:.2f}".rstrip("0").rstrip(".")); gs[g].draw(TransformPen(p,(k,0,0,-k,x,y))); d+=p.getCommands(); x+=gs[g].width*k+track
    return d,x-track
def mark(bg,moon,line,tx=0,ty=0,k=1):
    return f'<g transform="translate({tx} {ty}) scale({k})"><circle cx="16" cy="16" r="15" fill="{bg}"/><path d="M16 7.5a8.5 8.5 0 1 0 6.9 13.5A7 7 0 0 1 16 7.5Z" fill="{moon}"/><rect x="6" y="22" width="20" height="1.6" rx=".8" fill="{line}"/></g>'
def svg(w,h,b): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.0f} {h:.0f}" role="img" aria-label="RIPOSE">{b}</svg>\n'
def out(n,s): open(f"{A}/{n}.svg","w").write(s)
V={"couleur":(NAVY,WHITE,OAK,NAVY),"negatif":(WHITE,NAVY,OAK,WHITE),"mono-marine":(NAVY,WHITE,WHITE,NAVY),"mono-blanc":(WHITE,NAVY,NAVY,WHITE)}
for n,(bg,mo,li,tx) in V.items():
    out(f"logo/ripose-symbole-{n}",svg(32,32,mark(bg,mo,li)))
    d,x=path("RIPOSE","fraunces-500.ttf",44,80,47,8.4); out(f"logo/ripose-horizontal-{n}",svg(x+2,64,mark(bg,mo,li,0,0,2)+f'<path d="{d}" fill="{tx}"/>'))
    d,x=path("RIPOSE","fraunces-500.ttf",44,0,150,8.4); m=(x-104)/2; out(f"logo/ripose-vertical-{n}",svg(x+1,156,mark(bg,mo,li,m,0,3.25)+f'<path d="{d}" fill="{tx}"/>'))
    d,x=path("RIPOSE","fraunces-500.ttf",44,80,47,8.4); e,x2=path("STORE","Inter-Medium.otf",19,x+22,46.4,3.6); out(f"logo/ripose-store-{n}",svg(x2+2,64,mark(bg,mo,li,0,0,2)+f'<path d="{d}{e}" fill="{tx}"/>'))
# pictos : un cercle, une ligne d'horizon, un trait de 2 px
L='<path d="M6 38h36"/>'
P={"welcome":'<path d="M14 38V20a10 10 0 0 1 20 0v18"/><circle cx="24" cy="22" r="3.2"/>'+L,
"rest":'<path d="M24 9a12.5 12.5 0 1 0 11.6 17.2A10.4 10.4 0 0 1 24 9Z"/>'+L,
"food":'<path d="M12 18h20v9a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8ZM32 20.5h2.500a4 4 0 0 1 0 8H32M18 8.500c-1.600 2 1.600 3.500 0 5.500M26 8.500c-1.600 2 1.600 3.500 0 5.500"/>'+L,
"wellness":'<path d="M24 34c-8.500-2-12-9-12-16 5 .3 9.500 2.500 12 7 2.500-4.500 7-6.700 12-7 0 7-3.500 14-12 16ZM24 25c-3-5.500-3-11 0-16 3 5 3 10.500 0 16"/>'+L,
"mind":'<path d="M24 14.500c-4-3-9-3.700-14-3v19.500c5-.7 10 0 14 3 4-3 9-3.700 14-3V11.500c-5-.7-10 0-14 3ZM24 14.500V34"/>'+L}
for k,b in P.items():
    for n,c in (("marine",NAVY),("blanc",WHITE)):
        open(f"{A}/pictos/{k}-{n}.svg","w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="{c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{b}</svg>\n')
