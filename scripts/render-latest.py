import fitz, sys, glob, os
sys.stdout.reconfigure(encoding='utf-8')
files = sorted(glob.glob('.dev/exports/*.ai')) + sorted(glob.glob('.dev/exports/*.pdf'))
for f in files[-4:]:
    doc = fitz.open(f)
    page = doc[0]
    txt = page.get_text().replace('\n',' | ')
    print(os.path.basename(f), round(page.rect.width,1), round(page.rect.height,1), '| text:', txt[:260])
    out = 'docs/render-' + os.path.basename(f).rsplit('.',1)[0][-6:] + '.png'
    page.get_pixmap(dpi=100).save(out)
    print('  ->', out)
