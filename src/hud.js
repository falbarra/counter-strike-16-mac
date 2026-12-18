import { WEAPONS } from './weapons.js';

export class HudController {
  constructor() {
    this.elHp = document.getElementById('hud-hp');
    this.elArmor = document.getElementById('hud-armor');
    this.elTimer = document.getElementById('hud-timer');
    this.elMoney = document.getElementById('hud-money');
    this.elAmmo = document.getElementById('hud-ammo');
    this.elWeapon = document.getElementById('hud-weapon');
    this.elScoreCT = document.getElementById('score-ct');
    this.elScoreT = document.getElementById('score-t');
    this.elKillfeed = document.getElementById('killfeed');
    this.elBanner = document.getElementById('round-banner');
    this.elHint = document.getElementById('action-hint');
    this.elProgressWrap = document.getElementById('action-progress-wrap');
    this.elProgressFill = document.getElementById('action-progress-fill');
    this.elProgressLabel = document.getElementById('action-progress-label');
    this.elCrosshair = document.getElementById('crosshair');
    this.elScope = document.getElementById('awp-scope');
    this.elDamage = document.getElementById('damage-flash');
    this.elBuyMenu = document.getElementById('buy-menu');
    this.elScoreboard = document.getElementById('scoreboard');
    this.elFps = document.getElementById('fps-counter');

    this.radarCanvas = document.getElementById('radar-canvas');
    this.radarCtx = this.radarCanvas.getContext('2d');
    this.bannerTimer = 0;
    this.damageTimer = 0;
  }

  updateStats(player, roundTime, bombState, scores, fps) {
    this.elHp.textContent = Math.max(0, Math.ceil(player.hp));
    this.elHp.style.color = player.hp <= 25 ? '#ff3b30' : '#ffb000';
    this.elArmor.textContent = Math.max(0, Math.ceil(player.armor));
    this.elMoney.textContent = `$ ${player.money}`;
    this.elScoreCT.textContent = scores.CT;
    this.elScoreT.textContent = scores.T;
    this.elFps.textContent = `${fps} FPS`;

    if (bombState.planted) {
      const t = Math.max(0, bombState.timer);
      this.elTimer.textContent = `C4 ${t.toFixed(1)}`;
      this.elTimer.style.color = Math.floor(t * 4) % 2 === 0 ? '#ff3333' : '#ffb000';
    } else {
      const m = Math.floor(Math.max(0, roundTime) / 60);
      const s = Math.floor(Math.max(0, roundTime) % 60).toString().padStart(2, '0');
      this.elTimer.textContent = `${m}:${s}`;
      this.elTimer.style.color = roundTime <= 15 ? '#ff3b30' : '#ffb000';
    }

    const wInst = player.getActiveWeapon();
    const wDef = WEAPONS[wInst.id];
    this.elWeapon.textContent = wDef.name + (wInst.silenced ? ' [SIL]' : '') + (player.reloading ? ' (RELOADING)' : '');
    if (wDef.clipSize > 0) {
      this.elAmmo.textContent = `${wInst.ammo}  |  ${wInst.reserve}`;
    } else {
      this.elAmmo.textContent = wInst.id === 'c4' ? 'PLANT [E]' : '--';
    }
  }

  updateCrosshair(spreadPx, scoped) {
    this.elScope.style.display = scoped ? 'block' : 'none';
    this.elCrosshair.style.display = scoped ? 'none' : 'block';
    const gap = Math.round(Math.max(4, Math.min(34, spreadPx)));
    this.elCrosshair.style.setProperty('--gap', `${gap}px`);
  }

  flashDamage() {
    this.damageTimer = 0.25;
    this.elDamage.style.opacity = '0.65';
  }

  showBanner(text, duration = 3.0) {
    this.elBanner.textContent = text;
    this.elBanner.style.opacity = '1';
    this.bannerTimer = duration;
  }

  setHint(text) {
    this.elHint.textContent = text || '';
    this.elHint.style.display = text ? 'block' : 'none';
  }

  setProgress(label, pct) {
    if (pct <= 0) {
      this.elProgressWrap.style.display = 'none';
    } else {
      this.elProgressWrap.style.display = 'block';
      this.elProgressLabel.textContent = label;
      this.elProgressFill.style.width = `${Math.min(100, pct * 100)}%`;
    }
  }

  addKillfeed(killerName, killerTeam, victimName, victimTeam, weaponName, headshot) {
    const row = document.createElement('div');
    row.className = 'kf-row';
    const kCol = killerTeam === 'CT' ? '#79b8ff' : '#f2b05e';
    const vCol = victimTeam === 'CT' ? '#79b8ff' : '#f2b05e';
    row.innerHTML = `<span style="color:${kCol}">${killerName}</span> <span class="kf-wpn">[${weaponName}${headshot ? ' • HS' : ''}]</span> <span style="color:${vCol}">${victimName}</span>`;
    this.elKillfeed.prepend(row);
    while (this.elKillfeed.children.length > 5) {
      this.elKillfeed.lastChild.remove();
    }
    setTimeout(() => row.remove(), 6000);
  }

  updateScoreboard(visible, player, bots, scores) {
    this.elScoreboard.style.display = visible ? 'flex' : 'none';
    if (!visible) return;
    const all = [
      { name: 'You (Player)', team: player.team, kills: player.kills, deaths: player.deaths, money: player.money, alive: player.alive, isMe: true },
      ...bots.map(b => ({ name: b.name, team: b.team, kills: b.kills, deaths: b.deaths, money: b.money, alive: b.alive, isMe: false }))
    ];
    const renderTeam = (team) => all
      .filter(p => p.team === team)
      .sort((a, b) => b.kills - a.kills)
      .map(p => `<tr class="${p.isMe ? 'me-row' : ''} ${p.alive ? '' : 'dead-row'}"><td>${p.name}</td><td>${p.alive ? 'ALIVE' : 'DEAD'}</td><td>${p.kills}</td><td>${p.deaths}</td><td>$${p.money}</td></tr>`)
      .join('');

    document.getElementById('sb-ct-score').textContent = scores.CT;
    document.getElementById('sb-t-score').textContent = scores.T;
    document.getElementById('sb-ct-body').innerHTML = renderTeam('CT');
    document.getElementById('sb-t-body').innerHTML = renderTeam('T');
  }

  drawRadar(player, bots, bombState, bombSites) {
    const ctx = this.radarCtx;
    const w = this.radarCanvas.width;
    const r = w / 2;
    ctx.clearRect(0, 0, w, w);

    // Classic CS 1.6 translucent green radar circle
    ctx.save();
    ctx.beginPath();
    ctx.arc(r, r, r - 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(18, 42, 24, 0.72)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(120, 220, 140, 0.55)';
    ctx.stroke();
    ctx.clip();

    // Crosshairs
    ctx.strokeStyle = 'rgba(120, 220, 140, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(r, 0); ctx.lineTo(r, w);
    ctx.moveTo(0, r); ctx.lineTo(w, r);
    ctx.stroke();

    const scale = 1.25;
    const cosY = Math.cos(-player.phys.yaw);
    const sinY = Math.sin(-player.phys.yaw);

    const toRadar = (wx, wz) => {
      const dx = wx - player.phys.x;
      const dz = wz - player.phys.z;
      const rx = dx * cosY - dz * sinY;
      const rz = dx * sinY + dz * cosY;
      return { x: r + rx * scale, y: r + rz * scale };
    };

    // Bomb sites A & B
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const s of bombSites) {
      const pt = toRadar(s.x, s.z);
      ctx.fillStyle = 'rgba(255, 196, 60, 0.85)';
      ctx.fillText(s.name, pt.x, pt.y);
    }

    // Planted C4 blinking dot
    if (bombState.planted) {
      const pt = toRadar(bombState.x, bombState.z);
      ctx.fillStyle = Math.floor(performance.now() / 220) % 2 === 0 ? '#ff2222' : '#ffff00';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Teammates (green/blue) & spotted enemies (red)
    for (const b of bots) {
      if (!b.alive) continue;
      if (b.team !== player.team && !b.spotted) continue;
      const pt = toRadar(b.x, b.z);
      ctx.fillStyle = b.team === player.team ? '#52ff7a' : '#ff3b30';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player center arrow
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(r, r - 4);
    ctx.lineTo(r - 3, r + 3);
    ctx.lineTo(r + 3, r + 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  tick(dt) {
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.elBanner.style.opacity = '0';
    }
    if (this.damageTimer > 0) {
      this.damageTimer -= dt;
      this.elDamage.style.opacity = String(Math.max(0, this.damageTimer * 2.4));
    }
  }
}
