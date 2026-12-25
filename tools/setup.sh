#!/bin/bash
# Cài công cụ dựng tài nguyên vào tools/cache. Cần: python3.13, node, cmake, g++, git.
set -e; cd "$(dirname "$0")"; mkdir -p cache/bin cache/log cache/raw; cd cache
[ -e venv ] || { python3 -m venv venv; venv/bin/pip install -q numpy scipy pillow OpenEXR; }
[ -e blender ] || { python3 -m venv blender; blender/bin/pip install -q bpy scipy pillow; }
[ -e node_modules ] || { npm init -y >/dev/null; npm install --no-audit --no-fund --silent @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer; }
[ -x bin/basisu ] || { git clone -q --depth 1 https://github.com/BinomialLLC/basis_universal basisu_src; cmake -S basisu_src -B basisu_src/b -DCMAKE_BUILD_TYPE=Release -DBASISU_EXAMPLES=OFF >/dev/null; make -C basisu_src/b -j4 basisu >/dev/null; cp basisu_src/bin/basisu bin/; }
echo "Xong. Công cụ ở tools/cache"
