// 좀비 팩의 뼈 이름은 좀비마다 번호가 붙어 있다.
//   1번 좀비: bip_L_Foot_033     7번 좀비: bip_L_Foot007_0304
// 번호를 떼어 낸 "뼈의 본 이름"이 같으면 같은 뼈로 보고, 한 좀비의 걷기 동작을 다른 좀비에게 옮긴다.

// "bip_L_Foot007_0304" → "bip_L_Foot"
export function boneKey(name) {
  return name.replace(/(\d{3})?_\d+$/, "");
}

// tracks: [{ name: "bip_L_Foot007_0304.quaternion", ... }]
// targetNames: 옮겨 받을 좀비의 뼈 이름들
// 돌아오는 값: [{ track, name: "bip_L_Foot_033.quaternion" }] — 짝이 없는 뼈는 뺀다.
// 회전(quaternion)만 옮긴다. 위치를 옮기면 키가 다른 좀비의 몸이 뜨거나 땅에 박힌다.
export function retargetTrackNames(tracks, targetNames) {
  const byKey = new Map(targetNames.map((n) => [boneKey(n), n]));
  const out = [];
  for (const track of tracks) {
    const dot = track.name.lastIndexOf(".");
    const node = track.name.slice(0, dot);
    const prop = track.name.slice(dot + 1);
    if (prop !== "quaternion") continue;
    const target = byKey.get(boneKey(node));
    if (target) out.push({ track, name: `${target}.${prop}` });
  }
  return out;
}
