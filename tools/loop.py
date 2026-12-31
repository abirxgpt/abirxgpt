"""Turns the filmed frames (one bar plus 8 extra) into a seamless animated WebP."""
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageStat
import glob, os
SIZE, CROP, BAR, EXTRA = (1200, 600), (0, 0, 1200, 580), 40, 8
f = [Image.open(p).convert("RGB").resize(SIZE, Image.LANCZOS).crop(CROP) for p in sorted(glob.glob("film/h_*.png"))]
# The name, the characters and the deck restart cleanly on the beat. Only the drifting clouds need a dissolve.
keep = Image.new("L", f[0].size, 0); d = ImageDraw.Draw(keep)
d.rectangle((50, 10, 400, 222), fill=255); d.rectangle((722, 10, 1155, 262), fill=255)
d.polygon([(300, 330), (322, 205), (490, 195), (512, 95), (720, 95), (742, 225), (712, 335), (770, 280), (842, 280), (940, 455), (935, 540), (300, 540)], fill=255)
keep = keep.filter(ImageFilter.GaussianBlur(9))
out = [Image.composite(f[i], Image.blend(f[BAR + i], f[i], (i + 1) / (EXTRA + 1)), keep) if i < EXTRA else f[i] for i in range(BAR)]
diff = lambda a, b: round(sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3, 2)
cloud = (0, 300, 300, 560); c = [x.crop(cloud) for x in out]
print("frames", len(f), "| clouds, change per step:", [diff(c[i], c[(i + 1) % BAR]) for i in range(BAR)][-6:], "+ start", [diff(c[i], c[i + 1]) for i in range(5)])
lum = [round(ImageStat.Stat(x.convert("L")).mean[0], 1) for x in out]; print("brightness", min(lum), "to", max(lum))
ms = [49 if i % 5 in (1, 3) else 48 for i in range(BAR)]
out[0].save("film/deck.webp", save_all=True, append_images=out[1:], duration=ms, loop=0, quality=66, method=5, kmin=3, kmax=20); print(sum(ms), "ms,", os.path.getsize("film/deck.webp") // 1024, "KB")
