from pathlib import Path
p=Path('apps/neonkart/SevenLakesStart.js')
s=p.read_text(encoding='utf-8').replace('beamY = 7.4','beamY = 6.9')
s=s.replace('face * .86); panel.scale', 'face * 1.12); panel.scale')
s=s.replace('face * .96, span + .15', 'face * 1.19, span + .15').replace('face * .99, span - 1','face * 1.22, span - 1').replace('face * 1.07);','face * 1.3);')
p.write_text(s,encoding='utf-8')
p=Path('apps/neonkart/SevenLakesDetails.js')
s=p.read_text(encoding='utf-8')
s=s.replace('float w1=sin(p.x*.74+p.y*.27+lakeTime*.95),w2=sin(p.y*1.3-p.x*.4-lakeTime*.7);\n        vec3 normal=normalize(vec3(w1*.055+w2*.027,1.,cos(p.y*.91+lakeTime*.8)*.045));', '''vec2 drift=p*.47+vec2(lakeTime*.045,-lakeTime*.033);
        float n=noise(drift),dx=noise(drift+vec2(.08,0.))-n,dz=noise(drift+vec2(0.,.08))-n;
        float fine=sin(p.x*2.7+p.y*1.8+lakeTime*.7)*sin(p.y*2.9-p.x*1.1-lakeTime*.6);
        vec3 normal=normalize(vec3(dx*.075+fine*.0015,1.,dz*.075+fine*.001));''')
s=s.replace('textureCube(reflectionMap,reflected).rgb','textureCube(reflectionMap,reflected,1.5).rgb')
s=s.replace('float fresnel=.18+.66*', 'float fresnel=.09+.48*')
s=s.replace('vec3 base=mix(water,environment,fresnel);','vec3 base=mix(water,environment*.78,fresnel);')
s=s.replace('base+=sun*.48+', 'base+=sun*.16+')
p.write_text(s,encoding='utf-8')
print('Corrected title occlusion and lake reflections.')
