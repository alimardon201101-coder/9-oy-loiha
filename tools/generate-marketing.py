#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
NextStep — marketing rasmlari generatori (bepul, tashqi servissiz).

Chiqaradi:
  assets/og-banner-1200x630.png        -> havola ko'rinishi (Telegram/Instagram)
  <OUT>/kunlik-soz/01..30.png          -> 1080x1350 kunlik so'z kartochkalari
  <OUT>/og-banner-1200x630.png         -> banner nusxasi (qulaylik uchun)

Ishlatish:
  python tools/generate-marketing.py
"""

import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(os.path.expanduser("~"), "Desktop", "NextStep-marketing")
CARDS_DIR = os.path.join(OUT, "kunlik-soz")
BANNER_OUT = os.path.join(ROOT, "assets", "og-banner-1200x630.png")

FONTS = r"C:\Windows\Fonts"
BLUE_DARK = (29, 78, 216)     # #1d4ed8
BLUE = (37, 99, 235)          # #2563eb
BLUE_LIGHT = (96, 165, 250)   # #60a5fa
INK = (15, 23, 42)            # #0f172a
MUTED = (100, 116, 139)       # #64748b
WHITE = (255, 255, 255)

WORDS = [
    ("apple", "olma", "I eat an apple every morning.", "Men har kun ertalab olma yeyman."),
    ("book", "kitob", "This book is very interesting.", "Bu kitob juda qiziqarli."),
    ("water", "suv", "Please give me a glass of water.", "Iltimos, menga bir stakan suv bering."),
    ("friend", "do'st", "He is my best friend.", "U mening eng yaqin do'stim."),
    ("school", "maktab", "My school is near the park.", "Mening maktabim bog' yonida."),
    ("family", "oila", "I love my family.", "Men oilamni yaxshi ko'raman."),
    ("time", "vaqt", "I don't have time today.", "Bugun vaqtim yo'q."),
    ("work", "ish", "I go to work at 8.", "Men ishga 8 da boraman."),
    ("house", "uy", "Their house is big.", "Ularning uyi katta."),
    ("morning", "ertalab", "I wake up early in the morning.", "Men ertalab erta uyg'onaman."),
    ("teacher", "o'qituvchi", "Our teacher speaks English.", "Bizning o'qituvchimiz ingliz tilida gapiradi."),
    ("lesson", "dars", "The lesson starts at 9.", "Dars 9 da boshlanadi."),
    ("question", "savol", "I have a question.", "Menda savol bor."),
    ("answer", "javob", "Your answer is correct.", "Javobingiz to'g'ri."),
    ("language", "til", "English is a world language.", "Ingliz tili — jahon tili."),
    ("learn", "o'rganmoq", "I want to learn English.", "Men ingliz tilini o'rganmoqchiman."),
    ("speak", "gapirmoq", "Can you speak slowly?", "Sekinroq gapira olasizmi?"),
    ("listen", "tinglamoq", "Listen to me carefully.", "Meni diqqat bilan tinglang."),
    ("read", "o'qimoq", "I read a book every evening.", "Men har kechqurun kitob o'qiyman."),
    ("write", "yozmoq", "Write your name here.", "Ismingizni shu yerga yozing."),
    ("money", "pul", "I need some money.", "Menga biroz pul kerak."),
    ("food", "ovqat", "The food is delicious.", "Ovqat juda mazali."),
    ("city", "shahar", "Tashkent is a big city.", "Toshkent — katta shahar."),
    ("road", "yo'l", "This road goes to the city.", "Bu yo'l shaharga olib boradi."),
    ("happy", "xursand", "I am happy today.", "Bugun xursandman."),
    ("beautiful", "chiroyli", "What a beautiful day!", "Qanday chiroyli kun!"),
    ("difficult", "qiyin", "English is not difficult.", "Ingliz tili qiyin emas."),
    ("easy", "oson", "This test is easy.", "Bu test oson."),
    ("important", "muhim", "Education is important.", "Ta'lim muhim."),
    ("practice", "mashq qilmoq", "Practice every day.", "Har kuni mashq qiling."),
]


def font(name, size):
    for candidate in (name, "segoeui.ttf", "arial.ttf"):
        path = os.path.join(FONTS, candidate)
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except OSError:
                continue
    return ImageFont.load_default()


BOLD = "seguisb.ttf"
BLACK = "segoeuib.ttf"
REG = "segoeui.ttf"


def vgradient(size, top, bottom):
    w, h = size
    img = Image.new("RGB", (1, h))
    px = img.load()
    for y in range(h):
        t = y / max(1, h - 1)
        px[0, y] = (
            int(top[0] + (bottom[0] - top[0]) * t),
            int(top[1] + (bottom[1] - top[1]) * t),
            int(top[2] + (bottom[2] - top[2]) * t),
        )
    return img.resize((w, h))


def center_text(draw, text, fnt, cy, fill, width):
    box = draw.textbbox((0, 0), text, font=fnt)
    w = box[2] - box[0]
    draw.text(((width - w) / 2, cy), text, font=fnt, fill=fill)


def paste_logo(base, x, y, size):
    logo_path = os.path.join(ROOT, "LOGO.png")
    if not os.path.exists(logo_path):
        return
    logo = Image.open(logo_path).convert("RGBA").resize((size, size), Image.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size, size), radius=int(size * 0.28), fill=255)
    base.paste(logo, (int(x), int(y)), mask)


def card(index, word, translation, example, example_uz):
    W, H = 1080, 1350
    img = vgradient((W, H), BLUE_DARK, BLUE_LIGHT).convert("RGBA")
    d = ImageDraw.Draw(img)

    # dekorativ doiralar (alpha bilan to'g'ri qo'shish uchun alohida qatlam)
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.ellipse((-260, -240, 320, 340), fill=(255, 255, 255, 26))
    od.ellipse((W - 380, H - 340, W + 240, H + 280), fill=(255, 255, 255, 24))
    img = Image.alpha_composite(img, overlay)
    d = ImageDraw.Draw(img)

    # oq karta
    pad = 70
    d.rounded_rectangle((pad, pad, W - pad, H - pad), radius=64, fill=WHITE)

    inner_l, inner_r = pad + 56, W - pad - 56

    # yuqori qator: logo + NextStep | KUNLIK SO'Z
    paste_logo(img, inner_l, pad + 56, 64)
    d.text((inner_l + 82, pad + 66), "Next", font=font(BLACK, 42), fill=INK)
    nw = d.textlength("Next", font=font(BLACK, 42))
    d.text((inner_l + 82 + nw, pad + 66), "Step", font=font(BLACK, 42), fill=BLUE)

    tag = "KUNLIK SO'Z  ·  #%02d" % index
    tw = d.textlength(tag, font=font(BOLD, 26))
    d.text((inner_r - tw, pad + 78), tag, font=font(BOLD, 26), fill=MUTED)

    # til yorlig'i
    chip = "INGLIZ TILI"
    cf = font(BOLD, 24)
    cw = d.textlength(chip, font=cf)
    cx = (W - (cw + 52)) / 2
    cy = pad + 210
    d.rounded_rectangle((cx, cy, cx + cw + 52, cy + 54), radius=27, fill=(239, 246, 255))
    d.text((cx + 26, cy + 12), chip, font=cf, fill=BLUE)

    # so'z
    size = 132 if len(word) <= 9 else (108 if len(word) <= 12 else 88)
    wf = font(BLACK, size)
    center_text(d, word, wf, pad + 330, INK, W)

    # tarjima
    center_text(d, translation, font(BOLD, 58), pad + 520, BLUE, W)

    # chiziq
    d.rounded_rectangle(((W - 120) / 2, pad + 640, (W + 120) / 2, pad + 646), radius=3, fill=(226, 232, 240))

    # misol
    ef = font(REG, 38)
    center_text(d, example, ef, pad + 720, INK, W)
    center_text(d, example_uz, font(REG, 32), pad + 782, MUTED, W)

    # pastki qator
    d.rounded_rectangle((inner_l, H - pad - 150, inner_r, H - pad - 46), radius=32, fill=(248, 250, 252))
    d.text((inner_l + 34, H - pad - 122), "Bepul mashq qiling", font=font(BOLD, 30), fill=INK)
    url = "nextstep-uz.netlify.app"
    uw = d.textlength(url, font=font(BOLD, 26))
    d.text((inner_r - 34 - uw, H - pad - 118), url, font=font(BOLD, 26), fill=BLUE)

    return img.convert("RGB")


def banner():
    W, H = 1200, 630
    img = vgradient((W, H), BLUE_DARK, BLUE).convert("RGBA")
    d = ImageDraw.Draw(img)
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.ellipse((W - 380, -240, W + 240, 400), fill=(255, 255, 255, 26))
    od.ellipse((-220, H - 300, 300, H + 220), fill=(255, 255, 255, 24))
    img = Image.alpha_composite(img, overlay)
    d = ImageDraw.Draw(img)

    paste_logo(img, 80, 62, 84)
    d.text((184, 74), "Next", font=font(BLACK, 54), fill=WHITE)
    nw = d.textlength("Next", font=font(BLACK, 54))
    d.text((184 + nw, 74), "Step", font=font(BLACK, 54), fill=(191, 219, 254))

    d.text((80, 220), "Bepul til o'rganish", font=font(BLACK, 76), fill=WHITE)
    d.text((80, 312), "platformasi", font=font(BLACK, 76), fill=WHITE)

    sub = "180 ingliz  ·  126 koreys  ·  100 nemis  ·  100 rus tili darsi"
    d.text((80, 424), sub, font=font(BOLD, 34), fill=(219, 234, 254))

    features = "Video darslar   ·   Testlar   ·   Lug'at   ·   Talaffuz   ·   Sertifikat"
    d.text((80, 476), features, font=font(REG, 28), fill=(191, 219, 254))

    pill = "nextstep-uz.netlify.app"
    pf = font(BOLD, 30)
    pw = d.textlength(pill, font=pf)
    d.rounded_rectangle((80, 540, 80 + pw + 64, 596), radius=28, fill=WHITE)
    d.text((112, 552), pill, font=pf, fill=BLUE_DARK)

    badge = "TO'LIQ BEPUL"
    bf = font(BOLD, 26)
    bw = d.textlength(badge, font=bf)
    bx = W - 80 - bw - 56
    d.rounded_rectangle((bx, 540, W - 80, 596), radius=28, outline=WHITE, width=3)
    d.text((bx + 28, 552), badge, font=bf, fill=WHITE)

    return img.convert("RGB")


def main():
    os.makedirs(CARDS_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(BANNER_OUT), exist_ok=True)

    b = banner()
    b.save(BANNER_OUT, "PNG", optimize=True)
    b.save(os.path.join(OUT, "og-banner-1200x630.png"), "PNG", optimize=True)

    for i, (w, tr, ex, exuz) in enumerate(WORDS, start=1):
        c = card(i, w, tr, ex, exuz)
        c.save(os.path.join(CARDS_DIR, "%02d.png" % i), "PNG", optimize=True)

    print("Banner:", BANNER_OUT)
    print("Kartochkalar:", CARDS_DIR, "(%d ta)" % len(WORDS))


if __name__ == "__main__":
    main()
