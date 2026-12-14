
import fitz, sys, os
sys.stdout.reconfigure(encoding='utf-8')
base = r'D:\Projects\dsh-layout-studio\.dev-poster\exports'
name = 'TOKENROUTER-700-1000-海报-20261214-120243.pdf'
f = os.path.join(base, name)
doc = fitz.open(f)
page = doc[0]
print(name, 'bytes', os.path.getsize(f))
print('  images', [(im[0], im[2], im[3], im[8]) for im in page.get_images(full=True)][:4])
pix = page.get_pixmap(dpi=72, clip=fitz.Rect(0, 0, page.rect.width, 400))
pix.save(r'D:\Projects\dsh-layout-studio\docs\poster-logo-check.png')
print('  crop saved')
