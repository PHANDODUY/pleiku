#!/usr/bin/env python3
"""Dựng lại mọi mô hình GLB của game từ dữ liệu gốc: gộp lưới, đặt lại gốc, ba mức chi tiết, lượng tử hoá, nén meshopt.
  python tools/optimize_models.py [props] [plants] [vietnam]     mặc định làm cả ba
props: đạo cụ quét (build_props.mjs); plants: cây (pack_plants.py, build_glb.mjs); vietnam: đồ tự dựng (build_vn.mjs)."""
import os, subprocess, sys
H = os.path.dirname(os.path.abspath(__file__)); PY = H + '/cache/venv/bin/python'; want = sys.argv[1:] or ['props', 'plants', 'vietnam']
STEPS = dict(props=[['node', 'build_props.mjs']], plants=[[PY if os.path.exists(PY) else sys.executable, 'pack_plants.py'], ['node', 'build_glb.mjs']], vietnam=[['node', 'build_vn.mjs']])
for w in want:
    for c in STEPS[w]:
        print('$', *c, flush=True); r = subprocess.run(c, cwd=H)
        if r.returncode: sys.exit(r.returncode)
subprocess.run([sys.executable, 'generate_manifest.py'], cwd=H)
