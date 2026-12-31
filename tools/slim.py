"""rhwp 엔진에서 이 프로그램이 쓰는 기능만 남긴다.
읽기, 쪽 그리기, 배치 재기, hwpx 내보내기만 남기고 편집·PDF 등에 쓰이는 함수를 덜어낸다.
글자 폭 표와 줄 나눔 코드는 그대로이므로 배치 결과는 원래 엔진과 같다."""
import os, re, subprocess, tempfile
KEEP = {'constructor', 'free', '__destroy_into_raw', 'pageCount', 'getPageInfo', 'getPageTextLayout', 'getPageControlLayout', 'renderPageSvg', 'exportHwpx'}


def slim_js(s):
    def body(name):
        i = s.index(f'export class {name} {{')
        return i, s.index('\n}\n', i) + 3
    i, j = body('HwpDocument')
    parts = re.split(r'(?m)^(?=    /\*\*\n)|^(?=    (?:static |get |set )?[A-Za-z_]\w*\(.*\) \{\n)', s[i:j])
    kept = [p for p in parts[1:] if (m := re.match(r'    (?:static |get |set )?(\w+)\(', p)) and m[1] in KEEP]
    cls = parts[0] + ''.join(kept)
    if not cls.rstrip().endswith('\n}'):
        cls += '}\n'
    s = s[:i] + cls + s[j:]
    for n in re.findall(r'(?m)^export class (\w+) \{', s):
        if n != 'HwpDocument':
            i, j = body(n)
            s = s[:i] + s[j:]
            s = re.sub(rf'(?m)^if \(Symbol\.dispose\) {n}\..*\n', '', s)
            s = re.sub(rf'(?ms)^const {n}Finalization = .*?;\n', '', s)
    s = re.sub(r'(?ms)^export function \w+\(.*?^\}\n', '', s)
    return re.sub(r'(?ms)^/\*\*.*?\*/\n', '', s)


def leb(b, i):
    r = k = 0
    while True:
        c = b[i]; i += 1; r |= (c & 127) << k; k += 7
        if c < 128:
            return r, i


def enc(n):
    o = bytearray()
    while True:
        c = n & 127; n >>= 7; o.append(c | (128 if n else 0))
        if not n:
            return bytes(o)


def slim_wasm(b, js):
    want = set(re.findall(r'wasm\.(\w+)', js)) | {'memory'}
    out, i = bytearray(b[:8]), 8
    while i < len(b):
        t = b[i]; n, j = leb(b, i + 1); d = b[j:j + n]; i = j + n
        if t == 0:
            continue
        if t == 7:
            c, p = leb(d, 0); L = []
            for _ in range(c):
                k, q = leb(d, p); name = d[q:q + k].decode(); _, e = leb(d, q + k + 1)
                if name in want or not re.match(r'(__wbg_)?(hwpdocument|hwpviewer|documentexport|pdf)', name) and name.startswith('__'):
                    L.append(d[p:e])
                p = e
            d = enc(len(L)) + b''.join(L)
        out += bytes([t]) + enc(len(d)) + d
    with tempfile.TemporaryDirectory() as td:
        a, z = os.path.join(td, 'a.wasm'), os.path.join(td, 'z.wasm')
        open(a, 'wb').write(out)
        subprocess.run([os.environ.get('WASM_OPT', 'wasm-opt'), a, '-all', '--remove-unused-module-elements', '-Oz', '--strip-debug', '--strip-producers', '-o', z], check=True)
        return open(z, 'rb').read()


if __name__ == '__main__':
    import sys
    P = sys.argv[1]; js = slim_js(open(P + '/rhwp.js', encoding='utf8').read()); w = slim_wasm(open(P + '/rhwp_bg.wasm', 'rb').read(), js)
    os.makedirs(sys.argv[2], exist_ok=True)
    open(sys.argv[2] + '/rhwp.js', 'w', encoding='utf8').write(js); open(sys.argv[2] + '/rhwp_bg.wasm', 'wb').write(w); print(len(js), len(w))
