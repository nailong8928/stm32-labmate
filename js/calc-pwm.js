// STM32 PWM Calculator (PSC / ARR / CCR) + Canvas Waveform + HAL/SPL C Code

import { extendI18n, t, getLang } from './i18n.js';
import { registerModule, copyText, syncUrl } from './app.js';
import { drawPwmWaveform } from './canvas-wave.js';

extendI18n(
  {
    'pwm.inputs': 'PWM Parameters',
    'pwm.clk': 'Timer Clock f_CLK (MHz)',
    'pwm.freq': 'Target PWM Frequency',
    'pwm.duty': 'Duty Cycle (%)',
    'pwm.timer': 'Timer & Channel',
    'pwm.polarity': 'Output Polarity',
    'pwm.polHigh': 'Active High (PWM Mode 1)',
    'pwm.polLow': 'Active Low',
    'pwm.waveTitle': 'Real-Time PWM Waveform Preview (Canvas)',
    'pwm.results': 'Calculated PWM Registers',
    'pwm.psc': 'PSC (Prescaler)',
    'pwm.arr': 'ARR (Auto-Reload)',
    'pwm.ccr': 'CCR (Compare Value)',
    'pwm.actualFreq': 'Actual Frequency',
    'pwm.actualDuty': 'Actual Duty Cycle',
    'pwm.resolution': 'Duty Resolution',
    'pwm.formulaTitle': 'Formula & Derivation (ST RM0008 §15.3.9 PWM Mode 1)',
    'pwm.codeTitle': 'Generated PWM C Code',
    'pwm.errInvalid': 'Enter positive clock/frequency and a duty cycle between 0% and 100%.',
    'pwm.errRange': 'Target PWM frequency is out of 16-bit timer range for this clock.'
  },
  {
    'pwm.inputs': 'PWM 输入参数',
    'pwm.clk': '定时器输入时钟 f_CLK (MHz)',
    'pwm.freq': '目标 PWM 频率',
    'pwm.duty': '目标占空比 (%)',
    'pwm.timer': '定时器与通道',
    'pwm.polarity': '输出极性',
    'pwm.polHigh': '高电平有效（PWM 模式 1）',
    'pwm.polLow': '低电平有效',
    'pwm.waveTitle': '实时 PWM 波形预览（Canvas 示波器）',
    'pwm.results': 'PWM 寄存器计算结果',
    'pwm.psc': 'PSC（预分频）',
    'pwm.arr': 'ARR（重装载值）',
    'pwm.ccr': 'CCR（比较寄存器）',
    'pwm.actualFreq': '实际输出频率',
    'pwm.actualDuty': '实际占空比',
    'pwm.resolution': '占空比分辨率',
    'pwm.formulaTitle': '计算公式与出处（ST RM0008 §15.3.9 PWM 模式 1）',
    'pwm.codeTitle': '生成的 PWM 初始化 C 代码',
    'pwm.errInvalid': '请输入大于 0 的主频与频率，以及 0%–100% 的占空比。',
    'pwm.errRange': '目标 PWM 频率超出当前主频下 16 位定时器的可调范围。'
  }
);

const FREQ_MULT = { Hz: 1, kHz: 1e3 };

// Pure PWM solver (exported for unit tests)
export function solvePwm(clkMHz, freqVal, freqUnit = 'Hz', dutyPct = 50) {
  if (!(clkMHz > 0) || !(freqVal > 0) || !(dutyPct >= 0 && dutyPct <= 100)) {
    return { ok: false, reason: 'invalid' };
  }

  const clkHz = clkMHz * 1e6;
  const targetFreqHz = freqVal * (FREQ_MULT[freqUnit] || 1);
  const targetTicks = clkHz / targetFreqHz;

  const maxDiv = 65536;
  if (targetTicks < 2 || targetTicks > maxDiv * maxDiv) {
    return { ok: false, reason: 'range' };
  }

  function pwmScore(pscDiv, arrDiv, dutyErr) {
    let score = 0;
    const fCnt = clkHz / pscDiv;
    // Prefer textbook clean counter clock (1 MHz = 1 µs/tick is ideal for PWM & servos)
    if (fCnt === 1e6) score += 120;
    else if (fCnt === 1e5 || fCnt === 1e4 || fCnt === 1e7) score += 80;
    else if (Number.isInteger(fCnt) && fCnt % 10000 === 0) score += 45;

    // Prefer clean ARR+1 (1000, 10000, 20000, 100) for easy mental duty calculation
    if (arrDiv === 1000 || arrDiv === 10000 || arrDiv === 20000) score += 60;
    else if (arrDiv % 1000 === 0) score += 40;
    else if (arrDiv % 100 === 0) score += 25;

    // Penalize very low duty resolution when higher resolution is available
    if (arrDiv >= 100) score += 30;
    if (arrDiv >= 1000) score += 15;

    // Reward exact duty match
    if (dutyErr < 1e-9) score += 50;
    return score;
  }

  const minPscDiv = Math.max(1, Math.ceil(targetTicks / maxDiv));
  let best = null;

  for (let pscDiv = minPscDiv; pscDiv <= maxDiv; pscDiv++) {
    let arrDiv = Math.round(targetTicks / pscDiv);
    if (arrDiv < 2) arrDiv = 2;
    if (arrDiv > maxDiv) arrDiv = maxDiv;

    const actualFreqHz = clkHz / (pscDiv * arrDiv);
    const freqRelErr = Math.abs(actualFreqHz - targetFreqHz) / targetFreqHz;

    const ccr = Math.round((dutyPct / 100) * arrDiv);
    const actualDutyPct = (ccr / arrDiv) * 100;
    const dutyAbsErr = Math.abs(actualDutyPct - dutyPct);

    // Combined priority: frequency error first, then duty error, then friendliness
    if (!best || freqRelErr < best.freqRelErr - 1e-12) {
      best = { pscDiv, arrDiv, ccr, actualFreqHz, actualDutyPct, freqRelErr, dutyAbsErr, score: pwmScore(pscDiv, arrDiv, dutyAbsErr) };
    } else if (Math.abs(freqRelErr - best.freqRelErr) <= 1e-12) {
      if (dutyAbsErr < best.dutyAbsErr - 1e-9) {
        best = { pscDiv, arrDiv, ccr, actualFreqHz, actualDutyPct, freqRelErr, dutyAbsErr, score: pwmScore(pscDiv, arrDiv, dutyAbsErr) };
      } else if (Math.abs(dutyAbsErr - best.dutyAbsErr) <= 1e-9) {
        const s = pwmScore(pscDiv, arrDiv, dutyAbsErr);
        if (s > best.score) {
          best = { pscDiv, arrDiv, ccr, actualFreqHz, actualDutyPct, freqRelErr, dutyAbsErr, score: s };
        }
      }
    }
  }

  const psc = best.pscDiv - 1;
  const arr = best.arrDiv - 1;
  const periodSec = 1 / best.actualFreqHz;
  const resBits = Math.log2(best.arrDiv);

  return {
    ok: true,
    clkHz,
    targetFreqHz,
    targetDutyPct: dutyPct,
    psc,
    arr,
    ccr: best.ccr,
    pscDiv: best.pscDiv,
    arrDiv: best.arrDiv,
    actualFreqHz: best.actualFreqHz,
    actualDutyPct: best.actualDutyPct,
    freqErrPct: ((best.actualFreqHz - targetFreqHz) / targetFreqHz) * 100,
    periodSec,
    tHighSec: periodSec * (best.actualDutyPct / 100),
    tLowSec: periodSec * (1 - best.actualDutyPct / 100),
    resBits
  };
}

function formatFreq(hz) {
  if (hz >= 1e6) return `${Number((hz / 1e6).toFixed(4))} MHz`;
  if (hz >= 1e3) return `${Number((hz / 1e3).toFixed(4))} kHz`;
  return `${Number(hz.toFixed(4))} Hz`;
}

export function generatePwmCode(res, timName = 'TIM2', ch = '1', polarity = 'high', style = 'hal') {
  const handle = `h${timName.toLowerCase()}`;
  const halCh = `TIM_CHANNEL_${ch}`;
  const halPol = polarity === 'high' ? 'TIM_OCPOLARITY_HIGH' : 'TIM_OCPOLARITY_LOW';
  const splPol = polarity === 'high' ? 'TIM_OCPolarity_High' : 'TIM_OCPolarity_Low';
  const apbCmd = timName === 'TIM1' ? 'RCC_APB2PeriphClockCmd' : 'RCC_APB1PeriphClockCmd';
  const apbPeriph = timName === 'TIM1' ? 'RCC_APB2Periph_TIM1' : `RCC_APB1Periph_${timName}`;
  const moeLine = timName === 'TIM1' ? '\n    TIM_CtrlPWMOutputs(TIM1, ENABLE);  // Required for advanced timer TIM1' : '';

  if (style === 'spl') {
    return `/* STM32 Standard Peripheral Library (SPL) — ${timName} CH${ch} PWM Init
 * f_CLK = ${(res.clkHz / 1e6).toFixed(2)} MHz, f_PWM = ${formatFreq(res.actualFreqHz)}, Duty = ${res.actualDutyPct.toFixed(2)}%
 * PSC = ${res.psc}, ARR = ${res.arr}, CCR${ch} = ${res.ccr}
 */
#include "stm32f10x.h"

void ${timName}_PWM_Init(void) {
    TIM_TimeBaseInitTypeDef TIM_TimeBaseStructure;
    TIM_OCInitTypeDef TIM_OCInitStructure;

    ${apbCmd}(${apbPeriph}, ENABLE);
    // Note: Enable corresponding GPIO clock and configure pin as GPIO_Mode_AF_PP

    TIM_TimeBaseStructure.TIM_Prescaler = ${res.psc};
    TIM_TimeBaseStructure.TIM_CounterMode = TIM_CounterMode_Up;
    TIM_TimeBaseStructure.TIM_Period = ${res.arr};
    TIM_TimeBaseStructure.TIM_ClockDivision = TIM_CKD_DIV1;
    TIM_TimeBaseInit(${timName}, &TIM_TimeBaseStructure);

    TIM_OCStructInit(&TIM_OCInitStructure);
    TIM_OCInitStructure.TIM_OCMode = TIM_OCMode_PWM1;
    TIM_OCInitStructure.TIM_OutputState = TIM_OutputState_Enable;
    TIM_OCInitStructure.TIM_Pulse = ${res.ccr};
    TIM_OCInitStructure.TIM_OCPolarity = ${splPol};
    TIM_OC${ch}Init(${timName}, &TIM_OCInitStructure);

    TIM_OC${ch}PreloadConfig(${timName}, TIM_OCPreload_Enable);
    TIM_ARRPreloadConfig(${timName}, ENABLE);${moeLine}
    TIM_Cmd(${timName}, ENABLE);
}

// Runtime duty update helper: TIM_SetCompare${ch}(${timName}, new_ccr);`;
  }

  return `/* STM32 HAL Library — ${timName} CH${ch} PWM Init
 * f_CLK = ${(res.clkHz / 1e6).toFixed(2)} MHz, f_PWM = ${formatFreq(res.actualFreqHz)}, Duty = ${res.actualDutyPct.toFixed(2)}%
 * PSC = ${res.psc}, ARR = ${res.arr}, CCR${ch} = ${res.ccr}
 */
TIM_HandleTypeDef ${handle};

void MX_${timName}_PWM_Init(void) {
    TIM_OC_InitTypeDef sConfigOC = {0};

    __HAL_RCC_${timName}_CLK_ENABLE();
    // Note: Configure the corresponding GPIO pin as GPIO_MODE_AF_PP in HAL_TIM_MspPostInit()

    ${handle}.Instance = ${timName};
    ${handle}.Init.Prescaler = ${res.psc};
    ${handle}.Init.CounterMode = TIM_COUNTERMODE_UP;
    ${handle}.Init.Period = ${res.arr};
    ${handle}.Init.ClockDivision = TIM_CLOCKDIVISION_DIV1;
    ${handle}.Init.AutoReloadPreload = TIM_AUTORELOAD_PRELOAD_ENABLE;
    if (HAL_TIM_PWM_Init(&${handle}) != HAL_OK) {
        Error_Handler();
    }

    sConfigOC.OCMode = TIM_OCMODE_PWM1;
    sConfigOC.Pulse = ${res.ccr};
    sConfigOC.OCPolarity = ${halPol};
    sConfigOC.OCFastMode = TIM_OCFAST_DISABLE;
    if (HAL_TIM_PWM_ConfigChannel(&${handle}, &sConfigOC, ${halCh}) != HAL_OK) {
        Error_Handler();
    }

    HAL_TIM_PWM_Start(&${handle}, ${halCh});
}

// Runtime duty update helper: __HAL_TIM_SET_COMPARE(&${handle}, ${halCh}, new_ccr);`;
}

export function initPwmModule(urlParams) {
  const panel = document.getElementById('panel-pwm');
  if (!panel) return;

  let codeStyle = urlParams.pstyle === 'spl' ? 'spl' : 'hal';

  panel.innerHTML = `
    <div class="module-grid">
      <div class="card">
        <h2 class="card-title" data-i18n="pwm.inputs">${t('pwm.inputs')}</h2>
        <div class="form-stack">
          <div class="field">
            <label for="pwm-clk" data-i18n="pwm.clk">${t('pwm.clk')}</label>
            <input type="number" id="pwm-clk" min="0.1" step="any" value="${urlParams.pclk || 72}" />
            <div class="preset-row">
              <button type="button" class="chip" data-pwm-clk="72">72 MHz</button>
              <button type="button" class="chip" data-pwm-clk="84">84 MHz</button>
              <button type="button" class="chip" data-pwm-clk="168">168 MHz</button>
            </div>
          </div>

          <div class="field">
            <label for="pwm-freq" data-i18n="pwm.freq">${t('pwm.freq')}</label>
            <div class="input-row">
              <input type="number" id="pwm-freq" min="0.1" step="any" value="${urlParams.pfreq || 1}" />
              <select id="pwm-funit" style="width: 96px; flex-shrink: 0;">
                <option value="Hz">Hz</option>
                <option value="kHz" selected>kHz</option>
              </select>
            </div>
            <div class="preset-row">
              <button type="button" class="chip" data-pwm-f="50" data-pwm-u="Hz" data-pwm-d="7.5">50 Hz Servo (7.5%)</button>
              <button type="button" class="chip" data-pwm-f="1" data-pwm-u="kHz" data-pwm-d="50">1 kHz (50%)</button>
              <button type="button" class="chip" data-pwm-f="10" data-pwm-u="kHz" data-pwm-d="25">10 kHz Motor</button>
              <button type="button" class="chip" data-pwm-f="20" data-pwm-u="kHz" data-pwm-d="60">20 kHz</button>
            </div>
          </div>

          <div class="field">
            <label for="pwm-duty">
              <span data-i18n="pwm.duty">${t('pwm.duty')}</span>:
              <strong id="pwm-duty-readout" class="mono">${urlParams.pduty || 50}%</strong>
            </label>
            <input type="range" id="pwm-duty-range" min="0" max="100" step="0.5" value="${urlParams.pduty || 50}" style="width:100%; accent-color: var(--accent); margin-bottom:6px;" />
            <input type="number" id="pwm-duty" min="0" max="100" step="any" value="${urlParams.pduty || 50}" />
          </div>

          <div class="form-row">
            <div class="field">
              <label for="pwm-inst" data-i18n="pwm.timer">${t('pwm.timer')}</label>
              <div class="input-row">
                <select id="pwm-inst">
                  <option value="TIM2">TIM2</option>
                  <option value="TIM3">TIM3</option>
                  <option value="TIM4">TIM4</option>
                  <option value="TIM1">TIM1</option>
                </select>
                <select id="pwm-ch" style="width:82px; flex-shrink:0;">
                  <option value="1">CH1</option>
                  <option value="2">CH2</option>
                  <option value="3">CH3</option>
                  <option value="4">CH4</option>
                </select>
              </div>
            </div>
            <div class="field">
              <label for="pwm-pol" data-i18n="pwm.polarity">${t('pwm.polarity')}</label>
              <select id="pwm-pol">
                <option value="high" data-i18n="pwm.polHigh">${t('pwm.polHigh')}</option>
                <option value="low" data-i18n="pwm.polLow">${t('pwm.polLow')}</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div>
        <div class="card">
          <h2 class="card-title" data-i18n="pwm.waveTitle">${t('pwm.waveTitle')}</h2>
          <div class="canvas-wrap">
            <canvas id="pwm-canvas" aria-label="PWM Waveform"></canvas>
          </div>
          <div id="pwm-alert"></div>
          <div class="stat-grid" id="pwm-stats"></div>
          <div class="formula-box" id="pwm-formula"></div>
        </div>

        <div class="card">
          <h2 class="card-title" data-i18n="pwm.codeTitle">${t('pwm.codeTitle')}</h2>
          <div class="code-wrap">
            <div class="code-header">
              <div class="code-tabs">
                <button type="button" class="btn btn-sm ${codeStyle === 'hal' ? 'btn-primary' : 'btn-outline'}" id="pwm-style-hal" data-i18n="timer.tabHal">${t('timer.tabHal')}</button>
                <button type="button" class="btn btn-sm ${codeStyle === 'spl' ? 'btn-primary' : 'btn-outline'}" id="pwm-style-spl" data-i18n="timer.tabSpl">${t('timer.tabSpl')}</button>
              </div>
              <button type="button" class="btn btn-sm btn-outline" id="pwm-copy" data-i18n="action.copy">${t('action.copy')}</button>
            </div>
            <pre class="code-block"><code id="pwm-code"></code></pre>
          </div>
        </div>
      </div>
    </div>
  `;

  const elClk = document.getElementById('pwm-clk');
  const elFreq = document.getElementById('pwm-freq');
  const elFunit = document.getElementById('pwm-funit');
  const elDuty = document.getElementById('pwm-duty');
  const elDutyRange = document.getElementById('pwm-duty-range');
  const elDutyReadout = document.getElementById('pwm-duty-readout');
  const elInst = document.getElementById('pwm-inst');
  const elCh = document.getElementById('pwm-ch');
  const elPol = document.getElementById('pwm-pol');
  const elCanvas = document.getElementById('pwm-canvas');
  const elAlert = document.getElementById('pwm-alert');
  const elStats = document.getElementById('pwm-stats');
  const elFormula = document.getElementById('pwm-formula');
  const elCode = document.getElementById('pwm-code');
  const btnHal = document.getElementById('pwm-style-hal');
  const btnSpl = document.getElementById('pwm-style-spl');

  if (urlParams.pfunit && FREQ_MULT[urlParams.pfunit]) elFunit.value = urlParams.pfunit;
  if (urlParams.pinst) elInst.value = urlParams.pinst;
  if (urlParams.pch) elCh.value = urlParams.pch;
  if (urlParams.ppol === 'low') elPol.value = 'low';

  let lastCode = '';
  let lastRes = null;

  function renderWave() {
    if (!lastRes || !lastRes.ok) return;
    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    drawPwmWaveform(elCanvas, {
      freqHz: lastRes.actualFreqHz,
      dutyPct: lastRes.actualDutyPct,
      polarity: elPol.value,
      cycles: 3,
      isDark
    });
  }

  function render(shouldSync = false) {
    const clk = parseFloat(elClk.value);
    const freq = parseFloat(elFreq.value);
    const funit = elFunit.value;
    const duty = parseFloat(elDuty.value);
    const inst = elInst.value;
    const ch = elCh.value;
    const pol = elPol.value;

    elDutyReadout.textContent = Number.isFinite(duty) ? `${duty}%` : '—';
    const res = solvePwm(clk, freq, funit, duty);
    lastRes = res;

    if (!res.ok) {
      elAlert.innerHTML = `<div class="alert alert-danger">${res.reason === 'range' ? t('pwm.errRange') : t('pwm.errInvalid')}</div>`;
      elStats.innerHTML = '';
      elFormula.innerHTML = '';
      elCode.textContent = '// Invalid or out-of-range parameters';
      lastCode = '';
      return;
    }

    elAlert.innerHTML = '';
    elStats.innerHTML = `
      <div class="stat-box accent">
        <div class="stat-label">${t('pwm.psc')}</div>
        <div class="stat-value">${res.psc}</div>
      </div>
      <div class="stat-box accent">
        <div class="stat-label">${t('pwm.arr')}</div>
        <div class="stat-value">${res.arr}</div>
      </div>
      <div class="stat-box success">
        <div class="stat-label">${t('pwm.ccr')}</div>
        <div class="stat-value">${res.ccr}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('pwm.actualFreq')}</div>
        <div class="stat-value">${formatFreq(res.actualFreqHz)}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('pwm.actualDuty')}</div>
        <div class="stat-value">${res.actualDutyPct.toFixed(2)}%</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('pwm.resolution')}</div>
        <div class="stat-value">${res.resBits.toFixed(1)} bit</div>
      </div>
    `;

    const isZh = getLang() === 'zh';
    elFormula.innerHTML = `
      <strong>${t('pwm.formulaTitle')}</strong><br />
      <code>f_PWM = f_CLK / ((PSC + 1) × (ARR + 1))</code> &nbsp;|&nbsp; <code>Duty = CCR / (ARR + 1)</code><br />
      <span class="muted">${isZh ? '代入校验' : 'Verification'}: ${res.clkHz.toLocaleString()} / (${res.pscDiv} × ${res.arrDiv}) = <strong>${formatFreq(res.actualFreqHz)}</strong>; ${res.ccr} / ${res.arrDiv} = <strong>${res.actualDutyPct.toFixed(2)}%</strong></span>
    `;

    lastCode = generatePwmCode(res, inst, ch, pol, codeStyle);
    elCode.textContent = lastCode;

    renderWave();
    if (shouldSync) syncUrl();
  }

  elDutyRange.addEventListener('input', () => {
    elDuty.value = elDutyRange.value;
    render(true);
  });

  elDuty.addEventListener('input', () => {
    const v = parseFloat(elDuty.value);
    if (v >= 0 && v <= 100) elDutyRange.value = v;
    render(true);
  });

  [elClk, elFreq, elFunit, elInst, elCh, elPol].forEach((el) => {
    el.addEventListener('input', () => render(true));
    el.addEventListener('change', () => render(true));
  });

  panel.querySelectorAll('[data-pwm-clk]').forEach((btn) => {
    btn.addEventListener('click', () => {
      elClk.value = btn.dataset.pwmClk;
      render(true);
    });
  });

  panel.querySelectorAll('[data-pwm-f]').forEach((btn) => {
    btn.addEventListener('click', () => {
      elFreq.value = btn.dataset.pwmF;
      elFunit.value = btn.dataset.pwmU;
      elDuty.value = btn.dataset.pwmD;
      elDutyRange.value = btn.dataset.pwmD;
      render(true);
    });
  });

  function setStyle(s) {
    codeStyle = s;
    btnHal.className = `btn btn-sm ${s === 'hal' ? 'btn-primary' : 'btn-outline'}`;
    btnSpl.className = `btn btn-sm ${s === 'spl' ? 'btn-primary' : 'btn-outline'}`;
    render(true);
  }

  btnHal.addEventListener('click', () => setStyle('hal'));
  btnSpl.addEventListener('click', () => setStyle('spl'));

  document.getElementById('pwm-copy').addEventListener('click', () => {
    if (lastCode) copyText(lastCode);
  });

  window.addEventListener('resize', () => {
    if (panel.classList.contains('active')) renderWave();
  });

  registerModule('pwm', {
    getState: () => ({
      pclk: elClk.value,
      pfreq: elFreq.value,
      pfunit: elFunit.value,
      pduty: elDuty.value,
      pinst: elInst.value,
      pch: elCh.value,
      ppol: elPol.value,
      pstyle: codeStyle
    }),
    onLangChange: () => render(false),
    onThemeChange: () => renderWave(),
    onShow: () => {
      render(false);
      requestAnimationFrame(renderWave);
    }
  });

  render(false);
}
