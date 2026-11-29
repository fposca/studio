from pathlib import Path
p=Path('apps/neonkart/SevenLakesTrackScenery.js')
s=p.read_text(encoding='utf-8')
for a,b in [
 ("g.addColorStop(.39, '#77b4e8'); g.addColorStop(.53, '#c4e8fa'); g.addColorStop(.64, '#dbeaf0'); g.addColorStop(1, '#667f87');","g.addColorStop(.39, '#70a4d0'); g.addColorStop(.53, '#91bace'); g.addColorStop(.64, '#9fc4d0'); g.addColorStop(1, '#54747b');"),
 ("scene.environmentIntensity = .78;","scene.environmentIntensity = .55;"),
 ("new THREE.Fog(0xb5d5d9, 390, 790)","new THREE.Fog(0x7caaba, 360, 960)"),
 ("const lakeColors = [0x4ca9ba, 0x559eb5, 0x48b5aa, 0x398eaa, 0x568fa6, 0x54a89a, 0x498cb6];","const lakeColors = [0x146b86, 0x226d84, 0x167b77, 0x155a7a, 0x21677e, 0x22796e, 0x205e83];"),
 ("metalness: .15, roughness: .19, clearcoat: .9, clearcoatRoughness: .16","metalness: .03, roughness: .29, clearcoat: .55, clearcoatRoughness: .19"),
 ("envMapIntensity: 1.4","envMapIntensity: .16"),
 ("const sun = new THREE.DirectionalLight(0xfff3dd, 2.6)","const sun = new THREE.DirectionalLight(0xfff3dd, 1.85)"),
 ("new THREE.HemisphereLight(0xd5edff, 0x3b6553, 1.5)","new THREE.HemisphereLight(0xd5edff, 0x3b6553, .75)"),
 ("color: 0xb38b5d","color: 0x97734e"),
]:
 assert a in s,a
 s=s.replace(a,b,1)
p.write_text(s,encoding='utf-8',newline='\n')
p=Path('apps/neonkart/NeonKartGame.js')
s=p.read_text(encoding='utf-8')
a='this.camera.far = profile.far; this.camera.updateProjectionMatrix();'
b='this.camera.far = this.circuit === "sevenLakes" ? Math.max(profile.far, this.graphicsTier === "low" ? 610 : 850) : profile.far; this.camera.updateProjectionMatrix();'
assert a in s
s=s.replace(a,b,1)
p.write_text(s,encoding='utf-8',newline='\n')
print('landscape colors and visibility adjusted')
