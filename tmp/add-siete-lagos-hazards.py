from pathlib import Path
def edit(name,changes):
 p=Path('apps/neonkart')/name
 s=p.read_text(encoding='utf-8')
 for a,b in changes:
  assert a in s,(name,a[:90])
  s=s.replace(a,b,1)
 p.write_text(s,encoding='utf-8',newline='\n')
edit('NeonKartGame.js',[
 ('import { IguazuHazards } from "./IguazuHazards.js";','import { IguazuHazards } from "./IguazuHazards.js";\nimport { SevenLakesHazards } from "./SevenLakesHazards.js";'),
 ('''      },\n    }) : null;\n    this.applyGraphics();''','''      },\n    }) : circuit === "sevenLakes" ? new SevenLakesHazards(this.scene, this.items.effects, {\n      onPlayer: (kind, position) => this.hitSevenLakesHazard(kind, position),\n      onRival: (kart, kind, position) => this.hitRivalHazard(kart, kind, position),\n      onSound: (sound, position) => {\n        const distance = position.distanceTo(this.player.root.position);\n        if (!this.muted && distance < 75) this.audio?.play(sound, clamp(1 - distance / 85, .2, 1));\n      },\n    }) : null;\n    this.applyGraphics();'''),
 ('  tryChillRival(kart) {','''  hitSevenLakesHazard(kind, position) {\n    const player = this.player.root.position;\n    const dx = player.x - position.x, dz = player.z - position.z, length = Math.max(.01, Math.hypot(dx, dz));\n    if (!this.applyDamage("¡Desprendimiento de roca!", .72, Math.sign(dx), "lakesRockHit")) return false;\n    this.recoil.kick(dx / length, dz / length, 7);\n    this.speed *= .58;\n    return true;\n  }\n  tryChillRival(kart) {'''),
])
edit('KartAudio.js',[
 ('    } else if (event === "infernalImpact") {','''    } else if (event === "lakesRockWarning") {\n      this.burst({ duration: .18, gain: .11 * strength, from: 650, to: 430, type: "triangle", filter: 1400 });\n    } else if (event === "lakesRockRoll") {\n      this.burst({ duration: .75, gain: .2 * strength, noise: true, filter: 390 });\n      this.burst({ duration: .55, gain: .12 * strength, from: 85, to: 42, filter: 250 });\n    } else if (event === "lakesRockHit") {\n      this.burst({ duration: .32, gain: .34 * strength, noise: true, filter: 850 });\n      this.burst({ duration: .42, gain: .25 * strength, from: 125, to: 36, filter: 480 });\n    } else if (event === "infernalImpact") {'''),
])
print('rockfall integrated')
