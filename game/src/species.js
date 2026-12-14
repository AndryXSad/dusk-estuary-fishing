// The estuary's fish: where they live, when they feed, how hard they fight.
export const SPOTS = [
  { id: 'mangrove', name: 'Mangrove Shallows', key: '1', depth: 'shallow', tint: '#2e7d6b',
    note: 'Roots and shade. Small fish, quick bites, the odd snapper at dusk.' },
  { id: 'channel', name: 'Deep Channel', key: '2', depth: 'deep', tint: '#1d5f86',
    note: 'The old river bed. Slow bites, heavy fish, line-snapping runs.' },
  { id: 'rocks', name: 'Rocky Point', key: '3', depth: 'mid', tint: '#3a6ea5',
    note: 'Barnacled stone and current. Trevally hunt here at first light.' },
];

export const PHASES = [
  { id: 'dawn', name: 'Dawn', sky: ['#2b3a67', '#e88ca0', '#ffd9a0'], sun: 0.16, light: 0.75 },
  { id: 'morning', name: 'Morning', sky: ['#7ec8e3', '#bfe8f5', '#fff3d6'], sun: 0.34, light: 1 },
  { id: 'afternoon', name: 'Afternoon', sky: ['#5aa7d6', '#a8dcf0', '#ffeec2'], sun: 0.58, light: 1 },
  { id: 'dusk', name: 'Dusk', sky: ['#3a2e5c', '#c65d7b', '#ffb36b'], sun: 0.8, light: 0.8 },
  { id: 'night', name: 'Night', sky: ['#0b1026', '#1c2a4a', '#33507a'], sun: 0.95, light: 0.45 },
];

// weight: base rarity weight; spots/phases multiply it. fight 0..1 drives surges.
export const SPECIES = [
  { id: 'dace', name: 'Silver Dace', spots: { mangrove: 5, channel: 1, rocks: 2 },
    phases: { dawn: 1.4, morning: 1.6, afternoon: 1.2, dusk: 1, night: 0.3 },
    cm: [14, 26], coinsPerKg: 6, fight: 0.15, body: '#cfd8dc', belly: '#f4f7f7', fin: '#90a4ae', stripe: '#78909c' },
  { id: 'perch', name: 'Ember Perch', spots: { mangrove: 4, channel: 1, rocks: 3 },
    phases: { dawn: 1.2, morning: 1.3, afternoon: 1.4, dusk: 1.5, night: 0.4 },
    cm: [18, 34], coinsPerKg: 9, fight: 0.3, body: '#e07b39', belly: '#ffd9a8', fin: '#b34a1f', stripe: '#8a3418' },
  { id: 'snapper', name: 'Mangrove Snapper', spots: { mangrove: 3.4, channel: 1.4, rocks: 1 },
    phases: { dawn: 1, morning: 0.7, afternoon: 0.8, dusk: 2.2, night: 1.4 },
    cm: [26, 52], coinsPerKg: 16, fight: 0.5, body: '#a63d40', belly: '#e8b4a0', fin: '#7c2d30', stripe: '#5f2124' },
  { id: 'trevally', name: 'Rock Trevally', spots: { mangrove: 0.4, channel: 1.6, rocks: 4 },
    phases: { dawn: 2.2, morning: 1.5, afternoon: 1, dusk: 1.3, night: 0.5 },
    cm: [30, 64], coinsPerKg: 18, fight: 0.65, body: '#5b8e7d', belly: '#dcefe4', fin: '#38604f', stripe: '#f2c14e' },
  { id: 'catfish', name: 'Channel Catfish', spots: { mangrove: 1, channel: 4, rocks: 0.6 },
    phases: { dawn: 0.8, morning: 0.6, afternoon: 0.7, dusk: 1.6, night: 2.4 },
    cm: [38, 88], coinsPerKg: 13, fight: 0.7, body: '#4a5568', belly: '#a8b2c1', fin: '#2f3745', stripe: '#232a36', whiskers: true },
  { id: 'eel', name: 'Lantern Eel', spots: { mangrove: 1.6, channel: 2.2, rocks: 0.8 },
    phases: { dawn: 0.3, morning: 0.2, afternoon: 0.2, dusk: 1.4, night: 3 },
    cm: [45, 95], coinsPerKg: 22, fight: 0.55, body: '#31572c', belly: '#cfe8a8', fin: '#1e3a1a', stripe: '#f2e14e', eel: true },
  { id: 'barramundi', name: 'Old Barramundi', spots: { mangrove: 1.2, channel: 2.6, rocks: 1.2 },
    phases: { dawn: 1.6, morning: 1, afternoon: 0.9, dusk: 1.9, night: 1.1 },
    cm: [48, 104], coinsPerKg: 26, fight: 0.85, body: '#8a9a5b', belly: '#eef0d8', fin: '#5c6b3a', stripe: '#47542c' },
  { id: 'koi', name: 'Ember Koi', spots: { mangrove: 0.7, channel: 0.7, rocks: 0.7 },
    phases: { dawn: 1.5, morning: 1, afternoon: 1, dusk: 2, night: 0.8 },
    cm: [32, 58], coinsPerKg: 60, fight: 0.45, body: '#f4f1de', belly: '#ffffff', fin: '#e07a5f', stripe: '#d1495b', patches: true },
  { id: 'king', name: 'Estuary King', spots: { mangrove: 0.15, channel: 1, rocks: 0.5 },
    phases: { dawn: 1.2, morning: 0.7, afternoon: 0.7, dusk: 1.8, night: 1.6 },
    cm: [80, 150], coinsPerKg: 45, fight: 1, body: '#30638e', belly: '#d9ecf7', fin: '#1d425f', stripe: '#f2c14e' },
];

export function pickSpecies(rng, spotId, phaseId, glowLure) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    let w = (s.spots[spotId] ?? 0.2) * (s.phases[phaseId] ?? 1);
    if (glowLure && (phaseId === 'night' || phaseId === 'dusk') && s.coinsPerKg >= 22) w *= 2.4;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollCatch(rng, species) {
  const t = Math.pow(rng(), 1.6); // big ones are rare
  const cm = Math.round(species.cm[0] + t * (species.cm[1] - species.cm[0]));
  const kg = Math.max(0.05, Math.pow(cm / 100, 3) * 11 * (0.85 + rng() * 0.4));
  const coins = Math.max(1, Math.round(kg * species.coinsPerKg));
  const trophy = t > 0.82;
  return { species, cm, kg: Math.round(kg * 100) / 100, coins, trophy };
}
