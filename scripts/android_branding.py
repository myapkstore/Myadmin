#!/usr/bin/env python3
"""Replace the default Capacitor launcher icon and splash screen with the brand logo.

usage: android_branding.py <brand_dir containing logo.png> [android res dir]
Run AFTER `npx cap add android` and BEFORE building.
"""
import glob, os, sys
from PIL import Image, ImageDraw

brand = sys.argv[1]
res = sys.argv[2] if len(sys.argv) > 2 else 'android/app/src/main/res'
logo = Image.open(os.path.join(brand, 'logo.png')).convert('RGBA')
bg = logo.getpixel((3, 3))[:3]                     # the logo's own dark corner colour
bg_hex = '#%02X%02X%02X' % bg
LANCZOS = Image.Resampling.LANCZOS

# 1. drop the template launcher icons (ic_launcher*, any folder)
for p in glob.glob(os.path.join(res, '**', 'ic_launcher*'), recursive=True):
    if os.path.isfile(p):
        os.remove(p)

# 2. legacy + round + adaptive foreground PNGs for every density
for density, mult in {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}.items():
    d = os.path.join(res, f'mipmap-{density}')
    os.makedirs(d, exist_ok=True)

    s = round(48 * mult)
    legacy = logo.resize((s, s), LANCZOS)
    legacy.save(os.path.join(d, 'ic_launcher.png'))

    big = Image.new('RGBA', (s * 4, s * 4), bg + (255,))   # supersample the circle mask for smooth edges
    inset = round(s * 4 * 0.90)                              # keep the text clear of the circular crop
    big.paste(logo.resize((inset, inset), LANCZOS), ((s * 4 - inset) // 2, (s * 4 - inset) // 2))
    mask = Image.new('L', big.size, 0)
    ImageDraw.Draw(mask).ellipse((0, 0, big.size[0] - 1, big.size[1] - 1), fill=255)
    round_icon = Image.new('RGBA', big.size, (0, 0, 0, 0))
    round_icon.paste(big, (0, 0), mask)
    round_icon.resize((s, s), LANCZOS).save(os.path.join(d, 'ic_launcher_round.png'))

    canvas = round(108 * mult)                      # adaptive icon layer is 108dp; keep logo in the 66% safe zone
    inner = round(canvas * 0.66)
    fg = Image.new('RGBA', (canvas, canvas), (0, 0, 0, 0))
    fg.paste(logo.resize((inner, inner), LANCZOS), ((canvas - inner) // 2, (canvas - inner) // 2))
    fg.save(os.path.join(d, 'ic_launcher_foreground.png'))

# 3. adaptive icon definition + background colour
anydpi = os.path.join(res, 'mipmap-anydpi-v26')
os.makedirs(anydpi, exist_ok=True)
xml = ('<?xml version="1.0" encoding="utf-8"?>\n'
       '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
       '    <background android:drawable="@color/brand_icon_background"/>\n'
       '    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n'
       '</adaptive-icon>\n')
for name in ('ic_launcher.xml', 'ic_launcher_round.xml'):
    open(os.path.join(anydpi, name), 'w').write(xml)
os.makedirs(os.path.join(res, 'values'), exist_ok=True)
open(os.path.join(res, 'values', 'brand_colors.xml'), 'w').write(
    f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="brand_icon_background">{bg_hex}</color>\n</resources>\n')

# 4. splash screens: same size as the template's, logo centred on the brand colour
n = 0
for p in glob.glob(os.path.join(res, '**', 'splash*.png'), recursive=True):
    w, h = Image.open(p).size
    side = round(min(w, h) * 0.42)
    img = Image.new('RGB', (w, h), bg)
    img.paste(logo.resize((side, side), LANCZOS).convert('RGB'), ((w - side) // 2, (h - side) // 2))
    img.save(p)
    n += 1
# 5. Android 12+ system splash: use the brand colour behind the launcher icon
styles = os.path.join(res, 'values', 'styles.xml')
if os.path.isfile(styles):
    t = open(styles).read()
    item = '<item name="windowSplashScreenBackground">@color/brand_icon_background</item>'
    marker = '<style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">'
    if marker in t and item not in t:
        open(styles, 'w').write(t.replace(marker, marker + '\n        ' + item))

print(f'branding applied: icons for 5 densities, {n} splash image(s), background {bg_hex}')
