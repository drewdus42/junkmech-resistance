"""Generate JunkMech Resistance Android launcher icons (adaptive, round, and legacy mipmaps)."""
from pathlib import Path
import math
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / "android" / "app" / "src" / "main" / "res"
S = 1024


def draw_icon(size=S, with_bg=True):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    k = size / 512.0

    if with_bg:
        bg = Image.new("RGBA", (size, size), (30, 23, 38, 255))
        bd = ImageDraw.Draw(bg)
        for r in range(36, 0, -1):
            t = r / 36.0
            col = (
                int(30 + 48 * (1 - t)),
                int(23 + 22 * (1 - t)),
                int(38 + 68 * (1 - t)),
                255,
            )
            rad = int(size * 0.72 * t)
            cx, cy = int(size * 0.5), int(size * 0.38)
            bd.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=col)
        # Subtle hazard stripe bar at bottom
        stripe_y = int(430 * k)
        bd.rectangle([0, stripe_y, size, size], fill=(28, 22, 30, 255))
        for i in range(-2, 12):
            x0 = i * 58 * k
            bd.polygon(
                [
                    (x0, stripe_y),
                    (x0 + 28 * k, stripe_y),
                    (x0 - 8 * k, size),
                    (x0 - 36 * k, size),
                ],
                fill=(235, 168, 38, 70),
            )
        img = bg

    def poly(dr, pts, fill, outline=None, width=3):
        scaled = [(x * k, y * k) for x, y in pts]
        dr.polygon(scaled, fill=fill)
        if outline:
            dr.line(scaled + [scaled[0]], fill=outline, width=max(1, int(width * k)))

    # Purple crystal aura glow behind the mech crown
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([136 * k, 52 * k, 376 * k, 250 * k], fill=(196, 68, 255, 185))
    glow = glow.filter(ImageFilter.GaussianBlur(radius=22 * k))
    img.alpha_composite(glow)

    d = ImageDraw.Draw(img)

    # Jagged glowing purple alien crystal cluster erupting from the mech roof
    crystals = [
        ([(256, 48), (284, 118), (272, 188), (240, 188), (228, 118)], (226, 132, 255, 255), (250, 214, 255, 255)),
        ([(256, 48), (284, 118), (256, 178)], (246, 192, 255, 255), None),
        ([(192, 82), (228, 126), (232, 192), (198, 188), (182, 132)], (188, 84, 255, 255), (240, 188, 255, 255)),
        ([(320, 82), (330, 132), (314, 188), (280, 192), (284, 126)], (202, 96, 255, 255), (240, 188, 255, 255)),
        ([(152, 126), (186, 152), (194, 198), (162, 194)], (156, 58, 238, 255), (225, 162, 255, 255)),
        ([(360, 126), (350, 194), (318, 198), (326, 152)], (156, 58, 238, 255), (225, 162, 255, 255)),
    ]
    for pts, fill, out in crystals:
        poly(d, pts, fill, out, 3)

    # Mismatched junkyard car-fender shoulders (olive green left, rusted red right)
    poly(d, [(86, 214), (154, 192), (162, 314), (96, 332), (76, 268)], (102, 126, 86, 255), (36, 28, 34, 255), 5)
    poly(d, [(426, 214), (358, 192), (350, 314), (416, 332), (436, 268)], (186, 66, 40, 255), (36, 28, 34, 255), 5)

    # Heavy junkyard cab body (ochre/orange salvaged truck steel)
    poly(d, [(154, 172), (358, 172), (372, 358), (336, 396), (176, 396), (140, 358)], (218, 134, 44, 255), (34, 24, 30, 255), 6)
    poly(d, [(168, 172), (344, 172), (354, 206), (158, 206)], (244, 178, 62, 255), None)

    # Roll-cage cockpit window & dark interior
    poly(d, [(178, 206), (334, 206), (342, 294), (170, 294)], (38, 34, 44, 255), (72, 68, 76, 255), 5)
    # Goggled pilot silhouette inside roll-cage
    d.ellipse([228 * k, 218 * k, 284 * k, 274 * k], fill=(104, 122, 82, 255), outline=(28, 24, 30, 255), width=max(1, int(3 * k)))
    d.rounded_rectangle([232 * k, 238 * k, 280 * k, 256 * k], radius=6 * k, fill=(176, 242, 216, 255), outline=(28, 24, 30, 255), width=max(1, int(3 * k)))

    # Roll-cage crossbars & glowing purple conduits
    d.line([(178 * k, 206 * k), (170 * k, 294 * k)], fill=(214, 120, 255, 255), width=max(2, int(6 * k)))
    d.line([(334 * k, 206 * k), (342 * k, 294 * k)], fill=(214, 120, 255, 255), width=max(2, int(6 * k)))

    # Front appliance chest module (washing machine porthole + truck radiator grille)
    d.rounded_rectangle([196 * k, 302 * k, 316 * k, 388 * k], radius=12 * k, fill=(232, 226, 204, 255), outline=(36, 28, 34, 255), width=max(1, int(5 * k)))
    d.ellipse([222 * k, 316 * k, 290 * k, 380 * k], fill=(54, 62, 72, 255), outline=(172, 176, 178, 255), width=max(2, int(7 * k)))
    d.ellipse([236 * k, 330 * k, 276 * k, 366 * k], fill=(208, 108, 255, 255))

    # Glowing amber headlights flanking the chest
    for hx in (164, 348):
        r = 16 * k
        d.ellipse([hx * k - r, 342 * k - r, hx * k + r, 342 * k + r], fill=(255, 222, 122, 255), outline=(38, 28, 32, 255), width=max(1, int(4 * k)))

    # Twin lower leg struts
    for lx0, lx1 in ((158, 214), (298, 354)):
        d.rounded_rectangle([lx0 * k, 396 * k, lx1 * k, 456 * k], radius=8 * k, fill=(116, 118, 122, 255), outline=(32, 24, 30, 255), width=max(1, int(5 * k)))

    return img


def rounded_icon(img, size, radius_ratio=0.22):
    out = img.resize((size, size), Image.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * radius_ratio), fill=255)
    out.putalpha(mask)
    return out


def circle_icon(img, size):
    out = img.resize((size, size), Image.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, size - 1, size - 1], fill=255)
    out.putalpha(mask)
    return out


def main():
    RES.mkdir(parents=True, exist_ok=True)
    master = draw_icon(S, with_bg=True)
    legacy = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
    for dens, sz in legacy.items():
        folder = RES / f"mipmap-{dens}"
        folder.mkdir(parents=True, exist_ok=True)
        rounded_icon(master, sz).save(folder / "ic_launcher.png")
        circle_icon(master, sz).save(folder / "ic_launcher_round.png")

    fg_art = draw_icon(S, with_bg=False)
    fg = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    inner = fg_art.resize((int(S * 0.66), int(S * 0.66)), Image.LANCZOS)
    off = (S - inner.width) // 2
    fg.alpha_composite(inner, (off, off))
    fg_sizes = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}
    for dens, sz in fg_sizes.items():
        folder = RES / f"mipmap-{dens}"
        fg.resize((sz, sz), Image.LANCZOS).save(folder / "ic_launcher_foreground.png")

    anydpi = RES / "mipmap-anydpi-v26"
    anydpi.mkdir(parents=True, exist_ok=True)
    xml = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
        '    <background android:drawable="@color/junkmech_bg" />\n'
        '    <foreground android:drawable="@mipmap/ic_launcher_foreground" />\n'
        '</adaptive-icon>\n'
    )
    (anydpi / "ic_launcher.xml").write_text(xml, encoding="utf-8")
    (anydpi / "ic_launcher_round.xml").write_text(xml, encoding="utf-8")
    print("Generated JunkMech Resistance Android mipmap icons.")


if __name__ == "__main__":
    main()
