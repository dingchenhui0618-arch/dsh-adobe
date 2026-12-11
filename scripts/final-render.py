import pymupdf, sys, glob, os
sys.stdout.reconfigure(encoding='utf-8')
f = sorted(glob.glob('.dev/exports/*.pdf'))[-1]
doc = pymupdf.open(f)
page = doc[0]
print(f, page.rect, page.trimbox, page.bleedbox)
pix = page.get_pixmap(dpi=110)
pix.save('docs/pdf-render.png')
print('saved', pix.width, pix.height)
print(page.get_text()[:200].replace('\n',' | '))
ai = sorted(glob.glob('.dev/exports/*.ai'))[-1]
d2 = pymupdf.open(ai)
print('ai pages', len(d2), d2[0].rect)
