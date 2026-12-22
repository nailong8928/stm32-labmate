// STM32 USART Baud Rate Calculator (USARTDIV / BRR / Error %) & HAL/SPL Code Generator

import { extendI18n, t, getLang } from './i18n.js';
import { registerModule, copyText, syncUrl } from './app.js';

extendI18n(
  {
    'usart.inputs': 'USART Parameters',
    'usart.clk': 'Peripheral Clock f_PCLK (MHz)',
    'usart.baud': 'Target Baud Rate (bps)',
    'usart.instance': 'USART Peripheral',
    'usart.over': 'Oversampling Mode',
    'usart.over16': '16× (Standard — F103 & F4 default)',
    'usart.over8': '8× (OVER8=1 — F4 high-speed)',
    'usart.busHint': 'Note: On STM32F103, USART1 is on APB2 (72 MHz) while USART2/3 are on APB1 (36 MHz).',
    'usart.results': 'Calculated BRR Register & Error',
    'usart.divExact': 'Ideal USARTDIV',
    'usart.mantissa': 'DIV_Mantissa',
    'usart.fraction': 'DIV_Fraction',
    'usart.brr': 'USART_BRR (Hex)',
    'usart.actualBaud': 'Actual Baud Rate',
    'usart.error': 'Baud Rate Error',
    'usart.formulaTitle': 'Formula & Derivation (ST RM0008 §27.3.4 / RM0090 §30.3.4)',
    'usart.codeTitle': 'Generated USART C Code',
    'usart.warnHighErr': 'ERROR EXCEEDS 2% — High risk of UART framing errors or garbled bytes! Lower the baud rate, raise PCLK, or switch to a crystal frequency that divides evenly.',
    'usart.warnMedErr': 'Moderate baud rate error (0.5% – 2%). Usually works over short wires, but watch out if the peer device also has clock drift.',
    'usart.errInvalid': 'Please enter positive values for PCLK and target baud rate.',
    'usart.errRange': 'USARTDIV is out of 12-bit mantissa range (1 – 4095) for this clock and baud rate.'
  },
  {
    'usart.inputs': '串口输入参数',
    'usart.clk': '外设总线时钟 f_PCLK (MHz)',
    'usart.baud': '目标波特率 (bps)',
    'usart.instance': '串口外设',
    'usart.over': '过采样模式',
    'usart.over16': '16 倍过采样（标准 — F103 与 F4 默认）',
    'usart.over8': '8 倍过采样（OVER8=1 — F4 高速模式）',
    'usart.busHint': '提示：STM32F103 中 USART1 挂在 APB2（默认 72 MHz），USART2/3 挂在 APB1（默认 36 MHz）。',
    'usart.results': 'BRR 寄存器与误差计算结果',
    'usart.divExact': '理论分频 USARTDIV',
    'usart.mantissa': '整数部分 Mantissa',
    'usart.fraction': '小数部分 Fraction',
    'usart.brr': 'USART_BRR 寄存器值',
    'usart.actualBaud': '实际波特率',
    'usart.error': '波特率误差',
    'usart.formulaTitle': '计算公式与出处（ST RM0008 §27.3.4 / RM0090 §30.3.4）',
    'usart.codeTitle': '生成的串口初始化 C 代码',
    'usart.warnHighErr': '误差超过 2%！串口通信极易出现乱码或帧错误（Framing Error）。建议降低波特率、提高 PCLK 或改用更易整除的晶振/主频。',
    'usart.warnMedErr': '波特率误差在 0.5% – 2% 之间：短距离通常可用，但若对端设备晶振也有偏差可能导致误码。',
    'usart.errInvalid': '请输入大于 0 的外设时钟与目标波特率。',
    'usart.errRange': '当前时钟与波特率组合超出 12 位整数分频范围（Mantissa 需在 1 – 4095 之间）。'
  }
);

// Pure USART BRR solver (exported for unit tests)
export function solveUsart(pclkMHz, targetBaud, oversampling = 16) {
  if (!(pclkMHz > 0) || !(targetBaud > 0)) {
    return { ok: false, reason: 'invalid' };
  }

  const over = oversampling === 8 ? 8 : 16;
  const pclkHz = pclkMHz * 1e6;
  const usartDiv = pclkHz / (over * targetBaud);

  let mantissa = Math.floor(usartDiv);
  let fraction = Math.round((usartDiv - mantissa) * over);

  // Fractional carry-over into mantissa (per RM0008 §27.3.4)
  if (fraction >= over) {
    mantissa += 1;
    fraction = 0;
  }

  if (mantissa < 1 || mantissa > 4095) {
    return { ok: false, reason: 'range', usartDiv };
  }

  // For OVER8=1, bit 3 of BRR is kept cleared (fraction occupies bits [2:0])
  const brr = (mantissa << 4) | (over === 8 ? (fraction & 0x07) : (fraction & 0x0f));
  const actualDiv = mantissa + fraction / over;
  const actualBaud = pclkHz / (over * actualDiv);
  const errorPct = ((actualBaud - targetBaud) / targetBaud) * 100;
  const highError = Math.abs(errorPct) > 2.0;

  return {
    ok: true,
    pclkHz,
    targetBaud,
    over,
    usartDiv,
    mantissa,
    fraction,
    brr,
    brrHex: `0x${brr.toString(16).toUpperCase().padStart(4, '0')}`,
    actualDiv,
    actualBaud,
    errorPct,
    highError
  };
}

export function generateUsartCode(res, usartName = 'USART1', style = 'hal') {
  const handle = `huart${usartName.slice(-1)}`;
  const isApb2 = usartName === 'USART1';
  const apbCmd = isApb2 ? 'RCC_APB2PeriphClockCmd' : 'RCC_APB1PeriphClockCmd';
  const apbPeriph = isApb2 ? `RCC_APB2Periph_${usartName}` : `RCC_APB1Periph_${usartName}`;
  const overMacro = res.over === 8 ? 'UART_OVERSAMPLING_8' : 'UART_OVERSAMPLING_16';

  if (style === 'spl') {
    return `/* STM32 Standard Peripheral Library (SPL) — ${usartName} Init
 * f_PCLK = ${(res.pclkHz / 1e6).toFixed(2)} MHz, Target = ${res.targetBaud} bps, Actual = ${res.actualBaud.toFixed(2)} bps (${res.errorPct >= 0 ? '+' : ''}${res.errorPct.toFixed(3)}%)
 * Expected USART_BRR = ${res.brrHex} (Mantissa = ${res.mantissa}, Fraction = ${res.fraction})
 */
#include "stm32f10x.h"

void ${usartName}_Init(void) {
    USART_InitTypeDef USART_InitStructure;

    ${apbCmd}(${apbPeriph}, ENABLE);
    // Note: Configure TX pin as GPIO_Mode_AF_PP and RX pin as GPIO_Mode_IN_FLOATING

    USART_InitStructure.USART_BaudRate = ${Math.round(res.targetBaud)};
    USART_InitStructure.USART_WordLength = USART_WordLength_8b;
    USART_InitStructure.USART_StopBits = USART_StopBits_1;
    USART_InitStructure.USART_Parity = USART_Parity_No;
    USART_InitStructure.USART_HardwareFlowControl = USART_HardwareFlowControl_None;
    USART_InitStructure.USART_Mode = USART_Mode_Rx | USART_Mode_Tx;

    USART_Init(${usartName}, &USART_InitStructure);
    USART_Cmd(${usartName}, ENABLE);
}`;
  }

  return `/* STM32 HAL Library — ${usartName} Init
 * f_PCLK = ${(res.pclkHz / 1e6).toFixed(2)} MHz, Target = ${res.targetBaud} bps, Actual = ${res.actualBaud.toFixed(2)} bps (${res.errorPct >= 0 ? '+' : ''}${res.errorPct.toFixed(3)}%)
 * Expected USART_BRR = ${res.brrHex} (Mantissa = ${res.mantissa}, Fraction = ${res.fraction}, ${res.over}x oversampling)
 */
UART_HandleTypeDef ${handle};

void MX_${usartName}_UART_Init(void) {
    __HAL_RCC_${usartName}_CLK_ENABLE();
    // Note: Configure TX/RX GPIO alternate function pins in HAL_UART_MspInit()

    ${handle}.Instance = ${usartName};
    ${handle}.Init.BaudRate = ${Math.round(res.targetBaud)};
    ${handle}.Init.WordLength = UART_WORDLENGTH_8B;
    ${handle}.Init.StopBits = UART_STOPBITS_1;
    ${handle}.Init.Parity = UART_PARITY_NONE;
    ${handle}.Init.Mode = UART_MODE_TX_RX;
    ${handle}.Init.HwFlowCtl = UART_HWCONTROL_NONE;
    ${handle}.Init.OverSampling = ${overMacro};

    if (HAL_UART_Init(&${handle}) != HAL_OK) {
        Error_Handler();
    }
}`;
}

export function initUsartModule(urlParams) {
  const panel = document.getElementById('panel-usart');
  if (!panel) return;

  let codeStyle = urlParams.ustyle === 'spl' ? 'spl' : 'hal';

  panel.innerHTML = `
    <div class="module-grid">
      <div class="card">
        <h2 class="card-title" data-i18n="usart.inputs">${t('usart.inputs')}</h2>
        <div class="form-stack">
          <div class="field">
            <label for="usart-inst" data-i18n="usart.instance">${t('usart.instance')}</label>
            <select id="usart-inst">
              <option value="USART1">USART1 (APB2)</option>
              <option value="USART2">USART2 (APB1)</option>
              <option value="USART3">USART3 (APB1)</option>
            </select>
            <div class="muted" style="font-size:0.78rem; margin-top:5px;" data-i18n="usart.busHint">${t('usart.busHint')}</div>
          </div>

          <div class="field">
            <label for="usart-clk" data-i18n="usart.clk">${t('usart.clk')}</label>
            <input type="number" id="usart-clk" min="0.1" step="any" value="${urlParams.uclk || 72}" />
            <div class="preset-row">
              <button type="button" class="chip" data-u-clk="72">72 MHz (F103 APB2)</button>
              <button type="button" class="chip" data-u-clk="36">36 MHz (F103 APB1)</button>
              <button type="button" class="chip" data-u-clk="84">84 MHz (F4 APB2)</button>
              <button type="button" class="chip" data-u-clk="8">8 MHz (HSI)</button>
            </div>
          </div>

          <div class="field">
            <label for="usart-baud" data-i18n="usart.baud">${t('usart.baud')}</label>
            <input type="number" id="usart-baud" min="300" step="any" value="${urlParams.ubaud || 115200}" />
            <div class="preset-row">
              <button type="button" class="chip" data-u-baud="9600">9600</button>
              <button type="button" class="chip" data-u-baud="38400">38400</button>
              <button type="button" class="chip" data-u-baud="115200">115200</button>
              <button type="button" class="chip" data-u-baud="460800">460800</button>
              <button type="button" class="chip" data-u-baud="921600">921600</button>
            </div>
          </div>

          <div class="field">
            <label for="usart-over" data-i18n="usart.over">${t('usart.over')}</label>
            <select id="usart-over">
              <option value="16" data-i18n="usart.over16">${t('usart.over16')}</option>
              <option value="8" data-i18n="usart.over8">${t('usart.over8')}</option>
            </select>
          </div>
        </div>
      </div>

      <div>
        <div class="card">
          <h2 class="card-title" data-i18n="usart.results">${t('usart.results')}</h2>
          <div id="usart-alert"></div>
          <div class="stat-grid" id="usart-stats"></div>
          <div class="formula-box" id="usart-formula"></div>
        </div>

        <div class="card">
          <h2 class="card-title" data-i18n="usart.codeTitle">${t('usart.codeTitle')}</h2>
          <div class="code-wrap">
            <div class="code-header">
              <div class="code-tabs">
                <button type="button" class="btn btn-sm ${codeStyle === 'hal' ? 'btn-primary' : 'btn-outline'}" id="usart-style-hal" data-i18n="timer.tabHal">${t('timer.tabHal')}</button>
                <button type="button" class="btn btn-sm ${codeStyle === 'spl' ? 'btn-primary' : 'btn-outline'}" id="usart-style-spl" data-i18n="timer.tabSpl">${t('timer.tabSpl')}</button>
              </div>
              <button type="button" class="btn btn-sm btn-outline" id="usart-copy" data-i18n="action.copy">${t('action.copy')}</button>
            </div>
            <pre class="code-block"><code id="usart-code"></code></pre>
          </div>
        </div>
      </div>
    </div>
  `;

  const elInst = document.getElementById('usart-inst');
  const elClk = document.getElementById('usart-clk');
  const elBaud = document.getElementById('usart-baud');
  const elOver = document.getElementById('usart-over');
  const elAlert = document.getElementById('usart-alert');
  const elStats = document.getElementById('usart-stats');
  const elFormula = document.getElementById('usart-formula');
  const elCode = document.getElementById('usart-code');
  const btnHal = document.getElementById('usart-style-hal');
  const btnSpl = document.getElementById('usart-style-spl');

  if (urlParams.uinst) elInst.value = urlParams.uinst;
  if (urlParams.uover === '8') elOver.value = '8';

  let lastCode = '';

  function render(shouldSync = false) {
    const inst = elInst.value;
    const clk = parseFloat(elClk.value);
    const baud = parseFloat(elBaud.value);
    const over = parseInt(elOver.value, 10);

    const res = solveUsart(clk, baud, over);

    if (!res.ok) {
      elAlert.innerHTML = `<div class="alert alert-danger">${res.reason === 'range' ? t('usart.errRange') : t('usart.errInvalid')}</div>`;
      elStats.innerHTML = '';
      elFormula.innerHTML = '';
      elCode.textContent = '// Invalid or out-of-range parameters';
      lastCode = '';
      return;
    }

    const errAbs = Math.abs(res.errorPct);
    let alertHtml = '';
    let errClass = 'success';
    if (errAbs > 2.0) {
      errClass = 'danger';
      alertHtml = `<div class="alert alert-danger"><strong>⚠ ${Math.abs(res.errorPct).toFixed(2)}%:</strong> ${t('usart.warnHighErr')}</div>`;
    } else if (errAbs > 0.5) {
      errClass = 'warn';
      alertHtml = `<div class="alert alert-warn">${t('usart.warnMedErr')}</div>`;
    }
    elAlert.innerHTML = alertHtml;

    elStats.innerHTML = `
      <div class="stat-box accent">
        <div class="stat-label">${t('usart.brr')}</div>
        <div class="stat-value">${res.brrHex}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('usart.divExact')}</div>
        <div class="stat-value">${res.usartDiv.toFixed(4)}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('usart.mantissa')}</div>
        <div class="stat-value">${res.mantissa} <span class="muted" style="font-size:0.78rem;">(0x${res.mantissa.toString(16).toUpperCase()})</span></div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('usart.fraction')}</div>
        <div class="stat-value">${res.fraction} <span class="muted" style="font-size:0.78rem;">/ ${res.over}</span></div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('usart.actualBaud')}</div>
        <div class="stat-value">${res.actualBaud.toFixed(2)}</div>
      </div>
      <div class="stat-box ${errClass}">
        <div class="stat-label">${t('usart.error')}</div>
        <div class="stat-value">${res.errorPct >= 0 ? '+' : ''}${res.errorPct.toFixed(3)}%</div>
      </div>
    `;

    const isZh = getLang() === 'zh';
    elFormula.innerHTML = `
      <strong>${t('usart.formulaTitle')}</strong><br />
      <code>USARTDIV = f_PCLK / (${res.over} × Baud)</code> &nbsp;|&nbsp; <code>BRR = (Mantissa &lt;&lt; 4) | Fraction</code><br />
      <span class="muted">${isZh ? '代入校验' : 'Verification'}: ${res.pclkHz.toLocaleString()} / (${res.over} × ${res.actualDiv.toFixed(4)}) = <strong>${res.actualBaud.toFixed(2)} bps</strong> (${isZh ? '误差' : 'error'} ${res.errorPct >= 0 ? '+' : ''}${res.errorPct.toFixed(3)}%)</span>
    `;

    lastCode = generateUsartCode(res, inst, codeStyle);
    elCode.textContent = lastCode;

    if (shouldSync) syncUrl();
  }

  // Convenience: auto-adjust F103 APB2/APB1 default clock if user only toggled between 72 and 36
  elInst.addEventListener('change', () => {
    const cur = parseFloat(elClk.value);
    if (elInst.value === 'USART1' && cur === 36) elClk.value = 72;
    if ((elInst.value === 'USART2' || elInst.value === 'USART3') && cur === 72) elClk.value = 36;
    render(true);
  });

  [elClk, elBaud, elOver].forEach((el) => {
    el.addEventListener('input', () => render(true));
    el.addEventListener('change', () => render(true));
  });

  panel.querySelectorAll('[data-u-clk]').forEach((btn) => {
    btn.addEventListener('click', () => {
      elClk.value = btn.dataset.uClk;
      render(true);
    });
  });

  panel.querySelectorAll('[data-u-baud]').forEach((btn) => {
    btn.addEventListener('click', () => {
      elBaud.value = btn.dataset.uBaud;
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

  document.getElementById('usart-copy').addEventListener('click', () => {
    if (lastCode) copyText(lastCode);
  });

  registerModule('usart', {
    getState: () => ({
      uinst: elInst.value,
      uclk: elClk.value,
      ubaud: elBaud.value,
      uover: elOver.value,
      ustyle: codeStyle
    }),
    onLangChange: () => render(false),
    onShow: () => render(false)
  });

  render(false);
}
