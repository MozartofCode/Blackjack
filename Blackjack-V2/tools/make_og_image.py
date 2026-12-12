"""
Draw the link-preview image (web/public/og.png, 1200x630) shown when someone
pastes the game's link into iMessage, WhatsApp, X, etc.

    tools/.venv/bin/pip install pillow
    tools/.venv/bin/python tools/make_og_image.py
"""
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "web", "public", "og.png"))
FONTS = "/System/Library/Fonts/Supplemental/"

W, H = 1200, 630
INK = (7, 21, 16)
FELT_IN, FELT_OUT = (29, 107, 76), (10, 54, 39)
BRASS, BRASS_LIGHT, IVORY = (212, 162, 76), (240, 201, 119), (245, 239, 224)
TILE = {"w": (74, 157, 91), "b": (201, 162, 39), "p": (138, 143, 140), "l": (44, 51, 48)}


def font(name, size):
    return ImageFont.truetype(os.path.join(FONTS, name), size)


def felt():
    img = Image.new("RGB", (W, H), INK)
    # Radial felt glow.
    glow = Image.new("RGB", (W, H), FELT_OUT)
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).ellipse((-200, -260, W + 200, H + 140), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(160))
    img.paste(Image.new("RGB", (W, H), FELT_IN), (0, 0), mask)
    return img


def card(draw, x, y, rank, suit, red, w=150, h=212, angle_img=None):
    layer = Image.new("RGBA", (w + 40, h + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.rounded_rectangle((24, 28, w + 24, h + 28), 16, fill=(0, 0, 0, 90))  # shadow
    d.rounded_rectangle((20, 20, w + 20, h + 20), 16, fill=(253, 250, 240), outline=(220, 210, 190), width=2)
    color = (200, 54, 61) if red else (20, 24, 22)
    k = w / 150  # scale text with the card
    d.text((20 + 16 * k, 20 + 10 * k), rank, font=font("Georgia Bold.ttf", int(46 * k)), fill=color)
    d.text((20 + 18 * k, 20 + 64 * k), suit, font=font("Arial Bold.ttf", int(34 * k)), fill=color)
    d.text((20 + w / 2, 20 + h / 2 + 14 * k), suit, font=font("Arial Bold.ttf", int(92 * k)), fill=color, anchor="mm")
    return layer


def main():
    img = felt()
    draw = ImageDraw.Draw(img)

    # Cards: an Ace and a King = blackjack.
    for i, (rank, suit, red, ang, dx) in enumerate([("A", "♠", False, -8, 0), ("K", "♥", True, 7, 96)]):
        layer = card(draw, 0, 0, rank, suit, red).rotate(ang, expand=True, resample=Image.BICUBIC)
        img.paste(layer, (760 + dx, 150 + i * 12), layer)

    # Title.
    draw.text((80, 120), "Blackjack", font=font("Georgia Bold.ttf", 108), fill=BRASS_LIGHT)
    draw.text((80, 232), "Daily", font=font("Georgia Bold.ttf", 108), fill=IVORY)
    draw.text((84, 372), "10 hands. $1,000. Beat the AI.", font=font("Arial Bold.ttf", 36), fill=(225, 230, 222))

    # A row of result tiles, Wordle style.
    x, y, s, gap = 84, 452, 56, 12
    for t in "wwlwb" "wlwwp":
        draw.rounded_rectangle((x, y, x + s, y + s), 9, fill=TILE[t])
        x += s + gap

    draw.text((84, 548), "Play money only · new table every day", font=font("Arial Bold.ttf", 24), fill=(160, 175, 166))

    img.save(OUT, optimize=True)
    print(f"wrote {OUT} ({os.path.getsize(OUT) // 1024} KB)")

    # iPhone home-screen icon (180x180, iOS rounds the corners itself).
    icon = Image.new("RGB", (180, 180), FELT_OUT)
    glow = Image.new("L", (180, 180), 0)
    ImageDraw.Draw(glow).ellipse((-40, -60, 220, 200), fill=255)
    icon.paste(Image.new("RGB", (180, 180), FELT_IN), (0, 0), glow.filter(ImageFilter.GaussianBlur(30)))
    for i, (rank, suit, red, ang, dx) in enumerate([("A", "♠", False, -10, -22), ("K", "♥", True, 8, 22)]):
        layer = card(None, 0, 0, rank, suit, red, w=84, h=118).rotate(ang, expand=True, resample=Image.BICUBIC)
        icon.paste(layer, (90 - layer.width // 2 + dx, 90 - layer.height // 2 + i * 4), layer)
    icon_path = os.path.join(os.path.dirname(OUT), "apple-touch-icon.png")
    icon.save(icon_path, optimize=True)
    print(f"wrote {icon_path}")


if __name__ == "__main__":
    main()
