# Syntax Hacks 2026 — Devpost Submission Copy

## Project Name
**STM32 LabMate**

## Tagline (One-Line Pitch)
A zero-backend browser workbench for STM32 students: calculate Timer, PWM, USART, and ADC registers, preview live Canvas waveforms, and copy ready-to-paste HAL & SPL C code.

---

## Inspiration
As a sophomore majoring in Electronic Information Engineering Technology, STM32 microcontroller labs are a huge part of my coursework. Every week, we spend way too much time flipping through the 1,100-page ST RM0008 reference manual just to calculate timer `PSC`/`ARR` values, PWM `CCR` duty cycles, USART `BRR` fractional dividers, or ADC sampling cycles.

One small off-by-one mistake (forgetting `PSC + 1`, mixing up `USART1` on APB2 72 MHz vs. `USART2` on APB1 36 MHz, or exceeding the 14 MHz ADC clock limit on F103) leads to silent bugs: wrong blink rates, jittery servos, or garbled serial output with no obvious clue why. I wanted a fast, zero-login browser tool I can keep open next to Keil MDK or STM32CubeIDE during lab exams and hardware competitions—something that shows the math, plots the waveform, and generates clean C code immediately.

## What it does
**STM32 LabMate** runs 100% client-side in any desktop or mobile browser and bundles five practical embedded-lab modules:
1. **Timer PSC / ARR Calculator:** Defaults to STM32F103 (`72 MHz`) while supporting custom clocks (e.g., `84 MHz` / `168 MHz` for STM32F4) and 16-bit or 32-bit timers. It finds optimal, human-readable `PSC`/`ARR` pairs, displays actual timing error and RM0008 formula verification, and outputs both **HAL** and **Standard Peripheral Library (SPL)** C initialization code.
2. **PWM Calculator & Live Canvas Oscilloscope:** Computes `PSC`, `ARR`, `CCR`, and bit resolution from target frequency and duty cycle (with presets like `50 Hz Servo 7.5% = 1.5 ms`), renders a real-time oscilloscope-style waveform on a native HTML5 Canvas (supporting Active High/Low and 0%/100% edge cases), and generates HAL/SPL PWM code (including `TIM_CtrlPWMOutputs` for advanced timer `TIM1`).
3. **USART Baud Rate Calculator:** Computes `USARTDIV`, `DIV_Mantissa`, `DIV_Fraction` (with fractional carry-over), and the 16-bit `USART_BRR` hex register value for 16× or 8× oversampling. If baud error exceeds **±2%**, it flags a prominent red warning about UART framing errors.
4. **ADC Voltage & Sampling Rate Calculator:** Converts raw ADC codes ↔ real voltage (`V_ref`, 12/10/8-bit, 1 LSB step) and reverse-calculates the closest STM32F103 `ADC_SMPR` sampling cycle setting (`1.5` to `239.5` cycles + `12.5` conversion cycles) from a target `kSPS`, warning when `f_ADC > 14 MHz`.
5. **STM32F103C8T6 Quick Reference:** Searchable, tag-filterable LQFP48 pinout & alternate-function table (including 5V-tolerant `FT` badges and JTAG/SWD pitfall notes) plus a cheat sheet for the most frequently checked RM0008 register bit-fields.

Every calculator supports **one-click code copy**, **URL parameter sharing** (open a shared link and all fields auto-fill), **English / Chinese bilingual switching**, and **Dark / Light mode**.

## How we built it
- **Zero-dependency static architecture:** Pure HTML5, CSS3 (with CSS custom properties for themes), and modular Vanilla JavaScript (ES Modules). No backend, no database, and no external charting or UI libraries—so it loads instantly even on lab Wi-Fi and deploys cleanly to GitHub Pages / Vercel.
- **Native Canvas 2D waveform engine:** Built `canvas-wave.js` from scratch with `devicePixelRatio` scaling so the PWM trace, grid graticule, voltage markers, and `T / t_on / t_off` annotations stay razor-sharp on retina and mobile screens.
- **Datasheet-grounded math & automated verification:** All register formulas were implemented directly from ST RM0008 and DS5319 and verified with a Node.js assertion suite (`tests/verify-math.mjs`) covering textbook cases (e.g., 72 MHz 1 s timer → `PSC=7199, ARR=9999`; 72 MHz 115200 baud → `BRR=0x0271, 0% error`; 8 MHz 460800 baud → `>2%` red warning).

## Challenges we ran into
- **Choosing "human-friendly" register pairs:** A naive brute-force search for `72 MHz, 1 s` finds many zero-error `(PSC, ARR)` pairs like `(1124, 63999)`, which are mathematically valid but confusing for students. I added a tie-breaking scoring heuristic that prioritizes exact error minimization first, then prefers clean counter clocks (`1 MHz` or `10 kHz`) and round `ARR+1` counts (`1000`, `10000`, `20000`) so the results match textbook STM32 examples.
- **Hardware edge cases:** Remembering real STM32 pitfalls—such as `DIV_Fraction` carrying into `DIV_Mantissa` when rounding up to 16, `100%` PWM duty requiring `CCR = ARR + 1` instead of `ARR`, `TIM1` requiring `TIM_CtrlPWMOutputs(TIM1, ENABLE)` in SPL, and `USART1` vs. `USART2/3` living on different APB buses.

## Accomplishments that we're proud of
- Turning a stack of datasheet tables and scratchpad formulas into a fast, cohesive web tool that genuinely saves time in STM32 labs.
- Building a crisp, oscilloscope-style PWM visualizer in ~150 lines of pure Canvas 2D without pulling in heavy charting dependencies.
- Supporting both **HAL** and **Standard Peripheral Library (SPL)**, since many Chinese university STM32 courses still teach SPL alongside CubeMX/HAL.

## What we learned
- Translating hardware reference manuals (RM0008/DS5319) into deterministic, unit-tested JavaScript algorithms deepened my understanding of STM32 clock trees, fractional baud dividers, and ADC conversion cycles.
- Designing URL-serializable state (`URLSearchParams`) makes engineering calculators dramatically more useful for lab teamwork and instructor review.

## What's next
- Add **CAN bus bit-timing** (`BS1 / BS2 / SJW`) and **I2C CCR/TRISE** calculators.
- Add **STM32F407 / STM32G4** pinout tables alongside F103C8T6.
- Add a visual **RCC Clock Tree** interactive diagram to help beginners configure PLL multipliers without overclocking APB1 or ADC.

## Built With
`html5`, `css3`, `javascript`, `canvas-2d`, `stm32`, `github-pages`

## AI & Third-Party Disclosure
Per Syntax Hacks 2026 rules: Google Gemini was used during the hackathon window as a coding assistant to help scaffold the modular ES6 JavaScript files, draft bilingual EN/ZH UI strings, polish the HTML5 Canvas waveform renderer, and write the Node.js math verification script. The product idea, STM32 lab requirements, HAL/SPL code structure, RM0008/DS5319 formula checks, and final verification were directed by the author. No third-party templates, CSS frameworks, or charting libraries were used.
