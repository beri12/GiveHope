"""Crops the bottom 7% of a generated image (where the free tier stamps its watermark) and re-saves it as JPEG.
Usage: python3 scripts/images/trim.py <file> [<file> ...]   (needs Pillow; skipped with a note if it is missing)"""
import sys
try:
    from PIL import Image
except ImportError:
    print('Pillow not installed; images left untrimmed'); sys.exit(0)
for path in sys.argv[1:]:
    im = Image.open(path).convert('RGB')
    w, h = im.size
    im.crop((0, 0, w, int(h * 0.93))).save(path, 'JPEG', quality=84, optimize=True, progressive=True)
