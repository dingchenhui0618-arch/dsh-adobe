
import fitz, sys, os
sys.stdout.reconfigure(encoding='utf-8')
f = r'C:\Users\123\.dsh\layout-studio\exports\TOKENROUTER-700x1000.pdf'
doc = fitz.open(f)
page = doc[0]
print('pages', len(doc), 'pt', round(page.rect.width,1), round(page.rect.height,1), 'bytes', os.path.getsize(f))
print('images', [(im[0], im[2], im[3], im[8]) for im in page.get_images(full=True)])
pix = page.get_pixmap(dpi=100)
out = r'D:\Projects\dsh-layout-studio\docs\poster-final-render.png'
pix.save(out)
print('rendered', out, pix.width, pix.height)
