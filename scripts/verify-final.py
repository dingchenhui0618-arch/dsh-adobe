
import fitz, sys, os
sys.stdout.reconfigure(encoding='utf-8')
f = r'C:\Users\123\.dsh\layout-studio\exports\TOKENROUTER-700x1000.pdf'
doc = fitz.open(f)
page = doc[0]
pix = page.get_pixmap(dpi=100)
out = r'D:\Projects\dsh-layout-studio\docs\poster-final-render.png'
pix.save(out)
import shutil
shutil.copyfile(out, r'C:\Users\123\.dsh\layout-studio\exports\TOKENROUTER-print-preview.png')
print('bytes', os.path.getsize(f), 'render', pix.width, pix.height)
