import pymupdf, sys, glob
sys.stdout.reconfigure(encoding='utf-8')
f = sorted(glob.glob('.dev/exports/*.pdf'))[-1]
doc = pymupdf.open(f)
print(f, 'pages', len(doc))
for i, page in enumerate(doc):
    print(i+1, round(page.rect.width,1), round(page.rect.height,1), 'trim', page.trimbox, 'text', page.get_text().replace('\n',' | ')[:80])
    if i < 3:
        page.get_pixmap(dpi=80).save('docs/board-page-%d.png' % (i+1))
