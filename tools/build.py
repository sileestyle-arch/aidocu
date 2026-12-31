"""단일 HTML 만들기: python3 tools/build.py
준비물은 README의 "직접 만들기"를 따른다.
RHWP_PKG: @rhwp/core 0.9.3, XZ_PKG: xz-decompress 0.2.3 의 package 폴더, WASM_OPT: binaryen의 wasm-opt"""
import base64, hashlib, html, lzma, os, re, tempfile
from slim import slim_js, slim_wasm
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PKG = os.environ.get('RHWP_PKG', os.path.join(ROOT, 'node_modules/@rhwp/core'))
read = lambda *p: open(os.path.join(*p), encoding='utf8', errors='replace').read()

# rhwp: ES 모듈을 일반 스크립트로 감싸 file:// 에서도 열리게 한다
js = slim_js(read(PKG, 'rhwp.js'))
key = hashlib.sha256(open(os.path.join(PKG, 'rhwp_bg.wasm'), 'rb').read() + js.encode()).hexdigest()[:16]
cache = os.path.join(tempfile.gettempdir(), f'rhwp-slim-{key}.xz')  # 줄이는 데 1분쯤 걸려 결과를 남겨 둔다
if not os.path.exists(cache):
    w = slim_wasm(open(os.path.join(PKG, 'rhwp_bg.wasm'), 'rb').read(), js)
    open(cache, 'wb').write(lzma.compress(w, check=lzma.CHECK_CRC32, preset=9 | lzma.PRESET_EXTREME))
wasm = base64.b64encode(open(cache, 'rb').read()).decode()
js = re.sub(r'^export (class|function|const|async)', r'\1', js, flags=re.M)
js = re.sub(r'^export \{[^}]*\};?', '', js, flags=re.M).replace('import.meta.url', 'location.href')
js = ('const RHWP=(()=>{' + js + '\nreturn {HwpDocument,init:__wbg_init}})();').replace('</script', '<\\/script')

# 압축 풀기: 브라우저에 없는 xz 형식을 읽는다
xz = read(os.environ.get('XZ_PKG', os.path.join(ROOT, 'node_modules/xz-decompress')), 'dist/package/xz-decompress.min.js')
js += '\n' + xz.replace('</script', '<\\/script')

# 오픈소스 고지 모으기
seen, lic = set(), read(PKG, 'LICENSE') + '\n\n' + read(PKG, 'notices/THIRD_PARTY_LICENSES.md')
for d, _, fs in sorted(os.walk(os.path.join(PKG, 'notices'))):
    for f in sorted(fs):
        if f.endswith('.pdf') or not re.search(r'LICENSE|NOTICE|COPYING|OFL|LPPL|Unicode-3|README\.ijg', f) or f.startswith('THIRD_PARTY'):
            continue
        t = read(d, f); h = hashlib.md5(t.encode()).hexdigest()
        if h not in seen:
            seen.add(h); lic += f'\n\n===== {os.path.relpath(os.path.join(d, f), PKG)} =====\n{t}'

for f in ('python-hwpx-LICENSE.txt', 'python-hwpx-NOTICE.txt', 'kordoc-LICENSE.txt', 'xz-decompress-NOTICE.txt'):
    lic += f'\n\n===== {f} =====\n' + read(ROOT, 'licenses', f)

out = read(ROOT, 'src/index.tpl.html').replace('@@VER', read(ROOT, 'VERSION').strip())
for k, v in {'@@LIC': html.escape(lic), '@@WASM': wasm,
             '@@SMP': base64.b64encode(open(os.path.join(ROOT, 'src/sample.hwpx'), 'rb').read()).decode(),
             '@@RHWP': js, '@@CORE': read(ROOT, 'src/core.js'), '@@CHECK': read(ROOT, 'src/check.js'), '@@FIT': read(ROOT, 'src/fit.js'), '@@WORDS': read(ROOT, 'src/words.js'), '@@UI': read(ROOT, 'src/ui.js')}.items():
    assert out.count(k) == 1, k
    out = out.replace(k, v)
open(os.path.join(ROOT, 'AI시대_행정문서_변환기.html'), 'w', encoding='utf8').write(out)
print(round(len(out) / 1e6, 1), 'MB')
