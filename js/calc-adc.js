// STM32 ADC Voltage Conversion & Sampling Rate Reverse Calculator + HAL/SPL Code

import { extendI18n, t, getLang } from './i18n.js';
import { registerModule, copyText, syncUrl } from './app.js';

extendI18n(
  {
    'adc.voltInputs': '1. Raw Value ↔ Voltage Conversion',
    'adc.vref': 'Reference Voltage V_ref (V)',
    'adc.res': 'ADC Resolution',
    'adc.raw': 'Raw ADC Sample Value',
    'adc.targetVolt': 'Or Enter Voltage → Raw (V)',
    'adc.rateInputs': '2. Sampling Rate → SMPR Cycle Lookup',
    'adc.pclk2': 'APB2 Clock f_PCLK2 (MHz)',
    'adc.prescaler': 'ADC Prescaler (ADCPRE)',
    'adc.targetRate': 'Target Sampling Rate (kSPS)',
    'adc.channel': 'ADC Channel',
    'adc.voltResults': 'Voltage Conversion Result',
    'adc.actualVolt': 'Measured Voltage',
    'adc.lsb': '1 LSB Step',
    'adc.fullScale': 'Full-Scale %',
    'adc.rateResults': 'Sampling Time Recommendation',
    'adc.adcClk': 'ADC Clock f_ADC',
    'adc.bestSmpr': 'Recommended SMPR',
    'adc.totalCycles': 'Total Cycles (T_samp + 12.5)',
    'adc.actualRate': 'Actual Sampling Rate',
    'adc.convTime': 'Conversion Time T_conv',
    'adc.rateErr': 'Rate Error',
    'adc.warnOver14': 'STM32F103 WARNING: f_ADC exceeds 14 MHz! Per ST RM0008 §11.3.1, F103 ADC clock must not exceed 14 MHz (use ÷6 at 72 MHz = 12 MHz).',
    'adc.tableTitle': 'All STM32F103 SMPR Sampling Time Options',
    'adc.formulaTitle': 'Formula & Derivation (ST RM0008 §11.6)',
    'adc.codeTitle': 'Generated ADC Channel Config C Code',
    'adc.errInvalid': 'Please enter valid positive numbers (and raw code within 0 to 2^N - 1).'
  },
  {
    'adc.voltInputs': '1. 采样值 ↔ 实际电压换算',
    'adc.vref': '参考电压 V_ref (V)',
    'adc.res': 'ADC 分辨率',
    'adc.raw': 'ADC 采样原始值 (Raw)',
    'adc.targetVolt': '或输入电压反算采样值 (V)',
    'adc.rateInputs': '2. 目标采样率 → 反推采样周期档位',
    'adc.pclk2': 'APB2 时钟 f_PCLK2 (MHz)',
    'adc.prescaler': 'ADC 预分频 (ADCPRE)',
    'adc.targetRate': '目标采样率 (kSPS)',
    'adc.channel': 'ADC 通道',
    'adc.voltResults': '电压换算结果',
    'adc.actualVolt': '换算实际电压',
    'adc.lsb': '单步分辨率 (1 LSB)',
    'adc.fullScale': '满量程占比',
    'adc.rateResults': '推荐采样周期档位',
    'adc.adcClk': 'ADC 工作时钟 f_ADC',
    'adc.bestSmpr': '推荐采样周期档位',
    'adc.totalCycles': '总转换周期 (采样 + 12.5)',
    'adc.actualRate': '实际采样率',
    'adc.convTime': '单次转换时间 T_conv',
    'adc.rateErr': '采样率偏差',
    'adc.warnOver14': 'STM32F103 超频告警：f_ADC 超过 14 MHz！根据 ST RM0008 §11.3.1，F103 的 ADC 时钟不得超过 14 MHz（72 MHz 主频请选 6 分频 = 12 MHz）。',
    'adc.tableTitle': 'STM32F103 全部 8 档采样时间对照表',
    'adc.formulaTitle': '计算公式与出处（ST RM0008 §11.6）',
    'adc.codeTitle': '生成的 ADC 通道配置 C 代码',
    'adc.errInvalid': '请输入有效的正数（且原始采样值需在 0 至 2^N - 1 范围内）。'
  }
);

export const F103_SMPR_OPTIONS = [
  { cycles: 1.5, hal: 'ADC_SAMPLETIME_1CYCLE_5', spl: 'ADC_SampleTime_1Cycles5', bits: '000' },
  { cycles: 7.5, hal: 'ADC_SAMPLETIME_7CYCLES_5', spl: 'ADC_SampleTime_7Cycles5', bits: '001' },
  { cycles: 13.5, hal: 'ADC_SAMPLETIME_13CYCLES_5', spl: 'ADC_SampleTime_13Cycles5', bits: '010' },
  { cycles: 28.5, hal: 'ADC_SAMPLETIME_28CYCLES_5', spl: 'ADC_SampleTime_28Cycles5', bits: '011' },
  { cycles: 41.5, hal: 'ADC_SAMPLETIME_41CYCLES_5', spl: 'ADC_SampleTime_41Cycles5', bits: '100' },
  { cycles: 55.5, hal: 'ADC_SAMPLETIME_55CYCLES_5', spl: 'ADC_SampleTime_55Cycles5', bits: '101' },
  { cycles: 71.5, hal: 'ADC_SAMPLETIME_71CYCLES_5', spl: 'ADC_SampleTime_71Cycles5', bits: '110' },
  { cycles: 239.5, hal: 'ADC_SAMPLETIME_239CYCLES_5', spl: 'ADC_SampleTime_239Cycles5', bits: '111' }
];

// Pure ADC voltage conversion (exported for unit tests)
export function solveAdcVoltage(vref, raw, bits = 12) {
  const maxCode = (1 << bits) - 1;
  if (!(vref > 0) || !Number.isFinite(raw) || raw < 0 || raw > maxCode) {
    return { ok: false, maxCode };
  }
  const voltage = (raw / maxCode) * vref;
  const lsbMv = (vref / maxCode) * 1000;
  const pct = (raw / maxCode) * 100;
  return { ok: true, vref, raw, bits, maxCode, voltage, lsbMv, pct };
}

// Pure ADC sampling-time reverse lookup (exported for unit tests)
export function solveAdcSampling(pclk2MHz, prescaler = 6, targetKsps = 200) {
  if (!(pclk2MHz > 0) || !(prescaler > 0) || !(targetKsps > 0)) {
    return { ok: false };
  }
  const adcClkMHz = pclk2MHz / prescaler;
  const adcClkHz = adcClkMHz * 1e6;
  const targetSps = targetKsps * 1e3;
  const overF103Limit = adcClkMHz > 14.0001;

  const table = F103_SMPR_OPTIONS.map((opt) => {
    const totalCycles = opt.cycles + 12.5;
    const convTimeUs = (totalCycles / adcClkHz) * 1e6;
    const rateSps = adcClkHz / totalCycles;
    const rateKsps = rateSps / 1e3;
    const errPct = ((rateSps - targetSps) / targetSps) * 100;
    return { ...opt, totalCycles, convTimeUs, rateSps, rateKsps, errPct };
  });

  // Closest match by relative error
  let best = table[0];
  for (const row of table) {
    if (Math.abs(row.errPct) < Math.abs(best.errPct)) {
      best = row;
    }
  }

  return {
    ok: true,
    pclk2MHz,
    prescaler,
    adcClkMHz,
    adcClkHz,
    overF103Limit,
    targetKsps,
    best,
    table
  };
}

export function generateAdcCode(voltRes, rateRes, channel = '0', style = 'hal') {
  const chNum = parseInt(channel, 10) || 0;
  const best = rateRes.best;
  const divMacroSpl = `RCC_PCLK2_Div${rateRes.prescaler}`;

  if (style === 'spl') {
    return `/* STM32 Standard Peripheral Library (SPL) — ADC1 Channel ${chNum}
 * f_ADC = ${rateRes.adcClkMHz.toFixed(2)} MHz (PCLK2 / ${rateRes.prescaler}), SMPR = ${best.cycles} cycles
 * T_conv = ${best.totalCycles} cycles (${best.convTimeUs.toFixed(2)} us) -> ${best.rateKsps.toFixed(2)} kSPS
 */
#include "stm32f10x.h"

void ADC1_Init_LabMate(void) {
    ADC_InitTypeDef ADC_InitStructure;

    RCC_APB2PeriphClockCmd(RCC_APB2Periph_ADC1, ENABLE);
    RCC_ADCCLKConfig(${divMacroSpl}); // Keep <= 14 MHz on STM32F103

    ADC_InitStructure.ADC_Mode = ADC_Mode_Independent;
    ADC_InitStructure.ADC_ScanConvMode = DISABLE;
    ADC_InitStructure.ADC_ContinuousConvMode = DISABLE;
    ADC_InitStructure.ADC_ExternalTrigConv = ADC_ExternalTrigConv_None;
    ADC_InitStructure.ADC_DataAlign = ADC_DataAlign_Right;
    ADC_InitStructure.ADC_NbrOfChannel = 1;
    ADC_Init(ADC1, &ADC_InitStructure);

    ADC_RegularChannelConfig(ADC1, ADC_Channel_${chNum}, 1, ${best.spl});
    ADC_Cmd(ADC1, ENABLE);

    // Hardware calibration (recommended on F103)
    ADC_ResetCalibration(ADC1);
    while (ADC_GetResetCalibrationStatus(ADC1));
    ADC_StartCalibration(ADC1);
    while (ADC_GetCalibrationStatus(ADC1));
}

float ADC1_ReadVoltage(void) {
    ADC_SoftwareStartConvCmd(ADC1, ENABLE);
    while (ADC_GetFlagStatus(ADC1, ADC_FLAG_EOC) == RESET);
    uint16_t raw = ADC_GetConversionValue(ADC1);
    return (float)raw * ${voltRes.vref.toFixed(3)}f / ${voltRes.maxCode}.0f;
}`;
  }

  return `/* STM32 HAL Library — ADC1 Channel ${chNum}
 * f_ADC = ${rateRes.adcClkMHz.toFixed(2)} MHz (PCLK2 / ${rateRes.prescaler}), SMPR = ${best.cycles} cycles
 * T_conv = ${best.totalCycles} cycles (${best.convTimeUs.toFixed(2)} us) -> ${best.rateKsps.toFixed(2)} kSPS
 */
ADC_HandleTypeDef hadc1;

void MX_ADC1_Channel_Config(void) {
    ADC_ChannelConfTypeDef sConfig = {0};

    // Ensure RCC ADC prescaler is set to /${rateRes.prescaler} (f_ADC = ${rateRes.adcClkMHz.toFixed(2)} MHz <= 14 MHz on F103)
    sConfig.Channel = ADC_CHANNEL_${chNum};
    sConfig.Rank = ADC_REGULAR_RANK_1;
    sConfig.SamplingTime = ${best.hal};

    if (HAL_ADC_ConfigChannel(&hadc1, &sConfig) != HAL_OK) {
        Error_Handler();
    }
    HAL_ADCEx_Calibration_Start(&hadc1); // F103 self-calibration
}

float ADC1_ReadVoltage(void) {
    HAL_ADC_Start(&hadc1);
    HAL_ADC_PollForConversion(&hadc1, 10);
    uint32_t raw = HAL_ADC_GetValue(&hadc1);
    return (float)raw * ${voltRes.vref.toFixed(3)}f / ${voltRes.maxCode}.0f;
}`;
}

export function initAdcModule(urlParams) {
  const panel = document.getElementById('panel-adc');
  if (!panel) return;

  let codeStyle = urlParams.astyle === 'spl' ? 'spl' : 'hal';

  panel.innerHTML = `
    <div class="module-grid">
      <div>
        <div class="card">
          <h2 class="card-title" data-i18n="adc.voltInputs">${t('adc.voltInputs')}</h2>
          <div class="form-stack">
            <div class="form-row">
              <div class="field">
                <label for="adc-vref" data-i18n="adc.vref">${t('adc.vref')}</label>
                <input type="number" id="adc-vref" min="0.1" step="0.01" value="${urlParams.avref || 3.3}" />
              </div>
              <div class="field">
                <label for="adc-bits" data-i18n="adc.res">${t('adc.res')}</label>
                <select id="adc-bits">
                  <option value="12">12-bit (0–4095)</option>
                  <option value="10">10-bit (0–1023)</option>
                  <option value="8">8-bit (0–255)</option>
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="field">
                <label for="adc-raw" data-i18n="adc.raw">${t('adc.raw')}</label>
                <input type="number" id="adc-raw" min="0" max="4095" step="1" value="${urlParams.araw || 2048}" />
              </div>
              <div class="field">
                <label for="adc-vin" data-i18n="adc.targetVolt">${t('adc.targetVolt')}</label>
                <input type="number" id="adc-vin" min="0" step="0.001" value="1.650" />
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <h2 class="card-title" data-i18n="adc.rateInputs">${t('adc.rateInputs')}</h2>
          <div class="form-stack">
            <div class="form-row">
              <div class="field">
                <label for="adc-pclk" data-i18n="adc.pclk2">${t('adc.pclk2')}</label>
                <input type="number" id="adc-pclk" min="1" step="any" value="${urlParams.apclk || 72}" />
              </div>
              <div class="field">
                <label for="adc-pre" data-i18n="adc.prescaler">${t('adc.prescaler')}</label>
                <select id="adc-pre">
                  <option value="2">÷ 2</option>
                  <option value="4">÷ 4</option>
                  <option value="6" selected>÷ 6 (12 MHz @ 72M)</option>
                  <option value="8">÷ 8 (9 MHz @ 72M)</option>
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="field">
                <label for="adc-rate" data-i18n="adc.targetRate">${t('adc.targetRate')}</label>
                <input type="number" id="adc-rate" min="1" step="any" value="${urlParams.arate || 200}" />
              </div>
              <div class="field">
                <label for="adc-ch" data-i18n="adc.channel">${t('adc.channel')}</label>
                <select id="adc-ch">
                  <option value="0">CH0 (PA0)</option>
                  <option value="1">CH1 (PA1)</option>
                  <option value="4">CH4 (PA4)</option>
                  <option value="8">CH8 (PB0)</option>
                  <option value="9">CH9 (PB1)</option>
                </select>
              </div>
            </div>
            <div class="preset-row">
              <button type="button" class="chip" data-a-rate="50">50 kSPS</button>
              <button type="button" class="chip" data-a-rate="200">200 kSPS</button>
              <button type="button" class="chip" data-a-rate="500">500 kSPS</button>
              <button type="button" class="chip" data-a-rate="857">857 kSPS (Max)</button>
            </div>
          </div>
        </div>
      </div>

      <div>
        <div class="card">
          <h2 class="card-title" data-i18n="adc.voltResults">${t('adc.voltResults')}</h2>
          <div class="stat-grid" id="adc-volt-stats"></div>

          <h2 class="card-title" style="margin-top:16px;" data-i18n="adc.rateResults">${t('adc.rateResults')}</h2>
          <div id="adc-alert"></div>
          <div class="stat-grid" id="adc-rate-stats"></div>
          <div class="formula-box" id="adc-formula"></div>

          <details style="margin-top:12px;">
            <summary style="cursor:pointer; font-weight:600; color:var(--accent);" data-i18n="adc.tableTitle">${t('adc.tableTitle')}</summary>
            <div class="table-scroll" style="margin-top:8px;">
              <table class="ref-table" id="adc-smpr-table"></table>
            </div>
          </details>
        </div>

        <div class="card">
          <h2 class="card-title" data-i18n="adc.codeTitle">${t('adc.codeTitle')}</h2>
          <div class="code-wrap">
            <div class="code-header">
              <div class="code-tabs">
                <button type="button" class="btn btn-sm ${codeStyle === 'hal' ? 'btn-primary' : 'btn-outline'}" id="adc-style-hal" data-i18n="timer.tabHal">${t('timer.tabHal')}</button>
                <button type="button" class="btn btn-sm ${codeStyle === 'spl' ? 'btn-primary' : 'btn-outline'}" id="adc-style-spl" data-i18n="timer.tabSpl">${t('timer.tabSpl')}</button>
              </div>
              <button type="button" class="btn btn-sm btn-outline" id="adc-copy" data-i18n="action.copy">${t('action.copy')}</button>
            </div>
            <pre class="code-block"><code id="adc-code"></code></pre>
          </div>
        </div>
      </div>
    </div>
  `;

  const elVref = document.getElementById('adc-vref');
  const elBits = document.getElementById('adc-bits');
  const elRaw = document.getElementById('adc-raw');
  const elVin = document.getElementById('adc-vin');
  const elPclk = document.getElementById('adc-pclk');
  const elPre = document.getElementById('adc-pre');
  const elRate = document.getElementById('adc-rate');
  const elCh = document.getElementById('adc-ch');
  const elVoltStats = document.getElementById('adc-volt-stats');
  const elAlert = document.getElementById('adc-alert');
  const elRateStats = document.getElementById('adc-rate-stats');
  const elFormula = document.getElementById('adc-formula');
  const elTable = document.getElementById('adc-smpr-table');
  const elCode = document.getElementById('adc-code');
  const btnHal = document.getElementById('adc-style-hal');
  const btnSpl = document.getElementById('adc-style-spl');

  if (urlParams.abits) elBits.value = urlParams.abits;
  if (urlParams.apre) elPre.value = urlParams.apre;
  if (urlParams.ach) elCh.value = urlParams.ach;

  let lastCode = '';

  function render(shouldSync = false, fromVin = false) {
    const vref = parseFloat(elVref.value);
    const bits = parseInt(elBits.value, 10);
    const maxCode = (1 << bits) - 1;
    elRaw.max = String(maxCode);

    if (fromVin) {
      const vin = parseFloat(elVin.value);
      if (Number.isFinite(vin) && vref > 0) {
        const clamped = Math.max(0, Math.min(vref, vin));
        elRaw.value = String(Math.round((clamped / vref) * maxCode));
      }
    }

    const raw = parseFloat(elRaw.value);
    const vRes = solveAdcVoltage(vref, raw, bits);

    if (vRes.ok) {
      if (!fromVin) elVin.value = vRes.voltage.toFixed(4);
      elVoltStats.innerHTML = `
        <div class="stat-box success">
          <div class="stat-label">${t('adc.actualVolt')}</div>
          <div class="stat-value">${vRes.voltage.toFixed(4)} V</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">${t('adc.lsb')}</div>
          <div class="stat-value">${vRes.lsbMv.toFixed(3)} mV</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">${t('adc.fullScale')}</div>
          <div class="stat-value">${vRes.pct.toFixed(2)}%</div>
        </div>
      `;
    } else {
      elVoltStats.innerHTML = `<div class="alert alert-danger" style="grid-column:1/-1;">${t('adc.errInvalid')}</div>`;
    }

    const pclk = parseFloat(elPclk.value);
    const pre = parseInt(elPre.value, 10);
    const rate = parseFloat(elRate.value);
    const rRes = solveAdcSampling(pclk, pre, rate);

    if (!rRes.ok) {
      elAlert.innerHTML = `<div class="alert alert-danger">${t('adc.errInvalid')}</div>`;
      elRateStats.innerHTML = '';
      elFormula.innerHTML = '';
      elTable.innerHTML = '';
      elCode.textContent = '// Invalid ADC parameters';
      lastCode = '';
      return;
    }

    elAlert.innerHTML = rRes.overF103Limit
      ? `<div class="alert alert-danger">⚠ ${t('adc.warnOver14')}</div>`
      : '';

    const b = rRes.best;
    elRateStats.innerHTML = `
      <div class="stat-box ${rRes.overF103Limit ? 'danger' : 'accent'}">
        <div class="stat-label">${t('adc.adcClk')}</div>
        <div class="stat-value">${rRes.adcClkMHz.toFixed(2)} MHz</div>
      </div>
      <div class="stat-box accent">
        <div class="stat-label">${t('adc.bestSmpr')}</div>
        <div class="stat-value">${b.cycles} cycles</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('adc.totalCycles')}</div>
        <div class="stat-value">${b.totalCycles} cyc</div>
      </div>
      <div class="stat-box success">
        <div class="stat-label">${t('adc.actualRate')}</div>
        <div class="stat-value">${b.rateKsps.toFixed(2)} kSPS</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('adc.convTime')}</div>
        <div class="stat-value">${b.convTimeUs.toFixed(2)} µs</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('adc.rateErr')}</div>
        <div class="stat-value">${b.errPct >= 0 ? '+' : ''}${b.errPct.toFixed(2)}%</div>
      </div>
    `;

    const isZh = getLang() === 'zh';
    elFormula.innerHTML = `
      <strong>${t('adc.formulaTitle')}</strong><br />
      <code>V_in = Raw / (2^N - 1) × V_ref</code> &nbsp;|&nbsp; <code>T_conv = (T_samp + 12.5) / f_ADC</code><br />
      <span class="muted">${isZh ? '代入校验' : 'Verification'}: (${b.cycles} + 12.5) / ${rRes.adcClkMHz.toFixed(2)} MHz = <strong>${b.convTimeUs.toFixed(2)} µs</strong> → <strong>${b.rateKsps.toFixed(2)} kSPS</strong></span>
    `;

    elTable.innerHTML = `
      <thead>
        <tr>
          <th>SMPR Bits</th>
          <th>${isZh ? '采样周期' : 'Sample Cycles'}</th>
          <th>${isZh ? '总周期' : 'Total'}</th>
          <th>T_conv (µs)</th>
          <th>${isZh ? '采样率 (kSPS)' : 'Rate (kSPS)'}</th>
          <th>HAL Macro</th>
        </tr>
      </thead>
      <tbody>
        ${rRes.table.map((row) => `
          <tr class="${row.cycles === b.cycles ? 'highlight-row' : ''}">
            <td class="mono">${row.bits}</td>
            <td class="mono">${row.cycles}</td>
            <td class="mono">${row.totalCycles}</td>
            <td class="mono">${row.convTimeUs.toFixed(2)}</td>
            <td class="mono">${row.rateKsps.toFixed(2)}</td>
            <td class="mono" style="font-size:0.78rem;">${row.hal}</td>
          </tr>
        `).join('')}
      </tbody>
    `;

    if (vRes.ok) {
      lastCode = generateAdcCode(vRes, rRes, elCh.value, codeStyle);
      elCode.textContent = lastCode;
    }

    if (shouldSync) syncUrl();
  }

  elVin.addEventListener('input', () => render(true, true));
  [elVref, elBits, elRaw, elPclk, elPre, elRate, elCh].forEach((el) => {
    el.addEventListener('input', () => render(true, false));
    el.addEventListener('change', () => render(true, false));
  });

  panel.querySelectorAll('[data-a-rate]').forEach((btn) => {
    btn.addEventListener('click', () => {
      elRate.value = btn.dataset.aRate;
      render(true, false);
    });
  });

  function setStyle(s) {
    codeStyle = s;
    btnHal.className = `btn btn-sm ${s === 'hal' ? 'btn-primary' : 'btn-outline'}`;
    btnSpl.className = `btn btn-sm ${s === 'spl' ? 'btn-primary' : 'btn-outline'}`;
    render(true, false);
  }

  btnHal.addEventListener('click', () => setStyle('hal'));
  btnSpl.addEventListener('click', () => setStyle('spl'));

  document.getElementById('adc-copy').addEventListener('click', () => {
    if (lastCode) copyText(lastCode);
  });

  registerModule('adc', {
    getState: () => ({
      avref: elVref.value,
      abits: elBits.value,
      araw: elRaw.value,
      apclk: elPclk.value,
      apre: elPre.value,
      arate: elRate.value,
      ach: elCh.value,
      astyle: codeStyle
    }),
    onLangChange: () => render(false, false),
    onShow: () => render(false, false)
  });

  render(false, false);
}
