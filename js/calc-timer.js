// STM32 Timer PSC / ARR Calculator & HAL/SPL C Code Generator

import { extendI18n, t, getLang } from './i18n.js';
import { registerModule, copyText, syncUrl } from './app.js';

extendI18n(
  {
    'timer.inputs': 'Timer Parameters',
    'timer.clk': 'Timer Clock f_CLK (MHz)',
    'timer.period': 'Target Period',
    'timer.instance': 'Timer Instance',
    'timer.width': 'Counter Width',
    'timer.width16': '16-bit (0 – 65535, F103 / General)',
    'timer.width32': '32-bit (F4 TIM2 / TIM5)',
    'timer.results': 'Calculated Registers & Timing',
    'timer.psc': 'PSC (Prescaler)',
    'timer.arr': 'ARR (Auto-Reload)',
    'timer.actualPeriod': 'Actual Period',
    'timer.actualFreq': 'Update Frequency',
    'timer.cntClk': 'Counter Clock f_CNT',
    'timer.error': 'Timing Error',
    'timer.formulaTitle': 'Formula & Derivation (ST RM0008 §15.3 / RM0090 §18.3)',
    'timer.codeTitle': 'Generated Initialization C Code',
    'timer.tabHal': 'HAL Library',
    'timer.tabSpl': 'Standard Library (SPL)',
    'timer.errRange': 'Target period exceeds counter range for this clock. Consider chaining timers or using a 32-bit timer.',
    'timer.errInvalid': 'Please enter positive values for clock frequency and target period.'
  },
  {
    'timer.inputs': '定时器输入参数',
    'timer.clk': '定时器输入时钟 f_CLK (MHz)',
    'timer.period': '目标定时时长',
    'timer.instance': '定时器外设',
    'timer.width': '计数器位宽',
    'timer.width16': '16 位 (0 – 65535，F103 / 通用)',
    'timer.width32': '32 位 (F4 TIM2 / TIM5)',
    'timer.results': '寄存器计算结果与精度',
    'timer.psc': 'PSC（预分频寄存器）',
    'timer.arr': 'ARR（自动重装载寄存器）',
    'timer.actualPeriod': '实际定时周期',
    'timer.actualFreq': '中断 / 更新频率',
    'timer.cntClk': '计数时钟 f_CNT',
    'timer.error': '相对误差',
    'timer.formulaTitle': '计算公式与出处（ST RM0008 §15.3 / RM0090 §18.3）',
    'timer.codeTitle': '生成的 C 语言初始化代码',
    'timer.tabHal': 'HAL 库代码',
    'timer.tabSpl': '标准库代码 (SPL)',
    'timer.errRange': '目标时长超出当前主频下的计数上限，建议使用软件累加计数、定时器级联或 32 位定时器。',
    'timer.errInvalid': '请输入大于 0 的主频与目标定时时长。'
  }
);

const UNIT_TO_SEC = {
  us: 1e-6,
  ms: 1e-3,
  s: 1
};

// Pure solver function (exported for unit tests)
export function solveTimer(clkMHz, periodVal, periodUnit = 'ms', bitWidth = 16) {
  if (!(clkMHz > 0) || !(periodVal > 0)) {
    return { ok: false, reason: 'invalid' };
  }

  const clkHz = clkMHz * 1e6;
  const targetSec = periodVal * (UNIT_TO_SEC[periodUnit] || 1e-3);
  const targetTicks = clkHz * targetSec;

  const maxPscDiv = 65536;
  const maxArrDiv = bitWidth === 32 ? 4294967296 : 65536;
  const maxTicks = maxPscDiv * maxArrDiv;

  if (targetTicks < 2 || targetTicks > maxTicks) {
    return {
      ok: false,
      reason: 'range',
      maxSec: maxTicks / clkHz,
      minSec: 2 / clkHz
    };
  }

  // Score how "human-friendly" a (pscDiv, arrDiv) pair is when error ties
  function friendlinessScore(pscDiv, arrDiv) {
    let score = 0;
    const fCnt = clkHz / pscDiv;
    // Strongly prefer clean counter clock frequencies (1MHz, 100kHz, 10kHz, 1kHz, etc.)
    if (Number.isInteger(fCnt)) {
      if (fCnt === 1e6 || fCnt === 1e5 || fCnt === 1e4 || fCnt === 1e3) score += 100;
      else if (fCnt % 10000 === 0) score += 60;
      else if (fCnt % 1000 === 0) score += 40;
      else if (fCnt % 100 === 0) score += 20;
    }
    if (arrDiv % 1000 === 0) score += 30;
    else if (arrDiv % 100 === 0) score += 20;
    else if (arrDiv % 10 === 0) score += 10;
    if (pscDiv % 100 === 0) score += 15;
    else if (pscDiv % 10 === 0) score += 5;
    // Slightly prefer ARR >= 10 for readability
    if (arrDiv >= 10 && arrDiv <= 50000) score += 5;
    return score;
  }

  const minPscDiv = Math.max(1, Math.ceil(targetTicks / maxArrDiv));
  let best = null;

  for (let pscDiv = minPscDiv; pscDiv <= maxPscDiv; pscDiv++) {
    let arrDiv = Math.round(targetTicks / pscDiv);
    if (arrDiv < 2) arrDiv = 2;
    if (arrDiv > maxArrDiv) arrDiv = maxArrDiv;

    const actualTicks = pscDiv * arrDiv;
    const relErr = Math.abs(actualTicks - targetTicks) / targetTicks;

    if (!best || relErr < best.relErr - 1e-12) {
      best = { pscDiv, arrDiv, relErr, score: friendlinessScore(pscDiv, arrDiv) };
    } else if (Math.abs(relErr - best.relErr) <= 1e-12) {
      const s = friendlinessScore(pscDiv, arrDiv);
      if (s > best.score) {
        best = { pscDiv, arrDiv, relErr, score: s };
      }
    }
  }

  const psc = best.pscDiv - 1;
  const arr = best.arrDiv - 1;
  const actualSec = (best.pscDiv * best.arrDiv) / clkHz;
  const actualFreqHz = 1 / actualSec;
  const cntClkHz = clkHz / best.pscDiv;
  const signedErrPct = ((actualSec - targetSec) / targetSec) * 100;

  return {
    ok: true,
    clkHz,
    targetSec,
    psc,
    arr,
    pscDiv: best.pscDiv,
    arrDiv: best.arrDiv,
    actualSec,
    actualFreqHz,
    cntClkHz,
    errorPct: signedErrPct
  };
}

function formatDuration(sec) {
  if (sec >= 1) return `${Number(sec.toFixed(6))} s`;
  if (sec >= 1e-3) return `${Number((sec * 1e3).toFixed(4))} ms`;
  return `${Number((sec * 1e6).toFixed(3))} µs`;
}

function formatFreq(hz) {
  if (hz >= 1e6) return `${Number((hz / 1e6).toFixed(4))} MHz`;
  if (hz >= 1e3) return `${Number((hz / 1e3).toFixed(4))} kHz`;
  return `${Number(hz.toFixed(4))} Hz`;
}

export function generateTimerCode(res, timName = 'TIM2', style = 'hal') {
  const handle = `h${timName.toLowerCase()}`;
  const irq = timName === 'TIM1' ? 'TIM1_UP_IRQn' : `${timName}_IRQn`;
  const irqHandler = timName === 'TIM1' ? 'TIM1_UP_IRQHandler' : `${timName}_IRQHandler`;
  const apbCmd = timName === 'TIM1' ? 'RCC_APB2PeriphClockCmd' : 'RCC_APB1PeriphClockCmd';
  const apbPeriph = timName === 'TIM1' ? 'RCC_APB2Periph_TIM1' : `RCC_APB1Periph_${timName}`;
  const periodStr = formatDuration(res.actualSec);

  if (style === 'spl') {
    return `/* STM32 Standard Peripheral Library (SPL) — ${timName} Init
 * f_CLK = ${(res.clkHz / 1e6).toFixed(2)} MHz, Target = ${formatDuration(res.targetSec)}, Actual = ${periodStr}
 * PSC = ${res.psc} (div ${res.pscDiv}), ARR = ${res.arr} (counts ${res.arrDiv})
 */
#include "stm32f10x.h"

void ${timName}_Init(void) {
    TIM_TimeBaseInitTypeDef TIM_TimeBaseStructure;
    NVIC_InitTypeDef NVIC_InitStructure;

    ${apbCmd}(${apbPeriph}, ENABLE);

    TIM_TimeBaseStructure.TIM_Prescaler = ${res.psc};          // ${res.pscDiv} - 1
    TIM_TimeBaseStructure.TIM_CounterMode = TIM_CounterMode_Up;
    TIM_TimeBaseStructure.TIM_Period = ${res.arr};             // ${res.arrDiv} - 1
    TIM_TimeBaseStructure.TIM_ClockDivision = TIM_CKD_DIV1;
    TIM_TimeBaseStructure.TIM_RepetitionCounter = 0;
    TIM_TimeBaseInit(${timName}, &TIM_TimeBaseStructure);

    TIM_ClearFlag(${timName}, TIM_FLAG_Update);
    TIM_ITConfig(${timName}, TIM_IT_Update, ENABLE);

    NVIC_InitStructure.NVIC_IRQChannel = ${irq};
    NVIC_InitStructure.NVIC_IRQChannelPreemptionPriority = 1;
    NVIC_InitStructure.NVIC_IRQChannelSubPriority = 1;
    NVIC_InitStructure.NVIC_IRQChannelCmd = ENABLE;
    NVIC_Init(&NVIC_InitStructure);

    TIM_Cmd(${timName}, ENABLE);
}

void ${irqHandler}(void) {
    if (TIM_GetITStatus(${timName}, TIM_IT_Update) != RESET) {
        TIM_ClearITPendingBit(${timName}, TIM_IT_Update);
        // TODO: Add your periodic task here (${periodStr})
    }
}`;
  }

  return `/* STM32 HAL Library — ${timName} Base Timer Init
 * f_CLK = ${(res.clkHz / 1e6).toFixed(2)} MHz, Target = ${formatDuration(res.targetSec)}, Actual = ${periodStr}
 * PSC = ${res.psc} (div ${res.pscDiv}), ARR = ${res.arr} (counts ${res.arrDiv})
 */
TIM_HandleTypeDef ${handle};

void MX_${timName}_Init(void) {
    __HAL_RCC_${timName}_CLK_ENABLE();

    ${handle}.Instance = ${timName};
    ${handle}.Init.Prescaler = ${res.psc};                  // ${res.pscDiv} - 1
    ${handle}.Init.CounterMode = TIM_COUNTERMODE_UP;
    ${handle}.Init.Period = ${res.arr};                     // ${res.arrDiv} - 1
    ${handle}.Init.ClockDivision = TIM_CLOCKDIVISION_DIV1;
    ${handle}.Init.AutoReloadPreload = TIM_AUTORELOAD_PRELOAD_ENABLE;

    if (HAL_TIM_Base_Init(&${handle}) != HAL_OK) {
        Error_Handler();
    }

    HAL_NVIC_SetPriority(${irq}, 1, 0);
    HAL_NVIC_EnableIRQ(${irq});
    HAL_TIM_Base_Start_IT(&${handle});
}

void HAL_TIM_PeriodElapsedCallback(TIM_HandleTypeDef *htim) {
    if (htim->Instance == ${timName}) {
        // TODO: Add your periodic task here (${periodStr})
    }
}`;
}

export function initTimerModule(urlParams) {
  const panel = document.getElementById('panel-timer');
  if (!panel) return;

  let codeStyle = urlParams.tstyle === 'spl' ? 'spl' : 'hal';

  panel.innerHTML = `
    <div class="module-grid">
      <div class="card">
        <h2 class="card-title" data-i18n="timer.inputs">${t('timer.inputs')}</h2>
        <div class="form-stack">
          <div class="field">
            <label for="tim-clk" data-i18n="timer.clk">${t('timer.clk')}</label>
            <input type="number" id="tim-clk" min="0.1" step="any" value="${urlParams.tclk || 72}" />
            <div class="preset-row">
              <button type="button" class="chip" data-tim-clk="72">72 MHz (F103)</button>
              <button type="button" class="chip" data-tim-clk="84">84 MHz (F4 APB1)</button>
              <button type="button" class="chip" data-tim-clk="168">168 MHz (F4 APB2)</button>
            </div>
          </div>

          <div class="field">
            <label for="tim-period" data-i18n="timer.period">${t('timer.period')}</label>
            <div class="input-row">
              <input type="number" id="tim-period" min="0.001" step="any" value="${urlParams.tper || 1}" />
              <select id="tim-unit" style="width: 96px; flex-shrink: 0;">
                <option value="us">µs</option>
                <option value="ms">ms</option>
                <option value="s" selected>s</option>
              </select>
            </div>
            <div class="preset-row">
              <button type="button" class="chip" data-tim-p="10" data-tim-u="us">10 µs</button>
              <button type="button" class="chip" data-tim-p="1" data-tim-u="ms">1 ms</button>
              <button type="button" class="chip" data-tim-p="500" data-tim-u="ms">500 ms</button>
              <button type="button" class="chip" data-tim-p="1" data-tim-u="s">1 s</button>
            </div>
          </div>

          <div class="form-row">
            <div class="field">
              <label for="tim-inst" data-i18n="timer.instance">${t('timer.instance')}</label>
              <select id="tim-inst">
                <option value="TIM2">TIM2</option>
                <option value="TIM3">TIM3</option>
                <option value="TIM4">TIM4</option>
                <option value="TIM1">TIM1</option>
              </select>
            </div>
            <div class="field">
              <label for="tim-bits" data-i18n="timer.width">${t('timer.width')}</label>
              <select id="tim-bits">
                <option value="16" data-i18n="timer.width16">${t('timer.width16')}</option>
                <option value="32" data-i18n="timer.width32">${t('timer.width32')}</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div>
        <div class="card">
          <h2 class="card-title" data-i18n="timer.results">${t('timer.results')}</h2>
          <div id="tim-alert"></div>
          <div class="stat-grid" id="tim-stats"></div>
          <div class="formula-box" id="tim-formula"></div>
        </div>

        <div class="card">
          <h2 class="card-title" data-i18n="timer.codeTitle">${t('timer.codeTitle')}</h2>
          <div class="code-wrap">
            <div class="code-header">
              <div class="code-tabs">
                <button type="button" class="btn btn-sm ${codeStyle === 'hal' ? 'btn-primary' : 'btn-outline'}" id="tim-style-hal" data-i18n="timer.tabHal">${t('timer.tabHal')}</button>
                <button type="button" class="btn btn-sm ${codeStyle === 'spl' ? 'btn-primary' : 'btn-outline'}" id="tim-style-spl" data-i18n="timer.tabSpl">${t('timer.tabSpl')}</button>
              </div>
              <button type="button" class="btn btn-sm btn-outline" id="tim-copy" data-i18n="action.copy">${t('action.copy')}</button>
            </div>
            <pre class="code-block"><code id="tim-code"></code></pre>
          </div>
        </div>
      </div>
    </div>
  `;

  const elClk = document.getElementById('tim-clk');
  const elPer = document.getElementById('tim-period');
  const elUnit = document.getElementById('tim-unit');
  const elInst = document.getElementById('tim-inst');
  const elBits = document.getElementById('tim-bits');
  const elAlert = document.getElementById('tim-alert');
  const elStats = document.getElementById('tim-stats');
  const elFormula = document.getElementById('tim-formula');
  const elCode = document.getElementById('tim-code');
  const btnHal = document.getElementById('tim-style-hal');
  const btnSpl = document.getElementById('tim-style-spl');

  if (urlParams.tunit && UNIT_TO_SEC[urlParams.tunit]) elUnit.value = urlParams.tunit;
  if (urlParams.tinst) elInst.value = urlParams.tinst;
  if (urlParams.tbits === '32') elBits.value = '32';

  let lastCode = '';

  function render(shouldSync = false) {
    const clk = parseFloat(elClk.value);
    const per = parseFloat(elPer.value);
    const unit = elUnit.value;
    const inst = elInst.value;
    const bits = parseInt(elBits.value, 10);

    const res = solveTimer(clk, per, unit, bits);

    if (!res.ok) {
      elAlert.innerHTML = `<div class="alert alert-danger">${res.reason === 'range' ? t('timer.errRange') : t('timer.errInvalid')}</div>`;
      elStats.innerHTML = '';
      elFormula.innerHTML = '';
      elCode.textContent = '// Invalid or out-of-range parameters';
      lastCode = '';
      return;
    }

    elAlert.innerHTML = '';
    const errAbs = Math.abs(res.errorPct);
    const errClass = errAbs === 0 ? 'success' : (errAbs > 1 ? 'warn' : 'accent');

    elStats.innerHTML = `
      <div class="stat-box accent">
        <div class="stat-label">${t('timer.psc')}</div>
        <div class="stat-value">${res.psc} <span class="muted" style="font-size:0.78rem;">(0x${res.psc.toString(16).toUpperCase()})</span></div>
      </div>
      <div class="stat-box accent">
        <div class="stat-label">${t('timer.arr')}</div>
        <div class="stat-value">${res.arr} <span class="muted" style="font-size:0.78rem;">(0x${res.arr.toString(16).toUpperCase()})</span></div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('timer.actualPeriod')}</div>
        <div class="stat-value">${formatDuration(res.actualSec)}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('timer.actualFreq')}</div>
        <div class="stat-value">${formatFreq(res.actualFreqHz)}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('timer.cntClk')}</div>
        <div class="stat-value">${formatFreq(res.cntClkHz)}</div>
      </div>
      <div class="stat-box ${errClass}">
        <div class="stat-label">${t('timer.error')}</div>
        <div class="stat-value">${res.errorPct >= 0 ? '+' : ''}${res.errorPct.toFixed(4)}%</div>
      </div>
    `;

    const isZh = getLang() === 'zh';
    elFormula.innerHTML = `
      <strong>${t('timer.formulaTitle')}</strong><br />
      <code>T_out = (PSC + 1) × (ARR + 1) / f_CLK</code><br />
      <span class="muted">${isZh ? '代入校验' : 'Verification'}: (${res.psc} + 1) × (${res.arr} + 1) / ${res.clkHz.toLocaleString()} Hz = <strong>${formatDuration(res.actualSec)}</strong></span>
    `;

    lastCode = generateTimerCode(res, inst, codeStyle);
    elCode.textContent = lastCode;

    if (shouldSync) syncUrl();
  }

  [elClk, elPer, elUnit, elInst, elBits].forEach((el) => {
    el.addEventListener('input', () => render(true));
    el.addEventListener('change', () => render(true));
  });

  panel.querySelectorAll('[data-tim-clk]').forEach((btn) => {
    btn.addEventListener('click', () => {
      elClk.value = btn.dataset.timClk;
      render(true);
    });
  });

  panel.querySelectorAll('[data-tim-p]').forEach((btn) => {
    btn.addEventListener('click', () => {
      elPer.value = btn.dataset.timP;
      elUnit.value = btn.dataset.timU;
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

  document.getElementById('tim-copy').addEventListener('click', () => {
    if (lastCode) copyText(lastCode);
  });

  registerModule('timer', {
    getState: () => ({
      tclk: elClk.value,
      tper: elPer.value,
      tunit: elUnit.value,
      tinst: elInst.value,
      tbits: elBits.value,
      tstyle: codeStyle
    }),
    onLangChange: () => render(false),
    onShow: () => render(false)
  });

  render(false);
}
