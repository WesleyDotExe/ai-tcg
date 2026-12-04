"""Web-sized copies of S1-01's pack art for the Season 1 prototype (render session 124).

The owner's originals stay in art/ untouched (covers 768 x 1344 PNG, about 1.3 MB each; emblems
1024 px PNG). The prototype's pages embed their art so they stay self-contained, so they carry
copies sized to what they draw: a cover at 540 px wide (the pick row's 270 px pack at 2x), an
emblem at 128 px (about 43 px on the largest pack, at 3x). WebP, which every browser the
prototype targets reads.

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
for p in sorted(OUT.iterdir()):
    print(f"{p.name}: {p.stat().st_size // 1024} KB")
