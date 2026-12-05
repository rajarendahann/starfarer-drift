// World simulation and physics for Starfarer Drift
export const MAP_SIZE = 4800;

const PLANET_DATA = [
  { name: 'Aethelgard-4', x: 800, y: 700, radius: 90, color: '#38bdf8', lore: 'Rich silicate crust with dormant automated beacons broadcasting ancient star coordinates.' },
  { name: 'Vesperia Prime', x: 2200, y: 900, radius: 120, color: '#c084fc', lore: 'Perpetual twilight world bathed in purple auroras; atmospheric pressure stable.' },
  { name: 'Kryos IV', x: 3800, y: 800, radius: 100, color: '#38afd1', lore: 'Glacial expanse concealing subterranean methane oceans and crystalline mineral deposits.' },
  { name: 'Oasis-9', x: 1200, y: 2200, radius: 110, color: '#facc15', lore: 'Temperate haven with vast silicate dunes and mineral-rich mineral geysers.' },
  { name: 'Chronos Reach', x: 2600, y: 2400, radius: 140, color: '#fb923c', lore: 'Orbital debris field surrounding a collapsed gravity well; high mineral density.' },
  { name: 'Solitude-B', x: 4000, y: 2000, radius: 85, color: '#f87171', lore: 'Silent rocky body scarred by primordial meteor impacts; trace noble gases detected.' },
  { name: 'Zephyr Haven', x: 900, y: 3900, radius: 130, color: '#4ade80', lore: 'High-velocity atmospheric jet streams powering colossal crystalline spire formations.' },
  { name: 'Nebulas Eye', x: 2300, y: 3800, radius: 160, color: '#2dd4bf', lore: 'Dense gas giant core surrounded by luminescent plasma rings and metallic asteroids.' },
  { name: 'Verdant Reach', x: 3900, y: 3900, radius: 105, color: '#86efac', lore: 'Uncharted biosphere with bioluminescent flora radiating faint harmonic frequencies.' },
  { name: 'Titans Dust', x: 1600, y: 1500, radius: 95, color: '#fb7185', lore: 'Arid wasteland of iron-oxide sands and ancient monoliths of unknown origin.' },
  { name: 'Echo-7', x: 3200, y: 1500, radius: 80, color: '#818cf8', lore: 'Hollow seismic structure reflecting acoustic anomalies across the quadrant.' },
  { name: 'Phaetons Rest', x: 1500, y: 3100, radius: 115, color: '#fdba74', lore: 'Radiant molten caldera rich in heavy isotopes and rare stellar dust.' },
  { name: 'Nova Prime', x: 2900, y: 3100, radius: 135, color: '#e879f9', lore: 'Remnant of a primordial star system offering pristine deep-space data archives.' },
  { name: 'Zenith Star', x: 2400, y: 1600, radius: 150, color: '#fde047', lore: 'Outer rim navigational beacon marking the frontier of the known sector.' }
];

export function createWorld(randomSeed) {
  let rngVal = randomSeed || 12345;
  function rnd() {
    rngVal = (rngVal * 16807) % 2147483647;
    return (rngVal - 1) / 2147483646;
  }

  const player = {
    x: MAP_SIZE / 2,
    y: MAP_SIZE / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: 100,
    maxFuel: 100,
    minerals: 0,
    score: 0
  };

  const planets = PLANET_DATA.map((p, idx) => ({
    id: idx,
    name: p.name,
    x: p.x,
    y: p.y,
    radius: p.radius,
    color: p.color,
    lore: p.lore,
    visited: false
  }));

  // Asteroid mineral clusters
  const asteroids = [];
  for (let i = 0; i < 35; i++) {
    asteroids.push({
      x: rnd() * (MAP_SIZE - 400) + 200,
      y: rnd() * (MAP_SIZE - 400) + 200,
      radius: 18 + rnd() * 25,
      collected: false,
      value: 5 + Math.floor(rnd() * 15)
    });
  }

  // Thruster particles, scan wave effects, planet scan waves, and floating text
  const particles = [];
  const scanWaves = [];
  const planetScanWaves = [];
  const floatingTexts = [];

  function reset() {
    player.x = MAP_SIZE / 2;
    player.y = MAP_SIZE / 2;
    player.vx = 0;
    player.vy = 0;
    player.angle = -Math.PI / 2;
    player.fuel = 100;
    player.minerals = 0;
    player.score = 0;
    for (const p of planets) p.visited = false;
    for (const a of asteroids) a.collected = false;
    particles.length = 0;
    scanWaves.length = 0;
    planetScanWaves.length = 0;
    floatingTexts.length = 0;
  }

  function step(dt, controls) {
    if (player.fuel <= 0) return { gameOver: true, events: [] };

    const events = [];

    // Rotation controls
    const turnSpeed = 3.2;
    if (controls.left) player.angle -= turnSpeed * dt;
    if (controls.right) player.angle += turnSpeed * dt;

    // Thrust control
    const thrustPower = 280;
    const drag = 0.985;

    player.vx *= drag;
    player.vy *= drag;

    if (controls.thrust && player.fuel > 0) {
      player.vx += Math.cos(player.angle) * thrustPower * dt;
      player.vy += Math.sin(player.angle) * thrustPower * dt;
      player.fuel = Math.max(0, player.fuel - 14 * dt);

      // Spawn amber thruster particle trail behind ship
      if (Math.random() < 0.8) {
        particles.push({
          x: player.x - Math.cos(player.angle) * 18 + (rnd() - 0.5) * 6,
          y: player.y - Math.sin(player.angle) * 18 + (rnd() - 0.5) * 6,
          vx: -player.vx * 0.4 + (rnd() - 0.5) * 50,
          vy: -player.vy * 0.4 + (rnd() - 0.5) * 50,
          size: 2 + rnd() * 2.5,
          life: 0.6,
          maxLife: 0.6,
          color: Math.random() < 0.5 ? '#fb923c' : '#facc15'
        });
      }
    } else if (controls.reverse && player.fuel > 0) {
      player.vx -= Math.cos(player.angle) * (thrustPower * 0.5) * dt;
      player.vy -= Math.sin(player.angle) * (thrustPower * 0.5) * dt;
      player.fuel = Math.max(0, player.fuel - 8 * dt);
    }

    // Update position
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // World boundary wrap or clamp
    player.x = Math.max(100, Math.min(MAP_SIZE - 100, player.x));
    player.y = Math.max(100, Math.min(MAP_SIZE - 100, player.y));

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    // Update scan waves
    for (let i = scanWaves.length - 1; i >= 0; i--) {
      const sw = scanWaves[i];
      sw.radius += sw.speed * dt;
      sw.life -= dt;
      if (sw.life <= 0) scanWaves.splice(i, 1);
    }

    // Update planet scan waves
    for (let i = planetScanWaves.length - 1; i >= 0; i--) {
      const psw = planetScanWaves[i];
      psw.radius += psw.speed * dt;
      psw.life -= dt;
      if (psw.life <= 0) planetScanWaves.splice(i, 1);
    }

    // Update floating texts
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    // Check asteroid collections
    for (const ast of asteroids) {
      if (ast.collected) continue;
      const dx = ast.x - player.x;
      const dy = ast.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < ast.radius + 18) {
        ast.collected = true;
        player.minerals += ast.value;
        player.fuel = Math.min(player.maxFuel, player.fuel + 15);
        events.push({ type: 'pickup', value: ast.value });
        floatingTexts.push({
          x: ast.x,
          y: ast.y - ast.radius,
          vy: -22,
          text: `+${ast.value} MINERALS`,
          life: 1.0,
          maxLife: 1.0,
          color: '#38bdf8'
        });
      }
    }

    return {
      gameOver: player.fuel <= 0,
      events
    };
  }

  function triggerScan() {
    // Add player scan wave
    scanWaves.push({
      x: player.x,
      y: player.y,
      radius: 10,
      maxRadius: 220,
      speed: 400,
      life: 0.5,
      maxLife: 0.5
    });

    let scannedAny = false;
    for (const planet of planets) {
      const dist = Math.hypot(planet.x - player.x, planet.y - player.y);
      if (dist < planet.radius + 90) {
        scannedAny = true;
        // Trigger expanding scan ring on the planet
        planetScanWaves.push({
          x: planet.x,
          y: planet.y,
          radius: planet.radius,
          maxRadius: planet.radius * 2.8,
          speed: 280,
          life: 0.9,
          maxLife: 0.9
        });

        if (!planet.visited) {
          planet.visited = true;
          player.minerals += 50;
          player.fuel = Math.min(player.maxFuel, player.fuel + 40);
          player.score += 100;
          floatingTexts.push({
            x: planet.x,
            y: planet.y - planet.radius - 10,
            vy: -28,
            text: '+50 MINERALS',
            life: 1.4,
            maxLife: 1.4,
            color: '#4ade80'
          });
          return { success: true, planet };
        } else {
          floatingTexts.push({
            x: planet.x,
            y: planet.y - planet.radius - 10,
            vy: -28,
            text: '[SCANNED]',
            life: 1.0,
            maxLife: 1.0,
            color: '#38bdf8'
          });
          return { success: true, planet };
        }
      }
    }
    return { success: scannedAny, planet: null };
  }

  reset();

  return {
    state: player,
    planets,
    asteroids,
    particles,
    scanWaves,
    planetScanWaves,
    floatingTexts,
    reset,
    step,
    triggerScan
  };
}