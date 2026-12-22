"""Télécharge les ressources des rendus dans $RS_ASSETS (non versionnées, env. 45 Mo)."""
import os, pathlib, urllib.request
AS = pathlib.Path(os.environ.get("RS_ASSETS", pathlib.Path(__file__).parent/"assets"))
PH = "https://dl.polyhaven.org/file/ph-assets/"
FILES = {"pier.hdr": PH+"HDRIs/hdr/4k/bell_park_pier_4k.hdr", "wood_d.jpg": PH+"Textures/jpg/2k/weathered_planks/weathered_planks_diff_2k.jpg", "wood_n.jpg": PH+"Textures/jpg/2k/weathered_planks/weathered_planks_nor_gl_2k.jpg", "wood_r.jpg": PH+"Textures/jpg/2k/weathered_planks/weathered_planks_rough_2k.jpg",
 "shoe.glb": "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/MaterialsVariantsShoe/glTF-Binary/MaterialsVariantsShoe.glb"}
if __name__ == "__main__":
    AS.mkdir(parents=True, exist_ok=True)
    for f, u in FILES.items():
        if not (AS/f).exists(): AS.joinpath(f).write_bytes(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "asset-fetch"})).read())
        print("OK", f)
