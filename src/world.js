// 하늘과 빛. 땅과 풍경은 jeju-map.js 가 맡는다.
import * as THREE from "three";

export function createSky(scene) {
  scene.background = new THREE.Color(0xbfe3f0);
  scene.fog = new THREE.Fog(0xbfe3f0, 25, 70);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x7d9a6a, 2.0));
  const sun = new THREE.DirectionalLight(0xfff3dd, 2.2);
  sun.position.set(6, 12, 4);
  scene.add(sun);
}
