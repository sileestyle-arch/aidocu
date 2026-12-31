"""단어 사전 파일 만들기: python3 tools/build_dict.py <ko-aff-dic-0.7.94 폴더>
https://github.com/spellcheck-ko/hunspell-dict-ko/releases/tag/0.7.94 의 ko-aff-dic-0.7.94.zip 을 풀어 쓴다."""
import base64, gzip, os, sys
SRC, ROOT = sys.argv[1], os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda f: open(os.path.join(SRC, f), 'rb').read()
gz = lambda f: base64.b64encode(gzip.compress(rd(f), 9, mtime=0)).decode()
head = f"""/*
한국어 맞춤법 사전 (hunspell-dict-ko 0.7.94)
ko.aff와 ko.dic의 내용을 고치지 않고 압축해 담은 파일입니다. AI시대 행정문서 변환기와는 별개의 저작물이며 GNU GPL 3.0에 따라 배포합니다.
사전을 만든 원본: https://github.com/spellcheck-ko/hunspell-dict-ko/tree/0.7.94

{rd('LICENSE.md').decode()}

{rd('LICENSE.GPL-3').decode()}
*/
""".replace('*/', '* /', 0)
assert head.count('*/') == 1
out = head + 'globalThis.KO_DICT={"ver":"hunspell-dict-ko 0.7.94","aff":"' + gz('ko.aff') + '","dic":"' + gz('ko.dic') + '"};\n'
open(os.path.join(ROOT, 'ko-dict.js'), 'w', encoding='utf8').write(out); print(round(len(out) / 1e6, 2), 'MB')
