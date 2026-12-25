# Certificates for the coat scene: assets/Certs/*.jpg (kept out of git) -> assets/img/honours/certs/<id>.webp (1280 px) and <id>-l.webp (2000 px).
# Trims the edge of the desk. HIDE = True also blurs the date of birth, roll numbers and QR codes. Run from the repo root: python tools/certs.py
from PIL import Image, ImageFilter, ImageOps, ImageDraw
import os
HIDE = False
QR = (.052, .580, .272, .890)
FILES = [  # original, id, trim (left, top, right, bottom), what to hide; all as shares of the photo
 ('SOF Maths 1st', 'imo-2019', (.012, .014, .004, .012), [(.490, .366, .645, .400), (.865, .782, .945, .812)]),
 ('Archery-2023', 'archery-2023', None, []), ('Chess 2023', 'chess-2023', None, []), ('Swimming 2023', 'swimming-2023', None, []),
 ('Archery 2024', 'archery-2024', None, []), ('Swimming 2024', 'swimming-2024', None, []),
 ('SoloLearn  - Intro To Java', 'sololearn-intro', None, []), ('Hackerrank - Java(Basic)', 'hackerrank-java', None, []), ('SoloLearn - Java Intermediate', 'sololearn-intermediate', None, []),
 ('Infosys - Java Foundation Certification', 'infosys-foundation', None, [QR]), ('Infosys - Programming Using Java', 'infosys-programming', None, [QR]), ('Coursera-The Java Language', 'coursera-language', None, []),
 ('Java Language Features', 'infosys-features', None, [QR]), ('Infosys - Java Tools', 'infosys-tools', None, [QR]), ('Infosys - Java programming Fundamentals', 'infosys-fundamentals', None, [QR]),
 ('Introduction To Java As A Second Language', 'coursera-second-language', None, []), ('Coursera - Writing Java Application Code', 'coursera-application', None, []), ('Coursera - Java Loops And Arrays', 'coursera-loops', None, []), ('Coursera - Lambda Expressions With Java', 'coursera-lambda', None, []),
 ('Aventia Runner Up', 'aventia-2025', None, []), ('Hackerrank - Problem Solving (Basic)', 'hackerrank-problem-solving', None, []), ('LMUN', 'lmun-2025', (.010, .006, .003, .056), []), ('Techfest - Android', 'techfest-2025', None, []),
 ('Archery State Level', 'cisce-archery-2026', None, [(.205, .538, .335, .578)]), ('Josephest - Quiz', 'josephest-2026', None, []), ('SJCMUN Participation', 'sjcmun', None, []), ('SJCMUN - Special Mention', 'sjcmun-special', None, [])]
OUT = 'assets/img/honours/certs/'
for name, slug, trim, hide in FILES:
    im = ImageOps.exif_transpose(Image.open(f'assets/Certs/{name}.jpg')).convert('RGB'); W, H = im.size
    for l, t, r, b in hide if HIDE else []:
        box = [int(l * W), int(t * H), int(r * W), int(b * H)]; w, h = box[2] - box[0], box[3] - box[1]
        # squeezed to a few pixels first, so nothing can be read back out of the blur
        n = (max(2, w // 60), 2) if h < .08 * H else (5, 5)
        part = im.crop(box).resize(n, Image.BOX).resize((w, h), Image.BICUBIC)
        m = Image.new('L', (w, h), 0); e = max(2, min(w, h) // 12); ImageDraw.Draw(m).rectangle([e, e, w - e, h - e], fill=255); im.paste(part, box, m.filter(ImageFilter.GaussianBlur(e / 2)))
    l, t, r, b = trim or (.009, .011, .009, .011); im = im.crop([int(l * W), int(t * H), int(W - r * W), int(H - b * H)])
    # photos taken in dim light: lift them until the paper is white again
    white = sorted(im.resize((60, 45), Image.BOX).convert('L').getdata())[int(2700 * .85)]
    if white < 222: im = im.point([min(255, round(255 * min(1, v / (white * 1.035)) ** 1.08)) for v in range(256)] * 3)
    for size, end, q in ((1280, '', 80), (2000, '-l', 80)):
        c = im.copy(); c.thumbnail((size, size), Image.LANCZOS); c.save(OUT + slug + end + '.webp', quality=q, method=5)
print(len(FILES), 'done')
