// Canvas renderer for Starfarer Drift
import { MAP_SIZE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_DRIFT = 'drift';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let width = window.innerWidth;
  let height = window.innerHeight;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  resize();
  window.addEventListener('resize', resize);

  // Pre-generate 3 parallax star layers
  const starsLayer1 = []; // Far: ~300 tiny dim stars
  const starsLayer2 = []; // Mid: ~150 stars
  const starsLayer3 = []; // Near: ~60 stars with glow

  for (let i = 0; i < 300; i++) {
    starsLayer1.push({ x: Math.random() * MAP_SIZE, y: Math.random() * MAP_SIZE, size: 1, alpha: 0.2 + Math.random() * 0.3 });
  }
  for (let i = 0; i < 150; i++) {
    starsLayer2.push({ x: Math.random() * MAP_SIZE, y: Math.random() * MAP_SIZE, size: 1.5, alpha: 0.4 + Math.random() * 0.4 });
  }
  for (let i = 0; i < 60; i++) {
    starsLayer3.push({ x: Math.random() * MAP_SIZE, y: Math.random() * MAP_SIZE, size: 2.2, alpha: 0.7 + Math.random() * 0.3 });
  }

  // Pre-generate 5 large very-low-alpha nebula tint blobs in world space
  const nebulaBlobs = [
    { x: 1000, y: 1000, radius: 800, color: 'rgba(45, 212, 191, 0.08)' }, // teal
    { x: 3600, y: 1100, radius: 950, color: 'rgba(192, 132, 252, 0.08)' }, // purple
    { x: 2400, y: 2600, radius: 1000, color: 'rgba(251, 146, 60, 0.07)' }, // amber
    { x: 1200, y: 3800, radius: 850, color: 'rgba(74, 222, 128, 0.07)' },  // green
    { x: 3800, y: 3600, radius: 900, color: 'rgba(56, 189, 248, 0.08)' }   // sky
  ];

  function draw(world, worldData, screen, uiState) {
    const player = world;
    const camX = player.x - width / 2;
    const camY = player.y - height / 2;

    // Background fill
    ctx.fillStyle = '#0b0f19';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    // Parallax background layer 1 (Far, slow scroll factor 0.15)
    ctx.fillStyle = '#ffffff';
    for (const s of starsLayer1) {
      const sx = (s.x - camX * 0.15 + MAP_SIZE) % MAP_SIZE;
      const sy = (s.y - camY * 0.15 + MAP_SIZE) % MAP_SIZE;
      if (sx >= -10 && sx <= width + 10 && sy >= -10 && sy <= height + 10) {
        ctx.globalAlpha = s.alpha;
        ctx.fillRect(sx, sy, s.size, s.size);
      }
    }

    // Parallax background layer 2 (Mid scroll factor 0.5)
    for (const s of starsLayer2) {
      const sx = (s.x - camX * 0.5 + MAP_SIZE) % MAP_SIZE;
      const sy = (s.y - camY * 0.5 + MAP_SIZE) % MAP_SIZE;
      if (sx >= -10 && sx <= width + 10 && sy >= -10 && sy <= height + 10) {
        ctx.globalAlpha = s.alpha;
        ctx.fillRect(sx, sy, s.size, s.size);
      }
    }
    ctx.restore();

    ctx.save();
    // Apply camera translation for world space rendering
    ctx.translate(-camX, -camY);

    // Draw Nebula Tint Blobs in world space
    for (const neb of nebulaBlobs) {
      const grad = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.radius);
      grad.addColorStop(0, neb.color);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(neb.x, neb.y, neb.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Parallax foreground stars (layer 3, factor 0.85 with slight glow)
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 4;
    ctx.fillStyle = '#38bdf8';
    for (const s of starsLayer3) {
      const sx = (s.x - camX * 0.85 + MAP_SIZE) % MAP_SIZE;
      const sy = (s.y - camY * 0.85 + MAP_SIZE) % MAP_SIZE;
      if (sx >= -10 && sx <= width + 10 && sy >= -10 && sy <= height + 10) {
        ctx.globalAlpha = s.alpha;
        ctx.fillRect(sx, sy, s.size, s.size);
      }
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1.0;

    // Draw Asteroids / Mineral clusters
    for (const ast of worldData.asteroids) {
      if (ast.collected) continue;
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ast.x, ast.y, ast.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Mineral glow crystals inside asteroid
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(ast.x - 3, ast.y - 3, 4, 0, Math.PI * 2);
      ctx.arc(ast.x + 4, ast.y + 2, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw Planets
    let nearPlanet = null;
    for (const planet of worldData.planets) {
      const dist = Math.hypot(planet.x - player.x, planet.y - player.y);
      if (dist < planet.radius + 90) {
        nearPlanet = planet;
      }

      // Atmosphere glow ring
      const grad = ctx.createRadialGradient(planet.x, planet.y, planet.radius * 0.8, planet.x, planet.y, planet.radius * 1.4);
      grad.addColorStop(0, planet.color);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(planet.x, planet.y, planet.radius * 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Planet body
      ctx.fillStyle = planet.color;
      ctx.beginPath();
      ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
      ctx.fill();

      // Planet shadow / shading crescent
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.beginPath();
      ctx.arc(planet.x + planet.radius * 0.2, planet.y, planet.radius * 0.95, 0, Math.PI * 2);
      ctx.fill();

      // Planet name label & visit indicator
      ctx.font = '14px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = planet.visited ? '#4ade80' : '#cbd5e1';
      ctx.fillText(`${planet.name} ${planet.visited ? '[SCANNED]' : ''}`, planet.x, planet.y + planet.radius + 22);
    }

    // Draw Scan Waves (Player scan waves)
    for (const sw of worldData.scanWaves) {
      const alpha = sw.life / sw.maxLife;
      ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw Planet Scan Rings (Expanding ring animation on planets during scan)
    for (const psw of worldData.planetScanWaves) {
      const alpha = psw.life / psw.maxLife;
      ctx.strokeStyle = `rgba(74, 222, 128, ${alpha})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(psw.x, psw.y, psw.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw Thruster Particle Trail
    for (const pt of worldData.particles) {
      const alpha = pt.life / pt.maxLife;
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size || 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1.0;

    // Draw Floating Text (e.g. +MINERALS)
    for (const ft of worldData.floatingTexts) {
      const alpha = ft.life / ft.maxLife;
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = ft.color;
      ctx.globalAlpha = alpha;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1.0;

    // Draw Player Ship
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);

    // Ship hull
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, -12);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cockpit canopy
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(2, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    ctx.restore(); // Restore camera translation

    // --- HUD OVERLAY ---
    if (screen === SCREEN_PLAY) {
      ctx.font = '16px monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`POS: ${Math.floor(player.x)}, ${Math.floor(player.y)}`, 24, 30);
      ctx.fillText(`MINERALS: ${player.minerals}`, 24, 56);
      ctx.fillText(`VISITED: ${worldData.planets.filter(p => p.visited).length} / ${worldData.planets.length}`, 24, 82);

      // Fuel bar
      ctx.fillText('FUEL:', 24, 112);
      ctx.fillStyle = '#334155';
      ctx.fillRect(80, 98, 200, 18);
      ctx.fillStyle = player.fuel > 25 ? '#38bdf8' : '#f87171';
      ctx.fillRect(80, 98, 200 * (player.fuel / player.maxFuel), 18);

      // Controls hint & near planet prompt
      ctx.textAlign = 'center';
      ctx.fillStyle = '#64748b';
      ctx.fillText('CONTROLS: WASD / Arrows to Pilot | E: Scan Planet | L: Log | M: Minimap', width / 2, height - 24);

      if (nearPlanet) {
        ctx.fillStyle = nearPlanet.visited ? '#4ade80' : '#facc15';
        ctx.font = 'bold 18px monospace';
        ctx.fillText(nearPlanet.visited ? `[ ${nearPlanet.name} - Scanned ]` : `[ Press E to Scan / Land on ${nearPlanet.name} ]`, width / 2, height - 64);
      }

      // Minimap overlay if enabled
      if (uiState.showMap) {
        drawMinimap(ctx, width, height, player, worldData.planets);
      }

      // Discovery Log panel if enabled
      if (uiState.showLog) {
        drawLogPanel(ctx, width, height, worldData.planets);
      }
    }

    // --- TITLE SCREEN ---
    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(11, 15, 25, 0.85)';
      ctx.fillRect(0, 0, width, height);

      ctx.textAlign = 'center';
      ctx.font = 'bold 42px monospace';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('STARFARER DRIFT', width / 2, height / 2 - 110);

      ctx.font = '18px monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Explore the uncharted sector, scan 14 worlds, and manage your stellar fuel.', width / 2, height / 2 - 60);

      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('• WASD / Arrow Keys: Rotate & Thrust', width / 2, height / 2 - 10);
      ctx.fillText('• E: Scan / Land near planets (gathers minerals & lore)', width / 2, height / 2 + 20);
      ctx.fillText('• L: Toggle Discovery Log | M: Toggle Minimap', width / 2, height / 2 + 50);

      ctx.font = 'bold 20px monospace';
      ctx.fillStyle = '#facc15';
      ctx.fillText('PRESS SPACE OR CLICK TO LAUNCH', width / 2, height / 2 + 120);
    }

    // --- DRIFT / GAME OVER SCREEN ---
    if (screen === SCREEN_DRIFT) {
      ctx.fillStyle = 'rgba(11, 15, 25, 0.9)';
      ctx.fillRect(0, 0, width, height);

      ctx.textAlign = 'center';
      ctx.font = 'bold 38px monospace';
      ctx.fillStyle = '#f87171';
      ctx.fillText('SHIP DRIFTING - FUEL DEPLETED', width / 2, height / 2 - 130);

      const visitedCount = worldData.planets.filter(p => p.visited).length;
      ctx.font = '20px monospace';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`Planets Scanned: ${visitedCount} / ${worldData.planets.length}`, width / 2, height / 2 - 70);
      ctx.fillText(`Minerals Collected: ${player.minerals}`, width / 2, height / 2 - 40);
      ctx.fillText(`Final Score: ${player.score + player.minerals}`, width / 2, height / 2 - 10);

      // Recent log summary
      ctx.font = '16px monospace';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('DISCOVERY LOG SUMMARY:', width / 2, height / 2 + 30);
      const visitedPlanets = worldData.planets.filter(p => p.visited);
      let logY = height / 2 + 60;
      if (visitedPlanets.length === 0) {
        ctx.fillStyle = '#64748b';
        ctx.fillText('No worlds scanned during this voyage.', width / 2, logY);
      } else {
        for (const p of visitedPlanets.slice(-3)) {
          ctx.fillStyle = '#cbd5e1';
          ctx.fillText(`• ${p.name}: "${p.lore.substring(0, 65)}..."`, width / 2, logY);
          logY += 24;
        }
      }

      ctx.font = 'bold 20px monospace';
      ctx.fillStyle = '#4ade80';
      ctx.fillText('PRESS R TO RESTART VOYAGE', width / 2, height / 2 + 160);
    }
  }

  function drawMinimap(ctx, w, h, player, planets) {
    const mapW = 220;
    const mapH = 220;
    const mapX = w - mapW - 24;
    const mapY = 24;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.fillRect(mapX, mapY, mapW, mapH);
    ctx.strokeRect(mapX, mapY, mapW, mapH);

    ctx.save();
    ctx.translate(mapX, mapY);

    // Draw all planets on minimap accurately using normalized coordinates
    for (const p of planets) {
      const px = (p.x / MAP_SIZE) * mapW;
      const py = (p.y / MAP_SIZE) * mapH;
      ctx.fillStyle = p.visited ? '#4ade80' : p.color;
      ctx.beginPath();
      ctx.arc(px, py, p.visited ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw player ship on minimap
    const plx = (player.x / MAP_SIZE) * mapW;
    const ply = (player.y / MAP_SIZE) * mapH;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(plx, ply, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    ctx.font = '12px monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'right';
    ctx.fillText('SECTOR MAP (M)', mapX + mapW, mapY - 6);
  }

  function drawLogPanel(ctx, w, h, planets) {
    const panelW = Math.min(680, w - 80);
    const panelH = Math.min(540, h - 80);
    const panelX = (w - panelW) / 2;
    const panelY = (h - panelH) / 2;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeRect(panelX, panelY, panelW, panelH);

    ctx.font = 'bold 20px monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'center';
    ctx.fillText('STARFARER DISCOVERY LOG (L)', panelX + panelW / 2, panelY + 36);

    const visited = planets.filter(p => p.visited);
    ctx.textAlign = 'left';
    ctx.font = '13px monospace';

    if (visited.length === 0) {
      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'center';
      ctx.fillText('No worlds scanned yet. Fly close to planets and press E.', panelX + panelW / 2, panelY + panelH / 2);
    } else {
      let yOffset = panelY + 74;
      for (const p of visited) {
        if (yOffset > panelY + panelH - 30) break;
        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 14px monospace';
        ctx.fillText(`• ${p.name}`, panelX + 30, yOffset);
        
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '13px monospace';
        // Wrap lore text neatly across lines if long
        const lore = p.lore;
        const maxLineLen = 75;
        if (lore.length <= maxLineLen) {
          ctx.fillText(lore, panelX + 50, yOffset + 18);
          yOffset += 44;
        } else {
          const part1 = lore.substring(0, maxLineLen);
          const part2 = lore.substring(maxLineLen);
          ctx.fillText(part1, panelX + 50, yOffset + 18);
          ctx.fillText(part2, panelX + 50, yOffset + 34);
          yOffset += 60;
        }
      }
    }
  }

  return { draw };
}