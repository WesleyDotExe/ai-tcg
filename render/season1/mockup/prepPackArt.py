"""Web-sized copies of S1-01's pack art for the Season 1 prototype (render session 124).

The owner's originals stay in art/ untouched (covers 768 x 1344 PNG, about 1.3 MB each; emblems
1024 px PNG). The prototype's pages embed their art so they stay self-contained, so they carry
copies sized to what they draw: a cover at 540 px wide (the pick row's 270 px pack at 2x), an
emblem at 128 px (about 43 px on the largest pack, at 3x); and (render 125) the default card back
at 400 px wide. WebP, which every browser the prototype targets reads.

    python3 render/season1/mockup/prepPackArt.py      (from the repo root)
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "render" / "season1" / "assets" / "s1-01"
OUT.mkdir(parents=True, exist_ok=True)
for f in ["cortex", "aegis", "swarm", "null"]:
    cover = Image.open(ROOT / "art" / "packs" / "s1-01" / f"{f}.png").convert("RGB")
    w = 540
    cover.resize((w, round(cover.height * w / cover.width)), Image.LANCZOS).save(OUT / f"cover-{f}.webp", "WEBP", quality=80, method=6)
    emb = Image.open(ROOT / "art" / "emblems" / f"{f}.png").convert("RGB")
    emb.resize((128, 128), Image.LANCZOS).save(OUT / f"emblem-{f}.webp", "WEBP", quality=86, method=6)
# Render session 125 (the owner's 2026-12-03 list, item 3): the default card back, the Horizon
# (art/card-backs/default.png, 832 x 1216), at 400 px wide: the opening's dealt card is drawn up to
# about 200 px wide, so 2x. The arena's 3D back is a canvas texture drawn from the same copy.
BACKS = ROOT / "render" / "season1" / "assets" / "card-back"
BACKS.mkdir(parents=True, exist_ok=True)
back = Image.open(ROOT / "art" / "card-backs" / "default.png").convert("RGB")
back.resize((400, round(back.height * 400 / back.width)), Image.LANCZOS).save(BACKS / "default.webp", "WEBP", quality=82, method=6)
for p in sorted(OUT.iterdir()) + sorted(BACKS.iterdir()):
    print(f"{p.name}: {p.stat().st_size // 1024} KB")
