// Native HTML5 Canvas oscilloscope-style PWM waveform renderer (zero external libraries)

function formatTimeShort(sec) {
  if (sec >= 1) return `${Number(sec.toFixed(3))} s`;
  if (sec >= 1e-3) return `${Number((sec * 1e3).toFixed(3))} ms`;
  if (sec >= 1e-6) return `${Number((sec * 1e6).toFixed(2))} µs`;
  return `${Number((sec * 1e9).toFixed(1))} ns`;
}

export function drawPwmWaveform(canvas, opts) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const {
    freqHz = 1000,
    dutyPct = 50,
    polarity = 'high', // 'high' or 'low'
    cycles = 3,
    isDark = true
  } = opts;

  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(300, Math.floor(rect.width || 640));
  const height = Math.max(180, Math.floor(rect.height || 220));

  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Scope palette
  const bg = isDark ? '#060c14' : '#0f172a';
  const gridMajor = 'rgba(148, 163, 184, 0.16)';
  const gridMinor = 'rgba(148, 163, 184, 0.07)';
  const traceColor = '#38bdf8';
  const fillHigh = 'rgba(56, 189, 248, 0.13)';
  const labelColor = '#cbd5e1';
  const accentColor = '#4ade80';
  const dimColor = '#94a3b8';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const padL = 46;
  const padR = 18;
  const padT = 34;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const yHigh = padT + plotH * 0.18;
  const yLow = padT + plotH * 0.84;

  // Draw oscilloscope grid
  ctx.lineWidth = 1;
  const vDivs = 12;
  const hDivs = 4;
  for (let i = 0; i <= vDivs; i++) {
    const x = padL + (plotW * i) / vDivs;
    ctx.strokeStyle = i % 4 === 0 ? gridMajor : gridMinor;
    ctx.beginPath();
    ctx.moveTo(x, padT);
    ctx.lineTo(x, padT + plotH);
    ctx.stroke();
  }
  for (let j = 0; j <= hDivs; j++) {
    const y = padT + (plotH * j) / hDivs;
    ctx.strokeStyle = j === 0 || j === hDivs ? gridMajor : gridMinor;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + plotW, y);
    ctx.stroke();
  }

  // Voltage axis labels
  ctx.font = '11px Consolas, "Courier New", monospace';
  ctx.fillStyle = dimColor;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('3.3V', padL - 6, yHigh);
  ctx.fillText('0V', padL - 6, yLow);

  const dutyFrac = Math.max(0, Math.min(1, dutyPct / 100));
  const activeY = polarity === 'high' ? yHigh : yLow;
  const idleY = polarity === 'high' ? yLow : yHigh;
  const cycleW = plotW / cycles;

  // Shaded active region per cycle
  if (dutyFrac > 0 && dutyFrac < 1) {
    ctx.fillStyle = fillHigh;
    for (let c = 0; c < cycles; c++) {
      const x0 = padL + c * cycleW;
      const wActive = cycleW * dutyFrac;
      ctx.fillRect(x0, Math.min(yHigh, yLow), wActive, Math.abs(yLow - yHigh));
    }
  } else if (dutyFrac === 1) {
    ctx.fillStyle = fillHigh;
    ctx.fillRect(padL, yHigh, plotW, yLow - yHigh);
  }

  // Draw PWM trace
  ctx.strokeStyle = traceColor;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'miter';
  ctx.beginPath();

  if (dutyFrac <= 0) {
    ctx.moveTo(padL, idleY);
    ctx.lineTo(padL + plotW, idleY);
  } else if (dutyFrac >= 1) {
    ctx.moveTo(padL, activeY);
    ctx.lineTo(padL + plotW, activeY);
  } else {
    for (let c = 0; c < cycles; c++) {
      const x0 = padL + c * cycleW;
      const xMid = x0 + cycleW * dutyFrac;
      const x1 = x0 + cycleW;
      if (c === 0) {
        ctx.moveTo(x0, idleY);
        ctx.lineTo(x0, activeY);
      } else {
        ctx.lineTo(x0, activeY);
      }
      ctx.lineTo(xMid, activeY);
      ctx.lineTo(xMid, idleY);
      ctx.lineTo(x1, idleY);
    }
  }
  ctx.stroke();

  // Top telemetry readout
  const periodSec = freqHz > 0 ? 1 / freqHz : 0;
  const tActive = periodSec * dutyFrac;
  const tIdle = periodSec * (1 - dutyFrac);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 12px Consolas, "Courier New", monospace';
  ctx.fillStyle = accentColor;
  ctx.fillText(`CH1 PWM (${polarity === 'high' ? 'Active High' : 'Active Low'})`, padL, 16);

  ctx.textAlign = 'right';
  ctx.fillStyle = labelColor;
  ctx.font = '11.5px Consolas, "Courier New", monospace';
  ctx.fillText(
    `T = ${formatTimeShort(periodSec)}  |  t_on = ${formatTimeShort(tActive)}  |  t_off = ${formatTimeShort(tIdle)}`,
    padL + plotW,
    16
  );

  // Bottom period bracket on Cycle 1
  const bx0 = padL;
  const bx1 = padL + cycleW;
  const by = padT + plotH + 14;
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(bx0, by - 4);
  ctx.lineTo(bx0, by + 4);
  ctx.moveTo(bx0, by);
  ctx.lineTo(bx1, by);
  ctx.moveTo(bx1, by - 4);
  ctx.lineTo(bx1, by + 4);
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.textAlign = 'center';
  ctx.font = '11px Consolas, "Courier New", monospace';
  ctx.fillText(`T = ${formatTimeShort(periodSec)} (${dutyPct.toFixed(1)}%)`, (bx0 + bx1) / 2, by + 13);
}
