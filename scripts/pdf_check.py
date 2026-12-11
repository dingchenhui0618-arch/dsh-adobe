import fitz, sys
sys.stdout.reconfigure(encoding='utf-8')
doc = fitz.open('docs/test.pdf')
page = doc[0]
print('pages', len(doc))
print('text:', page.get_text()[:120].replace('\n',' | '))
pix = page.get_pixmap(dpi=110)
pix.save('docs/test.png')
print('size', page.rect)
