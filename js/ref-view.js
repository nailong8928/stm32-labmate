// STM32F103 Pinout & Register Quick Reference View

import { extendI18n, t, getLang } from './i18n.js';
import { registerModule, syncUrl } from './app.js';
import { F103_PINS, F103_REGISTERS } from './data-ref.js';

extendI18n(
  {
    'ref.pinTab': 'F103C8T6 Pinout & Alternate Functions',
    'ref.regTab': 'Common Register Bit-Fields',
    'ref.searchPlaceholder': 'Search pin (PA9), peripheral (USART1, TIM2, ADC, I2C)...',
    'ref.count': 'Showing',
    'ref.pinsUnit': 'pins',
    'ref.colPin': 'LQFP48 #',
    'ref.colName': 'Pin',
    'ref.colFt': '5V',
    'ref.colDef': 'Default Alternate Functions',
    'ref.colRemap': 'Remap Functions',
    'ref.colNote': 'Lab Notes'
  },
  {
    'ref.pinTab': 'F103C8T6 引脚复用速查表',
    'ref.regTab': '常用寄存器关键位说明',
    'ref.searchPlaceholder': '搜索引脚（如 PA9）或外设（如 USART1、TIM2、ADC、I2C）...',
    'ref.count': '当前匹配',
    'ref.pinsUnit': '个引脚',
    'ref.colPin': 'LQFP48 脚号',
    'ref.colName': '引脚',
    'ref.colFt': '5V容忍',
    'ref.colDef': '默认复用功能',
    'ref.colRemap': '重映射功能',
    'ref.colNote': '实验避坑提示'
  }
);

const FILTER_TAGS = ['ALL', 'TIM', 'USART', 'ADC', 'SPI', 'I2C', 'CAN', 'FT'];

export function initRefModule(urlParams) {
  const panel = document.getElementById('panel-ref');
  if (!panel) return;

  let subTab = urlParams.rsub === 'reg' ? 'reg' : 'pin';
  let activeTag = urlParams.rtag || 'ALL';
  let query = urlParams.rq || '';

  panel.innerHTML = `
    <div class="card">
      <div class="code-header" style="border-radius:8px; margin-bottom:14px; border:1px solid var(--border);">
        <div class="code-tabs">
          <button type="button" class="btn btn-sm ${subTab === 'pin' ? 'btn-primary' : 'btn-outline'}" id="ref-sub-pin" data-i18n="ref.pinTab">${t('ref.pinTab')}</button>
          <button type="button" class="btn btn-sm ${subTab === 'reg' ? 'btn-primary' : 'btn-outline'}" id="ref-sub-reg" data-i18n="ref.regTab">${t('ref.regTab')}</button>
        </div>
        <span class="muted" style="font-size:0.8rem;">ST DS5319 · RM0008</span>
      </div>

      <div id="ref-pin-section">
        <div class="form-stack" style="margin-bottom:12px;">
          <input type="text" id="ref-search" value="${query}" placeholder="${t('ref.searchPlaceholder')}" />
          <div class="preset-row" id="ref-tag-row">
            ${FILTER_TAGS.map((tag) => `<button type="button" class="chip ${activeTag === tag ? 'active' : ''}" data-ref-tag="${tag}">${tag === 'FT' ? 'FT (5V)' : tag}</button>`).join('')}
          </div>
        </div>
        <div class="muted" id="ref-count" style="font-size:0.82rem; margin-bottom:8px;"></div>
        <div class="table-scroll">
          <table class="ref-table" id="ref-pin-table"></table>
        </div>
      </div>

      <div id="ref-reg-section" style="display:none;">
        <div id="ref-reg-list"></div>
      </div>
    </div>
  `;

  const btnPin = document.getElementById('ref-sub-pin');
  const btnReg = document.getElementById('ref-sub-reg');
  const secPin = document.getElementById('ref-pin-section');
  const secReg = document.getElementById('ref-reg-section');
  const elSearch = document.getElementById('ref-search');
  const elCount = document.getElementById('ref-count');
  const elPinTable = document.getElementById('ref-pin-table');
  const elRegList = document.getElementById('ref-reg-list');

  function renderPins() {
    const isZh = getLang() === 'zh';
    elSearch.placeholder = t('ref.searchPlaceholder');
    const q = query.trim().toLowerCase();

    const filtered = F103_PINS.filter((p) => {
      if (activeTag !== 'ALL' && !p.tags.includes(activeTag)) return false;
      if (!q) return true;
      const hay = `${p.pin} ${p.name} ${p.def} ${p.remap} ${p.noteEn} ${p.noteZh} ${p.ft ? 'ft 5v' : ''}`.toLowerCase();
      return hay.includes(q);
    });

    elCount.textContent = `${t('ref.count')} ${filtered.length} / ${F103_PINS.length} ${t('ref.pinsUnit')}`;

    elPinTable.innerHTML = `
      <thead>
        <tr>
          <th>${t('ref.colPin')}</th>
          <th>${t('ref.colName')}</th>
          <th>${t('ref.colFt')}</th>
          <th>${t('ref.colDef')}</th>
          <th>${t('ref.colRemap')}</th>
          <th>${t('ref.colNote')}</th>
        </tr>
      </thead>
      <tbody>
        ${filtered.map((p) => `
          <tr>
            <td class="mono">${p.pin}</td>
            <td class="mono"><strong>${p.name}</strong></td>
            <td>${p.ft ? '<span class="pill-ft">FT</span>' : '<span class="muted">3.3V</span>'}</td>
            <td class="mono" style="font-size:0.8rem;">${p.def}</td>
            <td class="mono" style="font-size:0.8rem;">${p.remap}</td>
            <td style="font-size:0.83rem;">${isZh ? p.noteZh : p.noteEn}</td>
          </tr>
        `).join('')}
      </tbody>
    `;
  }

  function renderRegs() {
    const isZh = getLang() === 'zh';
    elRegList.innerHTML = F103_REGISTERS.map((reg) => `
      <div class="reg-card">
        <div class="reg-header">
          <strong class="mono" style="color:var(--accent); font-size:0.98rem;">${reg.name}</strong>
          <span class="muted mono" style="font-size:0.78rem;">${reg.ref}</span>
        </div>
        <p class="muted" style="margin:4px 0 10px; font-size:0.85rem;">${isZh ? reg.descZh : reg.descEn}</p>
        <div class="table-scroll">
          <table class="ref-table">
            <thead>
              <tr>
                <th style="width:120px;">Bit / Code</th>
                <th style="width:130px;">Field</th>
                <th>${isZh ? '说明' : 'Description'}</th>
              </tr>
            </thead>
            <tbody>
              ${reg.bits.map((b) => `
                <tr>
                  <td class="mono">${b.bit}</td>
                  <td class="mono"><strong>${b.field}</strong></td>
                  <td>${isZh ? b.zh : b.en}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `).join('');
  }

  function render(shouldSync = false) {
    btnPin.className = `btn btn-sm ${subTab === 'pin' ? 'btn-primary' : 'btn-outline'}`;
    btnReg.className = `btn btn-sm ${subTab === 'reg' ? 'btn-primary' : 'btn-outline'}`;
    secPin.style.display = subTab === 'pin' ? 'block' : 'none';
    secReg.style.display = subTab === 'reg' ? 'block' : 'none';

    renderPins();
    renderRegs();
    if (shouldSync) syncUrl();
  }

  btnPin.addEventListener('click', () => {
    subTab = 'pin';
    render(true);
  });
  btnReg.addEventListener('click', () => {
    subTab = 'reg';
    render(true);
  });

  elSearch.addEventListener('input', () => {
    query = elSearch.value;
    render(true);
  });

  panel.querySelectorAll('[data-ref-tag]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTag = btn.dataset.refTag;
      panel.querySelectorAll('[data-ref-tag]').forEach((b) => {
        b.classList.toggle('active', b.dataset.refTag === activeTag);
      });
      render(true);
    });
  });

  registerModule('ref', {
    getState: () => ({
      rsub: subTab,
      rtag: activeTag,
      rq: query
    }),
    onLangChange: () => render(false),
    onShow: () => render(false)
  });

  render(false);
}
