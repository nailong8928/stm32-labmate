// STM32F103C8T6 (LQFP48) Pin Alternate Function Table & Common Register Bit-Field Data
// Source: ST DS5319 (STM32F103x8/xB Datasheet, Table 5) & RM0008 Reference Manual

export const F103_PINS = [
  { pin: 10, name: 'PA0', ft: false, def: 'WKUP / USART2_CTS / ADC12_IN0 / TIM2_CH1_ETR', remap: '—', tags: ['ADC', 'TIM', 'USART'], noteEn: 'Wakeup & ADC0', noteZh: '唤醒引脚 / ADC通道0' },
  { pin: 11, name: 'PA1', ft: false, def: 'USART2_RTS / ADC12_IN1 / TIM2_CH2', remap: '—', tags: ['ADC', 'TIM', 'USART'], noteEn: 'General analog/PWM', noteZh: '常用模拟输入 / PWM' },
  { pin: 12, name: 'PA2', ft: false, def: 'USART2_TX / ADC12_IN2 / TIM2_CH3', remap: '—', tags: ['ADC', 'TIM', 'USART'], noteEn: 'USART2 TX (APB1)', noteZh: '串口2发送 (APB1)' },
  { pin: 13, name: 'PA3', ft: false, def: 'USART2_RX / ADC12_IN3 / TIM2_CH4', remap: '—', tags: ['ADC', 'TIM', 'USART'], noteEn: 'USART2 RX (APB1)', noteZh: '串口2接收 (APB1)' },
  { pin: 14, name: 'PA4', ft: false, def: 'SPI1_NSS / USART2_CK / ADC12_IN4', remap: '—', tags: ['ADC', 'SPI', 'USART'], noteEn: 'SPI1 chip select', noteZh: 'SPI1 片选' },
  { pin: 15, name: 'PA5', ft: false, def: 'SPI1_SCK / ADC12_IN5', remap: '—', tags: ['ADC', 'SPI'], noteEn: 'SPI1 clock', noteZh: 'SPI1 时钟' },
  { pin: 16, name: 'PA6', ft: false, def: 'SPI1_MISO / ADC12_IN6 / TIM3_CH1', remap: 'TIM1_BKIN', tags: ['ADC', 'SPI', 'TIM'], noteEn: 'SPI1 MISO / TIM3 PWM', noteZh: 'SPI1 MISO / TIM3 PWM' },
  { pin: 17, name: 'PA7', ft: false, def: 'SPI1_MOSI / ADC12_IN7 / TIM3_CH2', remap: 'TIM1_CH1N', tags: ['ADC', 'SPI', 'TIM'], noteEn: 'SPI1 MOSI / TIM3 PWM', noteZh: 'SPI1 MOSI / TIM3 PWM' },
  { pin: 29, name: 'PA8', ft: true, def: 'USART1_CK / TIM1_CH1 / MCO', remap: '—', tags: ['TIM', 'USART', 'FT'], noteEn: '5V tolerant, MCO clock out', noteZh: '5V容忍 / 时钟输出 MCO' },
  { pin: 30, name: 'PA9', ft: true, def: 'USART1_TX / TIM1_CH2', remap: '—', tags: ['USART', 'TIM', 'FT'], noteEn: 'Default ISP & USART1 TX', noteZh: '默认串口1发送 / ISP下载' },
  { pin: 31, name: 'PA10', ft: true, def: 'USART1_RX / TIM1_CH3', remap: '—', tags: ['USART', 'TIM', 'FT'], noteEn: 'Default ISP & USART1 RX', noteZh: '默认串口1接收 / ISP下载' },
  { pin: 32, name: 'PA11', ft: true, def: 'USART1_CTS / CAN_RX / USBDM / TIM1_CH4', remap: '—', tags: ['CAN', 'TIM', 'USART', 'FT'], noteEn: 'USB D- / CAN RX (shared)', noteZh: 'USB D- 与 CAN 不可同时用' },
  { pin: 33, name: 'PA12', ft: true, def: 'USART1_RTS / CAN_TX / USBDP / TIM1_ETR', remap: '—', tags: ['CAN', 'TIM', 'USART', 'FT'], noteEn: 'USB D+ / CAN TX (shared)', noteZh: 'USB D+ 与 CAN 不可同时用' },
  { pin: 34, name: 'PA13', ft: true, def: 'JTMS / SWDIO', remap: '—', tags: ['FT'], noteEn: 'SWD Debug Data — avoid as GPIO', noteZh: 'SWD 调试口，慎作普通 GPIO' },
  { pin: 37, name: 'PA14', ft: true, def: 'JTCK / SWCLK', remap: '—', tags: ['FT'], noteEn: 'SWD Debug Clock — avoid as GPIO', noteZh: 'SWD 调试时钟，慎作普通 GPIO' },
  { pin: 38, name: 'PA15', ft: true, def: 'JTDI', remap: 'TIM2_CH1_ETR / SPI1_NSS', tags: ['TIM', 'SPI', 'FT'], noteEn: 'Default JTAG; disable JTAG to use', noteZh: '默认 JTAG，需关闭 JTAG 后复用' },

  { pin: 18, name: 'PB0', ft: false, def: 'ADC12_IN8 / TIM3_CH3', remap: 'TIM1_CH2N', tags: ['ADC', 'TIM'], noteEn: 'ADC8 / TIM3 CH3', noteZh: 'ADC通道8 / TIM3 PWM' },
  { pin: 19, name: 'PB1', ft: false, def: 'ADC12_IN9 / TIM3_CH4', remap: 'TIM1_CH3N', tags: ['ADC', 'TIM'], noteEn: 'ADC9 / TIM3 CH4', noteZh: 'ADC通道9 / TIM3 PWM' },
  { pin: 20, name: 'PB2', ft: true, def: 'BOOT1', remap: '—', tags: ['FT'], noteEn: 'Boot mode select pin', noteZh: 'BOOT1 启动模式引脚' },
  { pin: 39, name: 'PB3', ft: true, def: 'JTDO', remap: 'TIM2_CH2 / SPI1_SCK', tags: ['TIM', 'SPI', 'FT'], noteEn: 'Default JTAG; disable JTAG to use', noteZh: '默认 JTAG，需关闭 JTAG 后复用' },
  { pin: 40, name: 'PB4', ft: true, def: 'JNTRST', remap: 'TIM3_CH1 / SPI1_MISO', tags: ['TIM', 'SPI', 'FT'], noteEn: 'Default JTAG; disable JTAG to use', noteZh: '默认 JTAG，需关闭 JTAG 后复用' },
  { pin: 41, name: 'PB5', ft: false, def: 'I2C1_SMBA', remap: 'TIM3_CH2 / SPI1_MOSI', tags: ['I2C', 'TIM', 'SPI'], noteEn: '3.3V only (not FT)', noteZh: '仅 3.3V（非 5V 容忍）' },
  { pin: 42, name: 'PB6', ft: true, def: 'I2C1_SCL / TIM4_CH1', remap: 'USART1_TX', tags: ['I2C', 'TIM', 'USART', 'FT'], noteEn: 'I2C1 SCL / TIM4 CH1', noteZh: 'I2C1 时钟 / TIM4 PWM' },
  { pin: 43, name: 'PB7', ft: true, def: 'I2C1_SDA / TIM4_CH2', remap: 'USART1_RX', tags: ['I2C', 'TIM', 'USART', 'FT'], noteEn: 'I2C1 SDA / TIM4 CH2', noteZh: 'I2C1 数据 / TIM4 PWM' },
  { pin: 45, name: 'PB8', ft: true, def: 'TIM4_CH3', remap: 'I2C1_SCL / CAN_RX', tags: ['TIM', 'I2C', 'CAN', 'FT'], noteEn: '5V tolerant TIM4/I2C1 remap', noteZh: '5V容忍，支持 I2C1/CAN 重映射' },
  { pin: 46, name: 'PB9', ft: true, def: 'TIM4_CH4', remap: 'I2C1_SDA / CAN_TX', tags: ['TIM', 'I2C', 'CAN', 'FT'], noteEn: '5V tolerant TIM4/I2C1 remap', noteZh: '5V容忍，支持 I2C1/CAN 重映射' },
  { pin: 21, name: 'PB10', ft: true, def: 'I2C2_SCL / USART3_TX', remap: 'TIM2_CH3', tags: ['I2C', 'USART', 'TIM', 'FT'], noteEn: 'USART3 TX / I2C2 SCL', noteZh: '串口3发送 / I2C2 时钟' },
  { pin: 22, name: 'PB11', ft: true, def: 'I2C2_SDA / USART3_RX', remap: 'TIM2_CH4', tags: ['I2C', 'USART', 'TIM', 'FT'], noteEn: 'USART3 RX / I2C2 SDA', noteZh: '串口3接收 / I2C2 数据' },
  { pin: 25, name: 'PB12', ft: true, def: 'SPI2_NSS / I2C2_SMBA / USART3_CK / TIM1_BKIN', remap: '—', tags: ['SPI', 'I2C', 'USART', 'TIM', 'FT'], noteEn: 'SPI2 chip select', noteZh: 'SPI2 片选' },
  { pin: 26, name: 'PB13', ft: true, def: 'SPI2_SCK / USART3_CTS / TIM1_CH1N', remap: '—', tags: ['SPI', 'USART', 'TIM', 'FT'], noteEn: 'SPI2 clock', noteZh: 'SPI2 时钟' },
  { pin: 27, name: 'PB14', ft: true, def: 'SPI2_MISO / USART3_RTS / TIM1_CH2N', remap: '—', tags: ['SPI', 'USART', 'TIM', 'FT'], noteEn: 'SPI2 MISO', noteZh: 'SPI2 MISO' },
  { pin: 28, name: 'PB15', ft: true, def: 'SPI2_MOSI / TIM1_CH3N', remap: '—', tags: ['SPI', 'TIM', 'FT'], noteEn: 'SPI2 MOSI', noteZh: 'SPI2 MOSI' },

  { pin: 2, name: 'PC13', ft: false, def: 'TAMPER-RTC', remap: '—', tags: [], noteEn: 'Blue Pill onboard LED (low drive max 3mA)', noteZh: '最小系统板板载 LED（驱动电流≤3mA）' },
  { pin: 3, name: 'PC14', ft: false, def: 'OSC32_IN', remap: '—', tags: [], noteEn: '32.768 kHz LSE crystal input', noteZh: '32.768 kHz 外部低速晶振' },
  { pin: 4, name: 'PC15', ft: false, def: 'OSC32_OUT', remap: '—', tags: [], noteEn: '32.768 kHz LSE crystal output', noteZh: '32.768 kHz 外部低速晶振' }
];

export const F103_REGISTERS = [
  {
    name: 'TIMx_CR1',
    ref: 'RM0008 §15.4.1',
    descEn: 'Timer Control Register 1 — starts counter, sets counting direction & ARR buffering.',
    descZh: '定时器控制寄存器 1 — 控制计数启停、计数方向与 ARR 预装载。',
    bits: [
      { bit: 'Bit 7', field: 'ARPE', en: 'Auto-reload preload enable (1 = ARR buffered)', zh: '自动重装载预装载使能（1 = 开启缓冲）' },
      { bit: 'Bit 6:5', field: 'CMS[1:0]', en: '00: Edge-aligned; 01/10/11: Center-aligned', zh: '00: 边沿对齐；01/10/11: 中央对齐' },
      { bit: 'Bit 4', field: 'DIR', en: '0: Upcounter; 1: Downcounter', zh: '0: 向上计数；1: 向下计数' },
      { bit: 'Bit 0', field: 'CEN', en: 'Counter enable (1 = Timer running)', zh: '计数器使能（置 1 启动定时器）' }
    ]
  },
  {
    name: 'TIMx_CCMR1 (Output)',
    ref: 'RM0008 §15.4.7',
    descEn: 'Capture/Compare Mode Register 1 — selects PWM Mode 1 / Mode 2 and CCR preload.',
    descZh: '捕获/比较模式寄存器 1 — 配置 PWM 模式 1/2 及 CCR 预装载。',
    bits: [
      { bit: 'Bit 6:4', field: 'OC1M[2:0]', en: '110: PWM Mode 1 (High while CNT < CCR1); 111: PWM Mode 2', zh: '110: PWM 模式 1（CNT < CCR1 输出有效）；111: PWM 模式 2' },
      { bit: 'Bit 3', field: 'OC1PE', en: 'Output Compare 1 preload enable (recommended = 1 for PWM)', zh: '输出比较 1 预装载使能（PWM 推荐置 1）' },
      { bit: 'Bit 1:0', field: 'CC1S[1:0]', en: '00: Channel 1 configured as Output', zh: '00: 通道 1 配置为输出模式' }
    ]
  },
  {
    name: 'USART_SR & USART_CR1',
    ref: 'RM0008 §27.6.1 / §27.6.4',
    descEn: 'USART Status & Control Registers — essential flags for polling/interrupt TX & RX.',
    descZh: '串口状态与控制寄存器 — 查询/中断收发最常用的标志位与使能位。',
    bits: [
      { bit: 'SR Bit 7', field: 'TXE', en: 'Transmit data register empty (safe to write next byte to DR)', zh: '发送数据寄存器空（可写入下一字节到 DR）' },
      { bit: 'SR Bit 6', field: 'TC', en: 'Transmission complete (shift register finished)', zh: '发送完成（移位寄存器已发完最后一位）' },
      { bit: 'SR Bit 5', field: 'RXNE', en: 'Read data register not empty (new byte ready in DR)', zh: '接收数据寄存器非空（可从 DR 读取新数据）' },
      { bit: 'SR Bit 3 / 1', field: 'ORE / FE', en: 'Overrun Error / Framing Error (often caused by >2% baud error)', zh: '过载错误 / 帧错误（波特率误差超 2% 常触发 FE）' },
      { bit: 'CR1 Bit 13', field: 'UE', en: 'USART Enable (must be 1)', zh: 'USART 模块总使能' },
      { bit: 'CR1 Bit 5', field: 'RXNEIE', en: 'RXNE Interrupt Enable', zh: '接收非空中断使能' },
      { bit: 'CR1 Bit 3:2', field: 'TE / RE', en: 'Transmitter Enable / Receiver Enable', zh: '发送器使能 / 接收器使能' }
    ]
  },
  {
    name: 'GPIOx_CRL / CRH (4 bits/pin)',
    ref: 'RM0008 §9.2.1',
    descEn: 'STM32F103 GPIO pin configuration nibble: [CNF1 CNF0 MODE1 MODE0].',
    descZh: 'STM32F103 GPIO 每引脚 4 位配置编码：[CNF1 CNF0 MODE1 MODE0]。',
    bits: [
      { bit: '0x0 (0000)', field: 'Analog In', en: 'Analog input (use for ADC channels)', zh: '模拟输入（ADC 采集必选）' },
      { bit: '0x4 (0100)', field: 'Floating In', en: 'Floating input (reset state, USART RX)', zh: '浮空输入（复位默认状态，常用于 USART RX）' },
      { bit: '0x8 (1000)', field: 'IPU / IPD', en: 'Input with pull-up (ODR=1) or pull-down (ODR=0)', zh: '上拉/下拉输入（由 ODR 对应位决定上下拉）' },
      { bit: '0x3 (0011)', field: 'Out_PP 50M', en: 'General purpose Push-Pull output, 50 MHz', zh: '通用推挽输出，50 MHz' },
      { bit: '0xB (1011)', field: 'AF_PP 50M', en: 'Alternate Function Push-Pull (PWM, USART TX, SPI)', zh: '复用推挽输出（PWM、USART TX、SPI 必选）' },
      { bit: '0xF (1111)', field: 'AF_OD 50M', en: 'Alternate Function Open-Drain (I2C SCL/SDA)', zh: '复用开漏输出（I2C SCL/SDA 必选）' }
    ]
  },
  {
    name: 'ADC_CR2',
    ref: 'RM0008 §11.12.3',
    descEn: 'ADC Control Register 2 — power-on, calibration, continuous mode & software trigger.',
    descZh: 'ADC 控制寄存器 2 — 控制上电、硬件校准、连续转换与软件触发。',
    bits: [
      { bit: 'Bit 22', field: 'SWSTART', en: 'Start conversion of regular channels (software trigger)', zh: '规则通道软件启动转换' },
      { bit: 'Bit 8', field: 'DMA', en: 'Direct Memory Access mode enable', zh: 'DMA 模式使能' },
      { bit: 'Bit 3 / 2', field: 'RSTCAL / CAL', en: 'Reset & start internal calibration (poll until cleared)', zh: '复位并启动硬件校准（等待硬件自动清零）' },
      { bit: 'Bit 1', field: 'CONT', en: '0: Single conversion; 1: Continuous conversion', zh: '0: 单次转换；1: 连续转换' },
      { bit: 'Bit 0', field: 'ADON', en: 'A/D Converter ON / OFF (first write wakes up, second starts)', zh: 'ADC 开关（首次置 1 唤醒，再次置 1 启动转换）' }
    ]
  }
];
