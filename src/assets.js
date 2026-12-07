// 게임에 쓰는 GLB 들을 한꺼번에 불러온다. 하나 끝날 때마다 onProgress(끝난 수, 전체 수).
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export const ASSET_FILES = {
  haenyeo: "/public/models/haenyeo.glb",
  zombies: "/public/models/polyart_zombies_with_animations_free_pack.glb",
  // 보스는 나오는 순서대로 (파일 이름 앞 번호)
  boss1: "/public/models/boss/1mr.bull.glb",
  boss2: "/public/models/boss/2boss_low_poly.glb",
  boss3: "/public/models/boss/3low-poly_banana-monster.glb",
  boss4: "/public/models/boss/4low_poly_scp-939.glb",
  boss5: "/public/models/boss/5low-poly_dragon.glb",
  // 스테이지가 오르면 섞여 나오는 몬스터 (config.js 의 GAME.monsters id 와 같은 이름)
  owl: "/public/models/monster/2fast_owl.glb",
  golem: "/public/models/monster/3tank_golem.glb",
  spitter: "/public/models/monster/4range_reptisect.glb",
  gorilla: "/public/models/monster/5fast_and_tank_gorillish_-_animated.glb",
  hareubang: "/public/models/hareubang.glb",
  palm: "/public/models/palm_a.glb",
  nature: "/public/models/low_poly_nature.glb", // 바위·덤불 조각을 이름으로 떼어 쓴다
  fruits: "/public/models/low-poly_stylized_fruits_collection.glb", // 귤 무기 (Orange 조각)
  veges: "/public/models/low-poly_veges.glb", // 당근 무기 (pSphere2 조각)
  horse: "/public/models/horse_run.glb", // 제주마 (이동 속도 3단계에 타는 말)
  cat: "/public/models/famous_standing_cat_xd.glb", // 길고양이 패시브 (따라다니는 고양이)
  origami: "/public/models/origami_animals_pack.glb", // 흑돼지 무기 (Cube 조각 = 분홍 돼지를 검게 칠해 쓴다)
};

// 2챕터 폭포 동굴에서만 더 불러온다 (1챕터 첫 화면이 늦어지지 않게)
export const CAVE_FILES = {
  caveRocks: "/public/models/ch2/free_lowpoly_volcanic_rocks_asset_pack.glb", // 현무암 절벽·기둥·바위 (이름으로 떼어 쓴다)
  flowers: "/public/models/ch2/organics_flowers.glb", // 꽃 세 송이 중 붉은 꽃 = 동백 (cave-map.js)
  ghostPeople: "/public/models/ghost/low_poly_people_free_sample_pack.glb", // 원혼 몸 (ghost-kit.js)
  ghostHair: "/public/models/ghost/hair.glb", // 쪽머리 마네킹 머리 — 어른 여자 원혼에 씌운다
};

// 옛 방식 재질(KHR_materials_pbrSpecularGlossiness)의 색 그림을 되살린다.
// 왜: three.js 는 이 확장을 더는 읽지 않아서, 그런 파일(5번 용)은 색 없이 하얗게 나온다.
async function restoreSpecGloss(gltf) {
  const defs = gltf.parser.json.materials ?? [];
  const meshes = [];
  gltf.scene.traverse((o) => o.isMesh && meshes.push(o));
  for (const mesh of meshes) {
    for (const material of [mesh.material].flat()) {
      const index = gltf.parser.associations.get(material)?.materials;
      const diffuse = defs[index]?.extensions?.KHR_materials_pbrSpecularGlossiness?.diffuseTexture;
      if (material.map || !diffuse) continue;
      const texture = await gltf.parser.getDependency("texture", diffuse.index);
      texture.colorSpace = THREE.SRGBColorSpace;
      material.map = texture;
      material.needsUpdate = true;
    }
  }
}

// extra: 이번에만 더 불러올 파일 { 이름: 주소 } (2챕터의 CAVE_FILES)
export async function loadAssets(onProgress, extra = {}) {
  const loader = new GLTFLoader();
  const entries = Object.entries({ ...ASSET_FILES, ...extra });
  let done = 0;
  const loaded = await Promise.all(
    entries.map(async ([key, url]) => {
      const gltf = await loader.loadAsync(url).catch((err) => {
        throw new Error(`${url} 을(를) 불러오지 못했어요: ${err.message}`);
      });
      await restoreSpecGloss(gltf);
      onProgress?.(++done, entries.length);
      return [key, gltf];
    }),
  );
  return Object.fromEntries(loaded);
}
