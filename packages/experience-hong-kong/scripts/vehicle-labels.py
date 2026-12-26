"""Render the tram advert, route display and cab lettering as WebP textures."""

import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("font", help="Path to NotoSerifCJKhk-Bold.otf")
parser.add_argument("output", type=Path, help="Directory for five WebP files")
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)


def poster(name, width, height, background, rows):
    canvas = Image.new("RGB", (width, height), background)
    draw = ImageDraw.Draw(canvas)
    for x, y, text, size, color in rows:
        font = ImageFont.truetype(args.font, size)
        draw.text((x, y), text, fill=color, anchor="mm", font=font)
    canvas.save(args.output / (name + ".webp"), quality=94)


poster("tea", 2048, 256, "#f4ca83", [
    (300, 109, "南 海 堂", 157, "#9c2226"),
    (300, 215, "S O U T H   S E A   T E A", 35, "#2a442b"),
    (1020, 116, "古 法 涼 茶", 148, "#123b31"),
    (1730, 82, "清熱解渴", 83, "#9c2226"),
    (1730, 183, "四季常備", 83, "#9c2226"),
])
poster("route", 512, 128, "#102829", [(256, 64, "17   中 環    CENTRAL", 42, "#fce8ac")])
poster("taxi", 256, 96, "#f2e6cd", [(128, 43, "TAXI", 83, "#aa1818")])
poster("door", 256, 160, "#bf1318", [
    (128, 45, "的 士", 85, "white"),
    (128, 125, "T A X I", 46, "white"),
])
poster("plate", 256, 64, "#ddd9c7", [(128, 29, "G K   4 7 8 9", 33, "#102423")])
