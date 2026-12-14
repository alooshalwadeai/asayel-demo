# تجهيز ملفات الموقع التجريبي (asail-almansora) داخل فرع deploy/trial:
#   1) trial/p.js يحل محل p.js (وضع التجربة + z23)
#   2) إضافة trial/db.js بعد مكتبة Supabase في index.html: يحوّل الاتصال إلى قاعدة التجربة المستقلة
# الاستخدام: git checkout -B deploy/trial main && python tools/make-trial.py && git commit -am "نسخة الموقع التجريبي"
import io, shutil, re, sys

shutil.copyfile('trial/p.js', 'p.js')
p = 'index.html'
s = io.open(p, encoding='utf-8').read()
tag = '<script src="/trial/db.js?v=1"></script>'
if tag not in s:
    m = re.search(r'<script src="https://cdn\.jsdelivr\.net/npm/@supabase/supabase-js[^>]*></script>', s)
    if not m:
        sys.exit('لم أجد سطر مكتبة Supabase في index.html')
    s = s[:m.end()] + '\n' + tag + s[m.end():]
    io.open(p, 'w', encoding='utf-8', newline='').write(s)
# 3) صفحة «الحسابات» الجديدة (trial/acc.js من trial/p.js) بدل acc.js القديمة حتى تُعتمد
s = io.open(p, encoding='utf-8').read()
s2 = re.sub(r'<script src="acc\.js\?v=\d+" defer></script>\n?', '', s)
if s2 != s:
    io.open(p, 'w', encoding='utf-8', newline='').write(s2)
# 4) حذف محتوى الصفحات القديمة الوهمية
import subprocess
subprocess.check_call([sys.executable, 'tools/strip-old.py'])
# 5) حذف العاملات والعملاء والحجوزات والمحادثات الوهمية
subprocess.check_call([sys.executable, 'tools/strip-demo.py'])
# 6) الشعار الجديد: الصور و brand.js وأيقونة المتصفح
for f in ('logo-icon.png', 'logo-mark.webp', 'logo-mhr.webp', 'logo-print.webp'):
    shutil.copyfile('trial/logo/' + f, f)
shutil.copyfile('trial/brand.js', 'brand.js')
s = io.open(p, encoding='utf-8').read()
s = re.sub(r'logo-icon\.png\?v=\w+', 'logo-icon.png?v=h1', s)
s = re.sub(r'brand\.js\?v=\w+', 'brand.js?v=h1', s)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('تم تجهيز الموقع التجريبي')
