# أداة تجهيز موقع شركة أصايل المنصورة للاستقدام على قاعدة بيانات جديدة
# الاستخدام (من داخل مجلد الموقع):   python setup/setup.py
# ما تفعله:
#   1) تنسخ ملفات الموقع إلى مجلد جديد بجانب مجلد الموقع، وتغيّر فيها عنوان القاعدة ومفتاحها إلى الجديدين
#   2) ترفع برمجة الموقع (مجلد setup/site-js) إلى مجلد التخزين «site» في القاعدة الجديدة
# لا تحفظ المفتاح السري في أي ملف، وتستخدمه للرفع فقط.
import getpass, io, os, re, shutil, sys, urllib.request, urllib.error

OLD_REF = 'rmhkmutxptwdvcorcfyy'
OLD_KEY = 'sb_publishable_wJghGm84T-aRdvKZZXmF3Q_zEfYRsM9'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {'.git', '.claude', 'production', 'setup', 'supabase', 'trial', 'node_modules', '__pycache__'}
TEXT_EXT = {'.js', '.html', '.css', '.json', '.txt', '.xml', '.md'}


def ask(msg, secret=False):
    v = (getpass.getpass if secret else input)(msg).strip()
    if not v:
        sys.exit('لم تُدخل قيمة. أعد التشغيل.')
    return v


def fix(text, ref, key):
    return text.replace(OLD_REF, ref).replace(OLD_KEY, key)


def main():
    print('=== تجهيز موقع أصايل المنصورة على قاعدة جديدة ===\n')
    print('تجد القيم التالية في لوحة Supabase للمشروع الجديد: Project Settings ثم API Keys.\n')
    url = ask('1) عنوان المشروع الجديد (مثل https://abcd.supabase.co): ')
    m = re.search(r'([a-z0-9]{20})', url)
    if not m:
        sys.exit('العنوان غير صحيح. انسخه كما هو من لوحة Supabase.')
    ref = m.group(1)
    key = ask('2) المفتاح العام Publishable key (يبدأ بـ sb_publishable_): ')
    if not key.startswith('sb_publishable_') and not key.startswith('eyJ'):
        sys.exit('هذا ليس المفتاح العام.')
    secret = ask('3) المفتاح السري Secret key (لا يظهر أثناء الكتابة، ولا يُحفظ): ', secret=True)

    # 1) نسخة الموقع
    out = os.path.join(os.path.dirname(ROOT), 'asayel-site-' + ref)
    if os.path.exists(out):
        sys.exit('المجلد موجود مسبقًا: ' + out + '\nاحذفه أو أعد تسميته ثم أعد التشغيل.')
    n = 0
    for d, dirs, files in os.walk(ROOT):
        dirs[:] = [x for x in dirs if x not in SKIP_DIRS]
        for f in files:
            src = os.path.join(d, f)
            dst = os.path.join(out, os.path.relpath(src, ROOT))
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            if os.path.splitext(f)[1].lower() in TEXT_EXT:
                t = io.open(src, encoding='utf-8', newline='').read()
                io.open(dst, 'w', encoding='utf-8', newline='').write(fix(t, ref, key))
            else:
                shutil.copyfile(src, dst)
            n += 1
    print('\n✓ نُسخت ملفات الموقع (%d ملفًا) إلى:\n  %s' % (n, out))

    # 2) رفع برمجة الموقع إلى التخزين
    js = os.path.join(ROOT, 'setup', 'site-js', 'js')
    base = 'https://%s.supabase.co/storage/v1/object/site/js/' % ref
    ok = bad = 0
    for f in sorted(os.listdir(js)):
        body = fix(io.open(os.path.join(js, f), encoding='utf-8', newline='').read(), ref, key).encode('utf-8')
        h = {'apikey': secret, 'x-upsert': 'true', 'cache-control': 'max-age=31536000',
             'Content-Type': 'text/css' if f.endswith('.css') else 'application/javascript'}
        if secret.startswith('eyJ'):
            h['Authorization'] = 'Bearer ' + secret
        try:
            urllib.request.urlopen(urllib.request.Request(base + f, data=body, headers=h, method='POST'), timeout=60)
            ok += 1
        except urllib.error.HTTPError as e:
            bad += 1
            print('  ✗ تعذّر رفع %s (%s): %s' % (f, e.code, e.read().decode('utf-8', 'replace')[:200]))
        except Exception as e:
            bad += 1
            print('  ✗ تعذّر رفع %s: %s' % (f, e))
    print('✓ رُفع %d ملفًا من برمجة الموقع' % ok + ('، وتعذّر %d' % bad if bad else ''))
    if bad:
        print('  تأكد أنك شغّلت schema.sql أولًا (ينشئ مجلد site)، وأن المفتاح السري صحيح، ثم أعد التشغيل بعد حذف المجلد الجديد.')
        sys.exit(1)
    print('\nانتهى. الخطوة التالية: انشر المجلد الجديد على Vercel (راجع setup/README.md).')


if __name__ == '__main__':
    main()
