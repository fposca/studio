from pathlib import Path
p=Path('apps/neonkart/kart-intro.css')
s=p.read_text(encoding='utf-8')
s += '''
/* Siete Lagos uses the photo gallery and the green-blue palette of the landscape. */
.nk-seven-lakes .nk-intro{--intro-pink:#84d6cd;--intro-yellow:#f1d68a;--intro-green:#b7e4a2}
.nk-seven-lakes .nk-intro-panel{border-color:#afd9b5a8;border-top-color:#b8edd9;background:linear-gradient(125deg,#142d32ed,#11232bea)}
.nk-seven-lakes .nk-intro-circuit{border-left-color:#9fd7c2}.nk-seven-lakes .nk-intro-circuit strong{color:#e0f4dc}
.nk-intro .nk-circuit-select .nk-circuit-sevenLakes{--preview-accent:#a5e6c9}
.neonkart .nk-intro .nk-circuit-select{grid-template-columns:repeat(3,minmax(0,1fr))}
.neonkart .nk-intro .nk-circuit-select button{height:55px}
@media(max-height:540px) and (min-width:621px){.neonkart .nk-intro .nk-circuit-select{grid-template-columns:repeat(3,minmax(0,1fr))}.neonkart .nk-intro .nk-circuit-select button{height:43px}}
@media(max-width:620px){.neonkart .nk-intro .nk-circuit-select{grid-template-columns:repeat(3,minmax(0,1fr))}.neonkart .nk-intro .nk-circuit-select button{height:49px}}
'''
p.write_text(s,encoding='utf-8',newline='\n')
p=Path('apps/neonkart/neonkart.css')
s=p.read_text(encoding='utf-8')
s += '''
.nk-seven-lakes{background:#143747}.nk-seven-lakes::after{background:linear-gradient(180deg,#6ca8ce24,transparent 28%,transparent 76%,#0b364366)}
.nk-seven-lakes .nk-hud{border-top-color:#a8dfd0;background:linear-gradient(180deg,#102735dd,#10273593 72%,transparent)}
.nk-seven-lakes .nk-stats{border-color:#a3ddca77}.nk-seven-lakes .nk-speed span{color:#c7ebd2}
.nk-seven-lakes .nk-hud-actions button{border-color:#9ed8ca77;background:#173644d9}
.nk-seven-lakes .nk-control{border-color:#9ed8ca77}
.nk-seven-lakes .nk-flash{border-color:#b6e6d2;background:#163340e8;box-shadow:0 0 35px #78c1ad66}
.nk-seven-lakes .nk-next-circuit{border-color:#a3dbca;background:linear-gradient(110deg,#1c504e,#23425c);color:#e2f9ed}
'''
p.write_text(s,encoding='utf-8',newline='\n')
print('styles integrated')
