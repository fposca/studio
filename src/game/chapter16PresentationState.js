// Presentation only: never writes quest state, damage, hitboxes or combat clocks.
export function chapter16PresentationState(p, closureAge = 0) {
  const resonance = p.finalReady ? 3 : Math.min(3, p.finalInput?.length || 0);
  const closure = p.completed ? Math.min(1, Math.max(0, closureAge) / 6) : 0;
  const shield = p.bossIntroduced && p.bossHealth <= 6 && !p.shieldBroken && !p.defeated;
  const state = p.defeated ? closure >= 1 ? 'contained' : 'collapse'
    : p.anomalyAwake ? 'overload' : shield ? 'control' : p.bossIntroduced || p.arenaUnlocked ? 'alert' : 'stable';
  return { state, resonance, closure, shield,
    cyan: p.defeated ? .7 + closure * .3 : resonance / 3,
    red: p.anomalyAwake && !p.defeated ? 1 - resonance / 3 : 0,
    energy: p.defeated ? .4 * (1 - closure) : p.anomalyAwake ? 1.35 - resonance * .15 : shield ? 1.15 : p.bossIntroduced ? .92 : .7,
    orbitSpeed: p.defeated ? .12 * (1 - closure) : p.anomalyAwake ? .75 - resonance * .17 : shield ? .38 : .16,
  };
}

export function chapter16EffectBudget(tier) {
  const key = tier === 'low' ? 'low' : tier === 'medium' ? 'medium' : 'high';
  return { tier: key, ambient: key === 'low' ? 36 : key === 'medium' ? 90 : 180,
    core: key === 'low' ? 24 : key === 'medium' ? 48 : 96,
    motes: key === 'low' ? 16 : key === 'medium' ? 40 : 80,
    sparks: key === 'low' ? 16 : key === 'medium' ? 32 : 64,
    shadowSize: key === 'low' ? 0 : key === 'medium' ? 512 : 1024 };
}
