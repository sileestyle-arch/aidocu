"""단일 HTML 만들기: python3 tools/build.py
먼저 `npm pack @rhwp/core@0.9.3` 을 받아 풀고, 그 package 폴더를 RHWP_PKG 로 지정한다."""
import base64, gzip, hashlib, html, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PKG = os.environ.get('RHWP_PKG', os.path.join(ROOT, 'node_modules/@rhwp/core'))
read = lambda *p: open(os.path.join(*p), encoding='utf8', errors='replace').read()

# rhwp: ES 모듈을 일반 스크립트로 감싸 file:// 에서도 열리게 한다
js = re.sub(r'^export (class|function|const|async)', r'\1', read(PKG, 'rhwp.js'), flags=re.M)
js = re.sub(r'^export \{[^}]*\};?', '', js, flags=re.M).replace('import.meta.url', 'location.href')
js = ('const RHWP=(()=>{' + js + '\nreturn {HwpDocument,init:__wbg_init}})();').replace('</script', '<\\/script')
wasm = base64.b64encode(gzip.compress(open(os.path.join(PKG, 'rhwp_bg.wasm'), 'rb').read(), 9, mtime=0)).decode()

# hunspell-wasm: 단어 점검 엔진 (사전은 ko-dict.js 로 따로 둔다)
HUN = os.environ.get('HUNSPELL_PKG', os.path.join(ROOT, 'node_modules/hunspell-wasm'))
hjs = read(HUN, 'wasm/hunspell.js').replace('export default Hunspell;', '').replace('import.meta.url', 'location.href')
hjs = 'const HUNSPELL=(()=>{' + hjs + '\nreturn Hunspell})();'
hwasm = base64.b64encode(gzip.compress(open(os.path.join(HUN, 'wasm/hunspell.wasm'), 'rb').read(), 9, mtime=0)).decode()

# 오픈소스 고지 모으기
seen, lic = set(), read(PKG, 'LICENSE') + '\n\n' + read(PKG, 'notices/THIRD_PARTY_LICENSES.md')
for d, _, fs in sorted(os.walk(os.path.join(PKG, 'notices'))):
    for f in sorted(fs):
        if f.endswith('.pdf') or not re.search(r'LICENSE|NOTICE|COPYING|OFL|LPPL|Unicode-3|README\.ijg', f) or f.startswith('THIRD_PARTY'):
            continue
        t = read(d, f); h = hashlib.md5(t.encode()).hexdigest()
        if h not in seen:
            seen.add(h); lic += f'\n\n===== {os.path.relpath(os.path.join(d, f), PKG)} =====\n{t}'

for f in ('python-hwpx-LICENSE.txt', 'python-hwpx-NOTICE.txt', 'kordoc-LICENSE.txt', 'hunspell-wasm-MPL-1.1.txt'):
    lic += f'\n\n===== {f} =====\n' + read(ROOT, 'licenses', f)

out = read(ROOT, 'src/index.tpl.html')
for k, v in {'@@LIC': html.escape(lic), '@@WASM': wasm,
             '@@SMP': base64.b64encode(open(os.path.join(ROOT, 'src/sample.hwpx'), 'rb').read()).decode(),
             '@@RHWP': js, '@@CORE': read(ROOT, 'src/core.js'), '@@CHECK': read(ROOT, 'src/check.js'), '@@FIT': read(ROOT, 'src/fit.js'), '@@HUN': hjs, '@@HWASM': hwasm, '@@WORDS': read(ROOT, 'src/words.js'), '@@UI': read(ROOT, 'src/ui.js')}.items():
    assert out.count(k) == 1, k
    out = out.replace(k, v)
open(os.path.join(ROOT, 'AI시대_행정문서_변환기.html'), 'w', encoding='utf8').write(out)
print(round(len(out) / 1e6, 1), 'MB')
