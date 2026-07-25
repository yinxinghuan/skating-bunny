from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "_production" / "poster-source.webp"
OUTPUT = ROOT / "public" / "poster.png"
THUMB = ROOT / "_production" / "poster-thumb.png"

image = (
    Image.open(SOURCE)
    .convert("RGB")
    .crop((42, 42, 982, 982))
    .resize((1024, 1024), Image.Resampling.LANCZOS)
)

veil = Image.new("RGBA", image.size, (0, 0, 0, 0))
pixels = veil.load()
for y in range(270):
    alpha = round(170 * (1 - y / 270) ** 1.65)
    for x in range(1024):
        pixels[x, y] = (10, 12, 14, alpha)
image = Image.alpha_composite(image.convert("RGBA"), veil)

draw = ImageDraw.Draw(image)
title = ImageFont.truetype("/System/Library/Fonts/Supplemental/Andale Mono.ttf", 61)
small = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 14)
draw.text((52, 38), "ALTERU / ICE STUDY 05", font=small, fill=(123, 238, 255, 220))
draw.multiline_text(
    (48, 61),
    "SKATING /\nBUNNY",
    font=title,
    fill=(245, 251, 251, 255),
    spacing=-14,
)

rgb = image.convert("RGB")
rgb.quantize(
    colors=256,
    method=Image.Quantize.MEDIANCUT,
    dither=Image.Dither.FLOYDSTEINBERG,
).save(OUTPUT, "PNG", optimize=True)
rgb.resize((160, 160), Image.Resampling.LANCZOS).save(
    THUMB, "PNG", optimize=True
)
