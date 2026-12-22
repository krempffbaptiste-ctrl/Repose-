# RIPOSE COCOON concept renders

Source of the images in `public/connect/`. They are original 3D concepts, not photographs or manufacturing
drawings: the site always labels them "Rendu 3D de concept, image non contractuelle".

Render with Blender's Python module (`pip install bpy pillow`):

    python render.py -- <essential|signature|pro> <studio|room|detail> out.png <width> <height> <samples>
    python render.py -- trio roomtrio range.png 2400 1200 110

Then convert the PNG files to WebP under `public/connect/<model>-<view>.webp` (`range.webp` for the trio).
