// Automated formula & data verification for STM32 LabMate
import assert from 'node:assert/strict';
import { solveTimer, generateTimerCode } from '../js/calc-timer.js';
import { solvePwm, generatePwmCode } from '../js/calc-pwm.js';
import { solveUsart, generateUsartCode } from '../js/calc-usart.js';
import { solveAdcVoltage, solveAdcSampling, generateAdcCode } from '../js/calc-adc.js';
import { F103_PINS, F103_REGISTERS } from '../js/data-ref.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`PASS: ${name}`);
}

// --- 1. Timer Tests ---
test('Timer: 72MHz 1s 16-bit -> PSC=7199, ARR=9999, 0% err', () => {
  const r = solveTimer(72, 1, 's', 16);
  assert.equal(r.ok, true);
  assert.equal(r.psc, 7199);
  assert.equal(r.arr, 9999);
  assert.ok(Math.abs(r.errorPct) < 1e-9);
  assert.ok(generateTimerCode(r, 'TIM2', 'hal').includes('Prescaler = 7199'));
  assert.ok(generateTimerCode(r, 'TIM2', 'spl').includes('TIM_Period = 9999'));
});

test('Timer: 72MHz 1ms 16-bit -> PSC=71, ARR=999, 0% err', () => {
  const r = solveTimer(72, 1, 'ms', 16);
  assert.equal(r.psc, 71);
  assert.equal(r.arr, 999);
});

test('Timer: 72MHz 100s 16-bit -> out of range; 32-bit -> ok', () => {
  assert.equal(solveTimer(72, 100, 's', 16).ok, false);
  const r32 = solveTimer(72, 100, 's', 32);
  assert.equal(r32.ok, true);
  assert.ok(Math.abs(r32.errorPct) < 1e-9);
});

// --- 2. PWM Tests ---
test('PWM: 72MHz 1kHz 50% -> PSC=71, ARR=999, CCR=500', () => {
  const r = solvePwm(72, 1, 'kHz', 50);
  assert.equal(r.psc, 71);
  assert.equal(r.arr, 999);
  assert.equal(r.ccr, 500);
  assert.equal(r.actualFreqHz, 1000);
  assert.equal(r.actualDutyPct, 50);
  assert.ok(generatePwmCode(r, 'TIM1', '1', 'high', 'spl').includes('TIM_CtrlPWMOutputs'));
});

test('PWM: 72MHz 50Hz 7.5% Servo -> PSC=71, ARR=19999, CCR=1500', () => {
  const r = solvePwm(72, 50, 'Hz', 7.5);
  assert.equal(r.psc, 71);
  assert.equal(r.arr, 19999);
  assert.equal(r.ccr, 1500);
});

test('PWM: 0% and 100% duty edge cases', () => {
  assert.equal(solvePwm(72, 1, 'kHz', 0).ccr, 0);
  assert.equal(solvePwm(72, 1, 'kHz', 100).ccr, 1000);
});

// --- 3. USART Tests (RM0008 Table 192) ---
test('USART: 72MHz 115200 (16x) -> BRR=0x0271, err=0%', () => {
  const r = solveUsart(72, 115200, 16);
  assert.equal(r.ok, true);
  assert.equal(r.mantissa, 39);
  assert.equal(r.fraction, 1);
  assert.equal(r.brrHex, '0x0271');
  assert.ok(Math.abs(r.errorPct) < 1e-9);
  assert.equal(r.highError, false);
  assert.ok(generateUsartCode(r, 'USART1', 'hal').includes('0x0271'));
});

test('USART: 36MHz 115200 (16x) -> BRR=0x0139, |err|<=0.16%', () => {
  const r = solveUsart(36, 115200, 16);
  assert.equal(r.mantissa, 19);
  assert.equal(r.fraction, 9);
  assert.equal(r.brrHex, '0x0139');
  assert.ok(Math.abs(r.errorPct + 0.159744) < 0.01);
  assert.equal(r.highError, false);
});

test('USART: 8MHz 460800 (16x) -> triggers >2% highError alert', () => {
  const r = solveUsart(8, 460800, 16);
  assert.equal(r.ok, true);
  assert.equal(r.highError, true);
  assert.ok(Math.abs(r.errorPct) > 2.0);
});

test('USART: 72MHz 9600 (16x) -> BRR=0x1D4C, err=0%', () => {
  const r = solveUsart(72, 9600, 16);
  assert.equal(r.brrHex, '0x1D4C');
  assert.ok(Math.abs(r.errorPct) < 1e-9);
});

// --- 4. ADC Tests (RM0008 §11.6) ---
test('ADC Voltage: 3.3V, 12-bit, raw=2048 -> ~1.6504V, LSB=0.806mV', () => {
  const v = solveAdcVoltage(3.3, 2048, 12);
  assert.equal(v.ok, true);
  assert.ok(Math.abs(v.voltage - (2048 / 4095) * 3.3) < 1e-6);
  assert.ok(Math.abs(v.lsbMv - 0.80586) < 0.001);
});

test('ADC Sampling: 72MHz / 6 = 12MHz, target 200kSPS -> 41.5 cycles (222.22kSPS) or 55.5 cycles (176.47kSPS)', () => {
  const r = solveAdcSampling(72, 6, 200);
  assert.equal(r.ok, true);
  assert.equal(r.adcClkMHz, 12);
  assert.equal(r.overF103Limit, false);
  // 41.5+12.5=54 -> 222.22 kSPS (+11.11% err) vs 55.5+12.5=68 -> 176.47 kSPS (-11.76% err)
  assert.equal(r.best.cycles, 41.5);
  assert.ok(Math.abs(r.best.rateKsps - 222.2222) < 0.01);
  const v = solveAdcVoltage(3.3, 2048, 12);
  assert.ok(generateAdcCode(v, r, '0', 'hal').includes('ADC_SAMPLETIME_41CYCLES_5'));
  assert.ok(generateAdcCode(v, r, '0', 'spl').includes('RCC_PCLK2_Div6'));
});

test('ADC Sampling: 72MHz / 4 = 18MHz -> triggers >14MHz F103 limit warning', () => {
  const r = solveAdcSampling(72, 4, 500);
  assert.equal(r.adcClkMHz, 18);
  assert.equal(r.overF103Limit, true);
});

// --- 5. Quick Ref Data Integrity ---
test('F103 Quick Ref: 35 LQFP48 GPIO pins and 5 register groups loaded', () => {
  assert.equal(F103_PINS.length, 35);
  assert.equal(F103_REGISTERS.length, 5);
  const pa9 = F103_PINS.find((p) => p.name === 'PA9');
  assert.equal(pa9.pin, 30);
  assert.equal(pa9.ft, true);
});

console.log(`\nAll ${passed} assertions passed.`);
