# حذف البيانات الوهمية القديمة (عاملات وعملاء وحجوزات ومحادثات) من ملفات البرنامج · طلب علي 14/12/2026
# يعمل داخل make-trial.py. يستبدل s/1..4.txt بملف أدوات مشتركة فقط (tools/shared-base.js)، ويفرغ قوائم x.js و r.js.
import io, re, sys


def rd(p): return io.open(p, encoding='utf-8').read()
def wr(p, t): io.open(p, 'w', encoding='utf-8', newline='\n').write(t)


def sub(t, pat, new, name):
    t, n = re.subn(pat, lambda m: new, t, count=1, flags=re.S | re.M)
    if n != 1:
        sys.exit('لم أجد: ' + name)
    return t


x = rd('x.js')
if '/*XP_CLEAN*/' not in x:
    for k in 'AUDIT VISA ARR GUAR RETURNS AGENTS CANDS SW TRANS LEAVES MSGLOG'.split():
        x = sub(x, r'^var %s = \[\n.*?^\];' % k, 'var %s = [];' % k, k)
    x = sub(x, r'^var STCOUNT = \[.*?\];', 'var STCOUNT = [0, 0, 0, 0, 0, 0, 0, 0, 0];', 'STCOUNT')
    x = sub(x, r'^var COMM = \{\n.*?^\};', "var COMM = { '—': [] };", 'COMM')
    x = sub(x, r"month: '[^']*'", "month: '—'", 'CM')
    x = sub(x, r'^var CUST = \{\n.*?^\};', 'var CUST = {};', 'CUST')
    x = sub(x, r'^var RENT = \{.*?\};$', 'var RENT = {};', 'RENT')
    x = sub(x, r"cust: 'نورة آل منصور'", "cust: ''", 'WB')
    wr('x.js', '/*XP_CLEAN*/' + x)

r = rd('r.js')
if '/*XP_CLEAN*/' not in r:
    r = sub(r, r"^var ACCTS = \[\{ name: 'محم.*?visa: ''", "var ACCTS = [{ name: 'محم', nid: '', ph: '', pw: '', visa: ''", 'ACCTS')
    r = sub(r, r'^var HOLDS = \[\n.*?^\];', 'var HOLDS = [];', 'HOLDS')
    wr('r.js', '/*XP_CLEAN*/' + r)

s = [rd('s/%d.txt' % i) for i in range(1, 5)]
if 'XP_BASE' not in s[0]:
    css = re.search(r"^var css = .*?;$(?=\nvar stl)", ''.join(s), re.S | re.M)
    if not css:
        sys.exit('لم أجد التنسيق في s')
    wr('s/1.txt', rd('tools/shared-base.js').replace('/*CSS*/', css.group(0)))
    for i in (2, 3, 4):
        wr('s/%d.txt' % i, '\n')

# تحميل x.js و s في خطوة واحدة: لا يفصل بينهما مؤقّت، فلا تُكتب صفحة قديمة فوق صفحة حقيقية
h = rd('index.html')
a = h.find("x.open('GET','x.js',false)")
b = h.find('x.open("GET","s/"+i+".txt",false)')
if not 0 < a < b:
    sys.exit('لم أجد تحميل x.js و s في index.html')
h = h[:a] + re.sub(r'</script>\s*<script>\n', '', h[a:b], count=1) + h[b:]
io.open('index.html', 'w', encoding='utf-8', newline='').write(h)

NAMES = ('ماريا سانتوس', 'سيتي رحمة', 'هيلين تسفاي', 'آل هتيلة', 'آل مريح', 'الوادعي', 'ماريتا')
for f in ('x.js', 'r.js', 'r2.js', 's/1.txt'):
    for n in NAMES:
        if n in rd(f):
            print('تنبيه: بقي اسم وهمي', n, 'في', f)
print('حُذفت البيانات الوهمية القديمة')
