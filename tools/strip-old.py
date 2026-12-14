# حذف محتوى الصفحات القديمة (الوهمية والمكررة) من ملفات الواجهة الأولى b/0.txt و c/5..38.txt · طلب علي 14/12/2026
# الملفات مجتمعة = JSON مضغوط (gzip) بترميز base64. يبقى فقط: صفحات العميل وشاشة الدخول. إعادة التشغيل آمنة.
import base64, gzip, io, json, re
F = ['b/0.txt'] + ['c/%d.txt' % i for i in range(5, 39)]
GONE = ('Accountant Accounts Blocklist Bookings ChatArchive Contracts Customers Dashboard IdVerify Main Occupancy '
        'Recruitment Reports Reviews Settings Shelter Staff WhatsApp WorkerReport Workers').split()
P = json.loads(gzip.decompress(base64.b64decode(re.sub(r'\s+', '', ''.join(io.open(f).read() for f in F)))))
n = len(P)
for k in GONE:
    P.pop(k, None)
# شاشة دخول الموظفين بألوان البرنامج بدل الأخضر
b = P['StaffLogin']['body']
for a, c in (('#1F2A24', '#0E2747'), ('#CFD8D3', '#C9D8EC'), ('#B9C4BE', '#B9CAE0'), ('#3A4740', '#2C4A70'), ('#26332C', '#0A2140'),
             ('#8FA097', '#9FB3CC'), ('background: #1F6B4F', 'background: #1E5BB8'), ('background: #3B6FB0', 'background: #2F6FD0')):
    b = b.replace(a, c)
P['StaffLogin']['body'] = b
out = base64.b64encode(gzip.compress(json.dumps(P, ensure_ascii=False).encode('utf-8'), 9, mtime=0)).decode()
size = -(-len(out) // len(F))
for i, f in enumerate(F):
    io.open(f, 'w', newline='').write(out[i * size:(i + 1) * size])
print('الصفحات القديمة: كانت %d وبقيت %d' % (n, len(P)))
