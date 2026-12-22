"""Recadrages pour PowerPoint : images/{nom}.jpg -> png/{nom}-{c|v}.jpg (couverture / vignette)"""
from PIL import Image
import os
H=os.path.dirname(os.path.abspath(__file__)); X={"welcome":.45,"facade":.5,"axo":.55,"food":.4,"mind":.6,"gallery":.4}
for n in ("axo","facade","rest","welcome","food","mind","wellness","gallery"):
    im=Image.open(f"{H}/../assets/images/{n}.jpg")
    for k,r in (("c",6.983/7.5),("v",6.6/4.75)):
        w,h=im.size; W=h*r; x=(w-W)*X.get(n,.5); im.crop((round(x),0,round(x+W),h)).save(f"{H}/png/{n}-{k}.jpg",quality=86)
