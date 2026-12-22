// Bilingual EN/ZH dictionary and helpers for STM32 LabMate

const DICT = {
  en: {
    'app.subtitle': 'STM32 Lab Calculator, Waveform Viewer & C Code Generator',
    'action.share': 'Share URL',
    'action.light': 'Light',
    'action.dark': 'Dark',
    'action.copy': 'Copy Code',
    'action.copied': 'Copied to clipboard!',
    'action.shareCopied': 'Shareable URL copied!',
    'tab.timer': 'Timer',
    'tab.pwm': 'PWM & Wave',
    'tab.usart': 'USART Baud',
    'tab.adc': 'ADC Sampling',
    'tab.ref': 'F103 Quick Ref',
    'timer.title': 'Timer PSC / ARR Calculator',
    'pwm.title': 'PWM & Waveform Calculator',
    'usart.title': 'USART Baud Rate Calculator',
    'adc.title': 'ADC Voltage & Sampling Rate Calculator',
    'ref.title': 'STM32F103 Pinout & Register Quick Reference',
    'placeholder.step2': 'Ready for Step 2: Timer PSC/ARR solver & HAL/SPL code generator.',
    'placeholder.step3': 'Ready for Step 3: PWM calculator & HTML5 Canvas waveform renderer.',
    'placeholder.step4': 'Ready for Step 4: USARTDIV / BRR calculator & >2% error warning.',
    'placeholder.step5': 'Ready for Step 5: ADC voltage conversion & sampling cycle reverse lookup.',
    'placeholder.step6': 'Ready for Step 6: Searchable STM32F103C8T6 pinout & register cheat sheet.',
    'footer.note': '100% client-side in your browser · Formulas based on ST RM0008 (STM32F103) & RM0090 (STM32F4)'
  },
  zh: {
    'app.subtitle': 'STM32 单片机实验计算器、波形预览与 C 代码生成器',
    'action.share': '分享参数链接',
    'action.light': '浅色',
    'action.dark': '深色',
    'action.copy': '复制代码',
    'action.copied': '代码已复制到剪贴板！',
    'action.shareCopied': '参数分享链接已复制！',
    'tab.timer': '定时器计算',
    'tab.pwm': 'PWM 与波形',
    'tab.usart': '串口波特率',
    'tab.adc': 'ADC 采样',
    'tab.ref': 'F103 速查表',
    'timer.title': '定时器 PSC / ARR 计算器',
    'pwm.title': 'PWM 参数与波形计算器',
    'usart.title': '串口波特率计算器',
    'adc.title': 'ADC 电压换算与采样率计算器',
    'ref.title': 'STM32F103 引脚复用与常用寄存器速查',
    'placeholder.step2': '等待第 2 步接入：定时器 PSC/ARR 计算与 HAL / 标准库代码生成。',
    'placeholder.step3': '等待第 3 步接入：PWM 计算器与 Canvas 波形实时绘制。',
    'placeholder.step4': '等待第 4 步接入：串口分频/BRR 计算与超 2% 误差标红提醒。',
    'placeholder.step5': '等待第 5 步接入：ADC 电压换算与目标采样率档位反推。',
    'placeholder.step6': '等待第 6 步接入：STM32F103C8T6 引脚复用搜索与寄存器位说明。',
    'footer.note': '纯浏览器本地计算，无后端依赖 · 公式依据 ST 官方手册 RM0008 (F103) 与 RM0090 (F4)'
  }
};

let currentLang = 'en';

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  currentLang = lang === 'zh' ? 'zh' : 'en';
  document.documentElement.lang = currentLang === 'zh' ? 'zh-CN' : 'en';
  try {
    localStorage.setItem('stm32_labmate_lang', currentLang);
  } catch (_) {}
  applyI18n();
}

export function t(key) {
  return (DICT[currentLang] && DICT[currentLang][key]) || DICT.en[key] || key;
}

export function extendI18n(enEntries, zhEntries) {
  Object.assign(DICT.en, enEntries);
  Object.assign(DICT.zh, zhEntries);
}

export function applyI18n() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });
  const langBtn = document.getElementById('btn-lang');
  if (langBtn) {
    langBtn.textContent = currentLang === 'en' ? '中文' : 'EN';
  }
}

export function initLang(urlLang) {
  let saved = null;
  try {
    saved = localStorage.getItem('stm32_labmate_lang');
  } catch (_) {}
  const initial = urlLang === 'zh' || urlLang === 'en' ? urlLang : (saved || 'en');
  setLang(initial);
}
