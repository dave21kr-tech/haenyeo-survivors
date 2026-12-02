// GLB 파일 안을 들여다보는 도구: 크기·삼각형 수·동작 이름·노드 이름.
// 내려받은 에셋을 게임에 넣기 전에 키(크기)와 동작 이름을 확인하려고 쓴다.
// 실행: node tools/inspect-glb.mjs public/models/파일.glb
import { readFileSync } from "node:fs";

for (const file of process.argv.slice(2)) {
  const buf = readFileSync(file);
  // GLB = 12바이트 머리말 + JSON 덩어리 + 바이너리 덩어리
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString("utf8"));
  const acc = gltf.accessors ?? [];

  let tris = 0;
  for (const mesh of gltf.meshes ?? []) {
    for (const prim of mesh.primitives) {
      const count = prim.indices !== undefined ? acc[prim.indices].count : acc[prim.attributes.POSITION].count;
      tris += count / 3;
    }
  }
  // 위치 accessor 의 min/max 로 대략의 크기 (노드 변환은 무시한 값)
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const mesh of gltf.meshes ?? []) {
    for (const prim of mesh.primitives) {
      const a = acc[prim.attributes.POSITION];
      a.min?.forEach((v, i) => (min[i] = Math.min(min[i], v)));
      a.max?.forEach((v, i) => (max[i] = Math.max(max[i], v)));
    }
  }
  const names = (gltf.nodes ?? []).map((n) => n.name).filter(Boolean);
  console.log(`\n■ ${file} (${(buf.length / 1024 / 1024).toFixed(2)} MB)`);
  console.log(`  메시 ${gltf.meshes?.length ?? 0}개, 삼각형 ${Math.round(tris)}개, 스킨 ${gltf.skins?.length ?? 0}개, 재질 ${gltf.materials?.length ?? 0}개, 텍스처 ${gltf.textures?.length ?? 0}개`);
  console.log(`  메시 원본 크기(변환 전) x ${(max[0] - min[0]).toFixed(2)}, y ${(max[1] - min[1]).toFixed(2)}, z ${(max[2] - min[2]).toFixed(2)}`);
  console.log(`  동작: ${(gltf.animations ?? []).map((a) => a.name).join(", ") || "없음"}`);
  console.log(`  노드 ${names.length}개: ${names.slice(0, 25).join(", ")}${names.length > 25 ? " …" : ""}`);
  console.log(`  출처 정보: ${JSON.stringify(gltf.asset?.extras ?? gltf.asset?.copyright ?? gltf.asset?.generator ?? "")}`);
}
