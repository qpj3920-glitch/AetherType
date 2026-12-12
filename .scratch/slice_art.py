from PIL import Image, ImageEnhance, ImageFilter
from collections import deque
import os, math

ROOT = '/vercel/sandbox/repo'
GEN = os.path.join(ROOT, 'public/generated')
OUT = os.path.join(ROOT, 'public/art')
for sub in ('icons', 'cards', 'bosses', 'banners', 'frames'):
    os.makedirs(os.path.join(OUT, sub), exist_ok=True)


def cell_grid(img, cols, rows):
    w, h = img.size
    for r in range(rows):
        for c in range(cols):
            box = (round(c * w / cols), round(r * h / rows),
                   round((c + 1) * w / cols), round((r + 1) * h / rows))
            yield img.crop(box)


def white_to_alpha(img):
    img = img.convert('RGB')
    out = img.convert('RGBA')
    px = out.load()
    w, h = out.size
    for y in range(h):
        for x in range(w):
            r, g, b, _ = px[x, y]
            m = min(r, g, b)
            if m >= 246:
                a = 0
            elif m <= 205:
                a = 255
            else:
                a = int(255 * (246 - m) / 41)
            if 0 < a < 255:
                k = a / 255.0
                r = max(0, min(255, int((r - 255 * (1 - k)) / k)))
                g = max(0, min(255, int((g - 255 * (1 - k)) / k)))
                b = max(0, min(255, int((b - 255 * (1 - k)) / k)))
            px[x, y] = (r, g, b, a)
    return out


def trim_square(img, size=256, pad=0.04):
    bbox = img.getbbox()
    if bbox:
        img = img.crop(bbox)
    w, h = img.size
    side = max(w, h)
    canvas = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    canvas.paste(img, ((side - w) // 2, (side - h) // 2), img)
    inner = int(size * (1 - pad * 2))
    canvas = canvas.resize((inner, inner), Image.LANCZOS)
    a = canvas.getchannel('A').filter(ImageFilter.MinFilter(3))
    canvas.putalpha(a)
    final = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    final.paste(canvas, ((size - inner) // 2, (size - inner) // 2), canvas)
    return final


def flood_clear(img, seeds, thresh=238):
    out = img.convert('RGBA')
    px = out.load()
    w, h = out.size
    seen = bytearray(w * h)
    q = deque()
    for sx, sy in seeds:
        if 0 <= sx < w and 0 <= sy < h and not seen[sy * w + sx]:
            r, g, b, _ = px[sx, sy]
            if min(r, g, b) >= thresh:
                seen[sy * w + sx] = 1
                q.append((sx, sy))
    while q:
        x, y = q.popleft()
        px[x, y] = (px[x, y][0], px[x, y][1], px[x, y][2], 0)
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx]:
                r, g, b, _ = px[nx, ny]
                if min(r, g, b) >= thresh:
                    seen[ny * w + nx] = 1
                    q.append((nx, ny))
    return out


icon_a = Image.open(os.path.join(GEN, 'game-icons.jpg'))
names_a = [
    'home', 'user', 'shop', 'quest', 'trophy',
    'sword', 'mage', 'taoist', 'stone', 'jade',
    'download', 'upload', 'close', 'check', 'lock',
    'bolt', 'music', 'sparkle', 'flame', 'chevron-right',
]
for name, cell in zip(names_a, cell_grid(icon_a, 5, 4)):
    trim_square(white_to_alpha(cell)).save(os.path.join(OUT, 'icons', name + '.png'))

icon_b = Image.open(os.path.join(GEN, 'utility-glyphs.jpg'))
names_b = [
    'chevron-down', 'arrow-left', 'arrow-right', 'reset', 'shield',
    'info', 'alert', 'clock', 'star', 'target',
    'scroll', 'settings', 'plus', 'trash', 'eye',
    'logout', 'crown', 'heart', 'gift', 'coins',
]
for name, cell in zip(names_b, cell_grid(icon_b, 5, 4)):
    trim_square(white_to_alpha(cell)).save(os.path.join(OUT, 'icons', name + '.png'))

cards = Image.open(os.path.join(GEN, 'technique-glyphs.jpg'))
card_ids = [
    'SOUL_SIPHON', 'EXECUTIONER', 'QI_BARRIER',
    'OVERDRIVE', 'SWIFT_HAND', 'IRON_BODY',
    'FROST_TOUCH', 'CRIT_ECHO', 'TIME_DILATION',
]
for cid, cell in zip(card_ids, cell_grid(cards, 3, 3)):
    trim_square(white_to_alpha(cell), size=192).save(os.path.join(OUT, 'cards', cid + '.png'))

bosses = Image.open(os.path.join(GEN, 'boss-roster.jpg'))
for i, cell in enumerate(cell_grid(bosses, 4, 3), start=1):
    cell = cell.convert('RGB').resize((384, 384), Image.LANCZOS)
    cell.save(os.path.join(OUT, 'bosses', f'boss-{i:02d}.jpg'), quality=88)

banners = Image.open(os.path.join(GEN, 'realm-banners.jpg'))
banner_ids = ['banner-peak', 'banner-castle', 'banner-library', 'banner-market']
quadrants = list(cell_grid(banners, 2, 2))
for bid, cell in zip(banner_ids, quadrants):
    cell.convert('RGB').save(os.path.join(OUT, 'banners', bid + '.jpg'), quality=88)

# cloud variant: upper sky of the peak scene, re-tinted teal
cloud = quadrants[0].crop((0, 0, 640, 300)).resize((640, 360), Image.LANCZOS)
cloud = ImageEnhance.Color(cloud).enhance(1.25)
cloud = ImageEnhance.Brightness(cloud).enhance(0.92)
cloud.save(os.path.join(OUT, 'banners', 'banner-cloud.jpg'), quality=88)

# battle backdrop from the peak scene, darkened
battle = quadrants[0].convert('RGB').resize((1280, 720), Image.LANCZOS)
battle = ImageEnhance.Brightness(battle).enhance(0.62)
battle = ImageEnhance.Color(battle).enhance(0.9)
battle.save(os.path.join(OUT, 'battle-backdrop.jpg'), quality=86)

frames = Image.open(os.path.join(GEN, 'avatar-frames.jpg'))
frame_ids = ['frame-bamboo', 'frame-arcane', 'frame-dragon', 'frame-abyss', 'frame-lotus', 'frame-celestial']
for fid, cell in zip(frame_ids, cell_grid(frames, 3, 2)):
    cell = cell.convert('RGB')
    w, h = cell.size
    cut = flood_clear(cell, [(2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3), (w // 2, h // 2)])
    cut = white_to_alpha(cut)
    cut.putalpha(cut.getchannel('A').filter(ImageFilter.MinFilter(3)))
    cut = trim_square(cut, size=384, pad=0.01)
    cut.save(os.path.join(OUT, 'frames', fid + '.png'))

print('done')
