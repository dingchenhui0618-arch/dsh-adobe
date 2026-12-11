import fitz, sys, glob, os
sys.stdout.reconfigure(encoding='utf-8')
files = sorted(glob.glob('.dev/exports/*.pdf')) + sorted(glob.glob('.dev/exports/*.ai'))
for f in files[-3:]:
    doc = fitz.open(f)
    page = doc[0]
    print(os.path.basename(f), 'pages', len(doc), 'size', round(page.rect.width,1), round(page.rect.height,1))
    print(' trim', page.trimbox, 'bleed', page.bleedbox)
    txt = page.get_text().replace('\n', ' | ')
    print(' text:', txt[:160])
    pix = page.get_pixmap(dpi=100)
    out = 'docs/' + os.path.basename(f).replace('.pdf','').replace('.ai','') + '.png'
    pix.save(out)
    print(' rendered', out)
