#!/bin/sh
# Rebuild the offline renderer. Only the resulting JS and license ship with the archive.
set -eu
out="$(cd "$(dirname "$0")/../assets/model" && pwd)"
work="$(mktemp -d)"
cd "$work"
npm install --ignore-scripts --no-audit --no-fund --save-exact three@0.180.0 esbuild@0.27.7
cat > engine.js <<'JS'
export {
  AmbientLight, BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color,
  DirectionalLight, DodecahedronGeometry, DoubleSide, Float32BufferAttribute, FogExp2,
  HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  MeshLambertMaterial, Object3D, PCFSoftShadowMap, PerspectiveCamera, Quaternion, RepeatWrapping,
  Scene, SRGBColorSpace, Vector3, WebGLRenderer
} from 'three';
export {OrbitControls} from 'three/addons/controls/OrbitControls.js';
JS
./node_modules/.bin/esbuild engine.js --bundle --format=iife --global-name=THREE --minify \
  --banner:js='/*! Three.js r180, MIT, see three-LICENSE.txt. Built with tools/build_renderer.sh */' \
  --outfile=three.min.js
# Drop trailing blanks inside embedded GLSL so the bundle passes git diff --check.
sed 's/[[:blank:]]*$//' three.min.js > "$out/three.min.js"
cp node_modules/three/LICENSE "$out/three-LICENSE.txt"
