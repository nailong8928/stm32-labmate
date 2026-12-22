# STM32 LabMate

**Browser-based STM32 lab calculator, real-time Canvas PWM waveform viewer, C code generator (HAL & Standard Peripheral Library), and STM32F103 quick reference.**

Built for **Syntax Hacks 2026** by an Electronic Information Engineering student to eliminate tedious manual datasheet math during STM32 microcontroller lab sessions.

- **Live Demo:** `https://nailong8928.github.io/stm32-labmate/`
- **Repository:** `https://github.com/nailong8928/stm32-labmate`

---

## Features

1. **Timer PSC / ARR Calculator**
   - Defaults to STM32F103 (`72 MHz`) and supports custom clocks (`84 MHz`, `168 MHz`, etc.) for STM32F4 and other families.
   - Supports 16-bit (`0–65535`) and 32-bit (`TIM2/TIM5` on F4) counters.
   - Prefers textbook-clean counter frequencies (e.g., `1 MHz` / `10 kHz`) among minimum-error solutions, displays actual period, frequency, and relative error, and shows the ST RM0008 §15.3 formula with live substitution.
   - Generates copy-ready **HAL Library** and **Standard Peripheral Library (SPL)** C initialization code.
2. **PWM Calculator + Native Canvas Oscilloscope**
   - Calculates `PSC`, `ARR`, `CCR`, duty resolution (bits), and pulse durations (`t_on`, `t_off`).
   - Built-in presets for `50 Hz Servo (7.5% = 1.5 ms)`, `1 kHz (50%)`, `10 kHz Motor`, and `20 kHz`.
   - Draws a high-DPI oscilloscope-style PWM waveform using **pure HTML5 Canvas** (zero charting libraries), supporting Active High / Active Low polarity and `0% / 100%` edge cases.
3. **USART Baud Rate Calculator**
   - Computes ideal `USARTDIV`, `DIV_Mantissa`, `DIV_Fraction` (with fractional carry-over per ST RM0008 §27.3.4), and `USART_BRR` hex register value.
   - Supports 16× (F103/F4) and 8× (F4 `OVER8=1`) oversampling, with APB2 (`72 MHz`) vs APB1 (`36 MHz`) reminder for `USART1` vs `USART2/3`.
   - Automatically triggers a **red warning banner** when baud rate error exceeds `±2%`.
4. **ADC Voltage & Sampling Rate Calculator**
   - Bidirectional raw code ↔ actual voltage conversion (12-bit / 10-bit / 8-bit) with 1 LSB step readout.
   - Reverse-calculates the closest STM32F103 `ADC_SMPR` sampling cycle setting (`1.5` to `239.5` cycles + `12.5` conversion cycles) from a target sampling rate (`kSPS`), warns when `f_ADC > 14 MHz` on F103, and generates HAL/SPL C code.
5. **STM32F103C8T6 Quick Reference**
   - Searchable and filterable LQFP48 pin alternate-function table (default AF, remap AF, 5V-tolerant `FT` badges, and lab pitfall notes like SWD/JTAG pins).
   - Common RM0008 register bit-field cheat sheet (`TIMx_CR1`, `TIMx_CCMR1`, `USART_SR/CR1`, `GPIOx_CRL/CRH`, `ADC_CR2`).
6. **Lab-Friendly UX**
   - One-click **Copy Code** button on every calculator.
   - **Share URL** encodes active tab and all parameters into the query string so classmates or instructors open the exact same setup.
   - **EN / 中文** bilingual toggle, **Dark / Light** theme toggle, and mobile-responsive layout.

---

## Tech Stack

- **HTML5 + CSS3** (CSS custom properties for dark/light themes, responsive grid)
- **Vanilla JavaScript (ES Modules)** — zero frameworks, zero build step, zero backend, zero external CDN dependencies
- **HTML5 Canvas 2D API** — custom oscilloscope waveform renderer
- **Node.js built-in `assert`** — automated formula verification (`tests/verify-math.mjs`)

---

## Local Setup & Running

No build tools or `npm install` required.

```bash
# 1. Clone the repository
git clone https://github.com/nailong8928/stm32-labmate
cd stm32-labmate

# 2. Start any static HTTP server (Python 3 example)
python3 -m http.server 8000

# 3. Open in your browser
# http://localhost:8000
```

### Run Formula Unit Tests

```bash
node tests/verify-math.mjs
```

---

## Formula Sources

- **ST RM0008** (*STM32F101xx/102xx/103xx/105xx/107xx Reference Manual*):
  - §9.2.1 GPIOx_CRL / CRH
  - §11.3.1 & §11.6 ADC Clock Limit & Channel-by-Channel Programmable Sample Time
  - §15.3.1 & §15.3.9 General-Purpose Timers & PWM Mode 1
  - §27.3.4 Fractional Baud Rate Generation (Table 192)
- **ST DS5319** (*STM32F103x8 / STM32F103xB Datasheet*, Table 5 Pin Definitions)
- **ST RM0090** (*STM32F405/407 Reference Manual*) for F4 clock & `OVER8` compatibility

---

## AI Tools & Third-Party Disclosure (Syntax Hacks 2026)

In accordance with Syntax Hacks 2026 rules:
- **AI Assistance:** Google Gemini was used during the hackathon (after Dec 14, 2026) as a pair-programming assistant to scaffold the modular ES6 JavaScript files, draft the bilingual EN/ZH UI copy, refine the Canvas oscilloscope rendering code, and generate the automated unit test suite.
- **Human Direction & Verification:** Project concept, STM32 lab pain-point specification, peripheral selection (HAL & Standard Peripheral Library), formula cross-checking against ST RM0008/DS5319, and final testing/deployment were directed and verified by the author.
- **Third-Party Libraries/Assets:** None — 100% vanilla HTML, CSS, JavaScript, and inline SVG.
