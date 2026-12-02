#!/usr/bin/env python3
"""Ghép mọi file trong src/ (theo thứ tự tên) vào template.html -> index.html.

Chạy:  python3 build.py
Kết quả: index.html (chơi được ngay, chỉ cần mở bằng trình duyệt)
         build/all.js (toàn bộ mã JS đã ghép, để kiểm tra cú pháp: node --check build/all.js)
"""
import glob
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
src = sorted(glob.glob(os.path.join(ROOT, 'src', '*.js')))
js = '\n'.join(open(f, encoding='utf-8').read() for f in src)
tpl = open(os.path.join(ROOT, 'template.html'), encoding='utf-8').read()
os.makedirs(os.path.join(ROOT, 'build'), exist_ok=True)
open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write(tpl.replace('/*__SCRIPT__*/', js))
open(os.path.join(ROOT, 'build', 'all.js'), 'w', encoding='utf-8').write(js)
print(f'ok: {len(src)} file, {len(js):,} ký tự JS -> index.html')
