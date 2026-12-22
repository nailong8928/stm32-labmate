// STM32 LabMate main application controller

import { initLang, getLang, setLang, t } from './i18n.js';
import { readUrlParams, buildShareUrl, replaceUrlState } from './url-state.js';
import { initTimerModule } from './calc-timer.js';
import { initPwmModule } from './calc-pwm.js';
import { initUsartModule } from './calc-usart.js';
import { initAdcModule } from './calc-adc.js';
import { initRefModule } from './ref-view.js';

const VALID_TABS = ['timer', 'pwm', 'usart', 'adc', 'ref'];
const modules = new Map();
let activeTab = 'timer';
let toastTimer = null;

export function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2000);
}

export async function copyText(text, successMsgKey = 'action.copied') {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    showToast(t(successMsgKey));
  } catch (_) {
    showToast('Copy failed — please select and copy manually.');
  }
}

export function registerModule(tabId, modApi) {
  modules.set(tabId, modApi);
}

function getCurrentShareState() {
  const base = { tab: activeTab, lang: getLang() };
  const mod = modules.get(activeTab);
  if (mod && typeof mod.getState === 'function') {
    return { ...base, ...mod.getState() };
  }
  return base;
}

export function syncUrl() {
  replaceUrlState(getCurrentShareState());
}

function switchTab(tabId, updateUrl = true) {
  if (!VALID_TABS.includes(tabId)) tabId = 'timer';
  activeTab = tabId;

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    const isMatch = btn.dataset.tab === tabId;
    btn.classList.toggle('active', isMatch);
    btn.setAttribute('aria-selected', String(isMatch));
  });

  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `panel-${tabId}`);
  });

  const mod = modules.get(tabId);
  if (mod && typeof mod.onShow === 'function') {
    mod.onShow();
  }

  if (updateUrl) syncUrl();
}

function applyTheme(theme) {
  const next = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try {
    localStorage.setItem('stm32_labmate_theme', next);
  } catch (_) {}

  const icon = document.getElementById('theme-icon');
  const label = document.getElementById('theme-label');
  if (icon && label) {
    if (next === 'dark') {
      icon.textContent = '☀️';
      label.setAttribute('data-i18n', 'action.light');
      label.textContent = t('action.light');
    } else {
      icon.textContent = '🌙';
      label.setAttribute('data-i18n', 'action.dark');
      label.textContent = t('action.dark');
    }
  }

  modules.forEach((mod) => {
    if (typeof mod.onThemeChange === 'function') mod.onThemeChange(next);
  });
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem('stm32_labmate_theme');
  } catch (_) {}
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(saved || (prefersDark ? 'dark' : 'light'));
}

function init() {
  const urlParams = readUrlParams();
  initLang(urlParams.lang);
  initTheme();

  // Initialize all 5 modules
  initTimerModule(urlParams);
  initPwmModule(urlParams);
  initUsartModule(urlParams);
  initAdcModule(urlParams);
  initRefModule(urlParams);

  // Tab clicks
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Language toggle
  document.getElementById('btn-lang')?.addEventListener('click', () => {
    setLang(getLang() === 'en' ? 'zh' : 'en');
    applyTheme(document.documentElement.getAttribute('data-theme'));
    modules.forEach((mod) => {
      if (typeof mod.onLangChange === 'function') mod.onLangChange(getLang());
    });
    syncUrl();
  });

  // Theme toggle
  document.getElementById('btn-theme')?.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  });

  // Share URL button
  document.getElementById('btn-share')?.addEventListener('click', () => {
    const shareUrl = buildShareUrl(getCurrentShareState());
    copyText(shareUrl, 'action.shareCopied');
  });

  switchTab(urlParams.tab || 'timer', false);
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', init);
}
