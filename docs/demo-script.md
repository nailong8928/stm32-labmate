# STM32 LabMate — 3-Minute Demo Video Script & Storyboard (English)

**Target length:** 2 min 45 sec – 3 min 00 sec (strictly under the 3:00 Syntax Hacks 2026 limit)
**Format:** 1080p screen recording of the live deployed site + voiceover (CleanShot X / OBS Studio)
**Tip for judges:** Syntax Hacks 2026 notes that *"Judges watch this before anything — show the project working first, then explain what you built."* So we open directly on the live app!

---

## Shot-by-Shot Storyboard & Voiceover

### 0:00 – 0:25 | Hook & The Real Lab Problem
- **Visual:** Open the live **STM32 LabMate** URL directly in Chrome (Dark Mode, English UI, Timer tab visible). Briefly hover over the 5 tabs (`TIM`, `PWM`, `UART`, `ADC`, `REF`).
- **Voiceover:**
  > "Hi everyone! I'm an Electronic Information Engineering student, and in my STM32 microcontroller labs, one of the biggest time-wasters is flipping through a thousand-page datasheet to calculate timer prescalers, PWM duty cycles, and UART baud dividers. One off-by-one mistake and your servo jitters or your serial monitor prints gibberish. So for Syntax Hacks 2026, I built **STM32 LabMate** — a zero-backend browser workbench that calculates registers, plots waveforms, and generates ready-to-paste C code."

### 0:25 – 0:55 | Demo 1: Timer Calculator (PSC/ARR + HAL & SPL)
- **Visual:** On the **Timer** tab (`72 MHz`, `1 s`), point to `PSC = 7199`, `ARR = 9999`, `0.0000%` error, and the RM0008 formula verification box. Click `1 ms` preset (`PSC = 71, ARR = 999`). Toggle between **HAL Library** and **Standard Library (SPL)**, then click **Copy Code** to show the toast notification.
- **Voiceover:**
  > "Let's try it live. On the Timer tab, with the default 72 MHz STM32F103 clock and a 1-second target, LabMate immediately solves for PSC 7199 and ARR 9999 with zero error—choosing clean, textbook-friendly counter clocks instead of random factors. Every calculator prints the exact ST RM0008 formula with live substitution so you can trust the numbers. And since many university courses still use the Standard Peripheral Library alongside HAL, you can toggle between HAL and SPL and copy clean C code in one click."

### 0:55 – 1:35 | Demo 2: PWM Calculator & Native Canvas Oscilloscope
- **Visual:** Switch to **PWM & Wave** tab. Click the **`50 Hz Servo (7.5%)`** preset (`PSC = 71, ARR = 19999, CCR = 1500`, `t_on = 1.5 ms`). Drag the **Duty Cycle slider** smoothly from `5%` to `80%` so judges watch the Canvas oscilloscope trace and `CCR` update in real time. Briefly flip Polarity to **Active Low** and back.
- **Voiceover:**
  > "Next is the PWM calculator. Let's click the 50 Hz servo preset—LabMate gives us PSC 71, ARR 19999, and CCR 1500, which is an exact 1.5-millisecond center pulse. Above the registers is an oscilloscope-style waveform drawn with pure HTML5 Canvas—no charting libraries. As I drag the duty cycle slider, the trace, pulse width, and CCR register update smoothly in real time. You can even flip output polarity or switch to TIM1, where the generated SPL code automatically includes the easy-to-forget `TIM_CtrlPWMOutputs` call."

### 1:35 – 2:10 | Demo 3: USART Baud Error Alert & ADC Sampling
- **Visual:** Switch to **USART Baud** tab. Show `72 MHz, 115200` → `BRR = 0x0271, 0.000% error`. Now click `8 MHz (HSI)` and `460800` baud to trigger the **red >2% error warning banner**. Next, switch to **ADC Sampling** tab: show `2048` raw → `1.6504 V`, then change ADC Prescaler from `÷6 (12 MHz)` to `÷4 (18 MHz)` to show the **F103 >14 MHz overclock warning**, then switch back to `÷6` and expand the 8-option `SMPR` table.
- **Voiceover:**
  > "For serial communication, the USART tab computes the exact `USART_BRR` hex register—like `0x0271` for 115200 baud at 72 MHz. But if you try 460800 baud on an 8 MHz internal clock, LabMate immediately flags a red warning because the error exceeds 2%, which causes UART framing errors. Similarly, on the ADC tab, you can convert raw 12-bit readings to voltage and reverse-calculate the right `SMPR` sampling cycle from a target sample rate—and it catches the classic F103 mistake of pushing the ADC clock above 14 MHz."

### 2:10 – 2:40 | Demo 4: F103 Quick Reference, URL Sharing & Bilingual/Theme UX
- **Visual:** Switch to **F103 Quick Ref** tab. Type `USART1` in the search box to filter pins (`PA9`, `PA10`, `PB6`, `PB7` with `FT` 5V badges). Click **Common Register Bit-Fields** sub-tab briefly. Then click **中文** to show instant bilingual switching, click **Light** to show Light mode, and click **Share URL** and paste the URL into a new tab to show parameters auto-filling.
- **Voiceover:**
  > "When wiring up a breadboard, the Quick Reference tab lets you search all STM32F103C8T6 pins by peripheral, see 5V-tolerant markers and JTAG warnings, or check common register bit-fields. It also supports instant English-Chinese switching, light and dark themes, mobile layouts, and URL parameter sharing—so you can send a link to your lab partner and it opens with your exact configuration."

### 2:40 – 2:55 | Closing
- **Visual:** Return to the PWM or Timer tab (Dark Mode, English), showing clean UI and GitHub/Devpost info.
- **Voiceover:**
  > "STM32 LabMate is built with pure vanilla HTML, CSS, JavaScript, and Canvas—zero backend, fast to load, and verified with automated unit tests. Try the live link on Devpost, and thanks for watching!"
