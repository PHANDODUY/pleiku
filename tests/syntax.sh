#!/bin/bash
# Kiểm tra cú pháp mọi tệp JS của game (node --check bỏ qua lỗi trong ES module có đuôi .js nên phải chép sang .mjs)
cd "$(dirname "$0")/../web/js" && T=$(mktemp -d) && n=0 && bad=0; for f in $(find . -name '*.js'); do cp "$f" "$T/x.mjs"; if ! node --check "$T/x.mjs" 2> "$T/e"; then echo "LỖI CÚ PHÁP $f"; head -6 "$T/e"; bad=1; fi; n=$((n+1)); done; rm -rf "$T"; [ $bad = 0 ] && echo "cú pháp đạt, $n tệp"; exit $bad
