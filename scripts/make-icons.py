"""Draws the Gym Logger dumbbell icon with cairo.

Usage: python3 scripts/make-icons.py assets VARIANT   (variants: blue, ember, monokai, sand-teal, sand-cream)
Needs: pip install cairocffi
Writes icon.png (1024, full bleed), android-icon-foreground.png (1024, transparent,
within the adaptive-icon safe zone), android-icon-background.png (1024, solid),
android-icon-monochrome.png (1024, white on transparent), favicon.png (48) and
splash-icon.png (1024, transparent).
"""
import math, sys, os
import cairocffi as cairo

VARIANTS = {
    # name: (background, bar, plates, collar)
    'blue':    ('#1565c0', '#f5f5f7', '#f5f5f7', '#f5f5f7'),
    'ember':   ('#1c1c1e', '#e8e8ea', '#ff9f1c', '#e8e8ea'),
    'monokai': ('#272822', '#f8f8f2', '#f92672', '#66d9ef'),
    # Sand theme colours
    'sand-teal':  ('#0f6b66', '#fffcf6', '#f4efe6', '#fffcf6'),
    'sand-cream': ('#f4efe6', '#2b2620', '#0f6b66', '#2b2620'),
}

def rgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) / 255 for i in (0, 2, 4))

def rrect(cr, x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    cr.new_sub_path()
    cr.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    cr.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    cr.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    cr.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    cr.close_path()

def dumbbell(cr, cx, cy, scale, bar, plates, collar):
    """A dumbbell centred at (cx, cy), tilted up to the right; unit length ~1."""
    cr.save()
    cr.translate(cx, cy); cr.rotate(-math.radians(30)); cr.scale(scale, scale)
    # handle
    cr.set_source_rgb(*rgb(bar)); rrect(cr, -0.30, -0.045, 0.60, 0.09, 0.045); cr.fill()
    for side in (-1, 1):
        # collar
        cr.set_source_rgb(*rgb(collar)); rrect(cr, side * 0.30 - (0.05 if side > 0 else 0) + (0 if side > 0 else 0), -0.07, 0.05, 0.14, 0.02)
        cr.fill()
        # big plate, small plate (outside), end cap
        cr.set_source_rgb(*rgb(plates))
        x0 = 0.34 if side > 0 else -0.34 - 0.10
        rrect(cr, x0, -0.26, 0.10, 0.52, 0.04); cr.fill()
        x1 = 0.46 if side > 0 else -0.46 - 0.07
        rrect(cr, x1, -0.19, 0.07, 0.38, 0.035); cr.fill()
        cr.set_source_rgb(*rgb(bar))
        x2 = 0.545 if side > 0 else -0.545 - 0.05
        rrect(cr, x2, -0.045, 0.05, 0.09, 0.03); cr.fill()
    cr.restore()

def render(path, size, variant, *, background=True, foreground=True, mono=False, zoom=1.0):
    bg, bar, plates, collar = VARIANTS[variant]
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, size, size)
    cr = cairo.Context(s)
    if background:
        cr.set_source_rgb(*rgb(bg)); cr.paint()
    if foreground:
        if mono:
            bar = plates = collar = '#ffffff'
        dumbbell(cr, size / 2, size / 2, size * 0.74 * zoom, bar, plates, collar)
    s.write_to_png(path)

def main():
    out, variant = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    render(f'{out}/icon.png', 1024, variant)
    # Adaptive icons: the launcher masks to ~66 % of the canvas, so shrink the art.
    render(f'{out}/android-icon-foreground.png', 1024, variant, background=False, zoom=0.62)
    render(f'{out}/android-icon-background.png', 1024, variant, foreground=False)
    render(f'{out}/android-icon-monochrome.png', 1024, variant, background=False, mono=True, zoom=0.62)
    render(f'{out}/favicon.png', 48, variant)
    render(f'{out}/splash-icon.png', 1024, variant, background=False, zoom=0.62)

if __name__ == '__main__':
    main()
