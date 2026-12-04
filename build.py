# Ghép mã nguồn src/*.js (theo thứ tự tên file) vào template.html -> index.html
# Chạy:  python build.py   (Python 3, không cần cài thêm thư viện)
import glob
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
files = sorted(glob.glob(os.path.join(ROOT, 'src', '*.js')))
js = '\n'.join(open(f, encoding='utf-8').read() for f in files)
template = open(os.path.join(ROOT, 'template.html'), encoding='utf-8').read()
with open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8', newline='\n') as out:
    out.write(template.replace('/*__SCRIPT__*/', js))
print('OK: %d files, %d chars -> index.html' % (len(files), len(js)))
