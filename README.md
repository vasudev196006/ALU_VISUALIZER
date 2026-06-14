# 4-Bit Ripple Carry Adder (ALU) Visualizer — Project Explanation

This document explains every part of the project: the digital logic it implements,
how the code is structured, the animation/rendering pipeline, the audio design,
and a full bank of likely interviewer questions with answers and code references.

---

## 1. What the project actually is

It's an interactive, animated visualization of a **4-bit Ripple Carry Adder (RCA)** —
a fundamental building block of an ALU (Arithmetic Logic Unit) inside a CPU.

The user picks two 4-bit numbers (0–7 each, using two "roller" digit pickers),
hits **COMPUTE**, and watches:

1. The two numbers convert to 4-bit binary.
2. The binary digits animate into the centre of the screen.
3. A full gate-level diagram draws itself, gate by gate, wire by wire —
   showing XOR, AND, and OR gates and how carry propagates between bit columns.
4. The final sum and binary result light up.
5. Sound effects accompany every step (roller clicks, compute "squeeze",
   wire-drawing hum, result-circle "connect" tones).

It's pure **HTML + CSS + vanilla JavaScript** — no frameworks, no libraries,
no backend. Everything (UI, animation, audio synthesis) runs client-side using
the **Canvas 2D API** and the **Web Audio API**.

---

## 2. The core digital logic: Full Adder & Ripple Carry Adder

### 2.1 What a Full Adder does

A **half adder** adds two bits (`a`, `b`) and produces `sum` and `carry`:

```
sum   = a XOR b
carry = a AND b
```

A **full adder** extends this to also take a **carry-in** (`cin`) from the previous
bit position, which is necessary because adding two multi-bit numbers can produce
carries that ripple from the least significant bit (LSB) toward the most
significant bit (MSB) — exactly like adding by hand on paper.

A full adder is built from **two half adders + one OR gate**:

```
xor1 = a XOR b
and1 = a AND b

xor2 (= sum)  = xor1 XOR cin
and2          = xor1 AND cin

cout (carry out) = and1 OR and2
```

This is the exact structure drawn on screen for each of the 4 bit columns:
- Two XOR gates stacked vertically (xor1, then xor2)
- Two AND gates stacked vertically (and1, then and2)
- One OR gate combining and1 and and2 to produce cout

### 2.2 The Ripple Carry Adder (4 bits)

A 4-bit RCA is **4 full adders chained together**, where each full adder's
`cout` becomes the next full adder's `cin`. The carry "ripples" from the
rightmost (LSB) column to the leftmost (MSB) column — hence the name.

### 2.3 The actual code: `computeRCA()`

```javascript
function computeRCA(bitsA, bitsB) {
    let carry = 0;
    const result = new Array(4);

    for (let i = 3; i >= 0; i--) {
        const a    = bitsA[i];
        const b    = bitsB[i];
        const cin  = carry;
        const xor1 = a ^ b;
        const and1 = a & b;
        const xor2 = xor1 ^ cin;
        const and2 = xor1 & cin;
        const or1  = and1 | and2;

        result[i] = { a, b, cin, xor1, and1, xor2, and2, or1, sum: xor2, cout: or1 };
        carry = or1;
    }

    return result;
}
```

**Why does the loop run `i = 3` down to `i = 0`?**

`bitsA` and `bitsB` are 4-element arrays where `bitsA[0]` is the **MSB**
(most significant bit) and `bitsA[3]` is the **LSB** (least significant bit) —
this is the natural order you get from
`value.toString(2).padStart(4, '0').split('')`.

Addition must start from the LSB (rightmost digit) because that's where the
first carry can be generated — exactly like adding `27 + 15` by hand, you
start with the ones column. So the loop starts at `i = 3` (LSB) and works
down to `i = 0` (MSB), threading `carry` through each iteration.

**Walkthrough for 7 + 7 (`0111 + 0111`):**

| Column (i) | a | b | cin | xor1 | and1 | sum (xor2) | and2 | cout (or1) |
|---|---|---|---|---|---|---|---|---|
| 3 (LSB) | 1 | 1 | 0 | 0 | 1 | 0 | 0 | 1 |
| 2 | 1 | 1 | 1 | 0 | 1 | 1 | 0 | 1 |
| 1 | 1 | 1 | 1 | 0 | 1 | 1 | 0 | 1 |
| 0 (MSB) | 0 | 0 | 1 | 0 | 0 | 1 | 0 | 0 |

Reading the `sum` column top to bottom (MSB to LSB): `1 1 1 0` = `1110`₂ = **14**.
This matches `7 + 7 = 14` ✅, and the final `cout` of column 0 is `0`,
meaning **no overflow** (14 ≤ 15, fits in 4 bits).

---

## 3. UI Structure (HTML/CSS)

### 3.1 The two "roller" number pickers

```html
<div class="roller-module" id="rollerA">
    <div class="binary-layer" id="binaryA">0000</div>
    <div class="arrow up">▲</div>
    <div class="roller-window">
        <div class="roller" id="trackA"></div>
    </div>
    <div class="arrow down">▼</div>
    <div class="label">INPUT A</div>
</div>
```

Each roller is a vertical strip of digits (0–7) inside a circular,
glowing "window" (`border-radius: 65px`, neon green `box-shadow`).
Scrolling or clicking the arrows shifts `track.style.transform =
translateY(-${value * 130}px)` to bring the selected digit into view.

```javascript
function setupRoller(moduleId, trackId) {
    const mod   = document.getElementById(moduleId);
    const track = document.getElementById(trackId);
    const up    = mod.querySelector('.up');
    const down  = mod.querySelector('.down');

    const digitHeight = 130;
    const MAX = 8; // digits 0–7
    let value = 0;

    for (let i = 0; i < MAX; i++) {
        const div = document.createElement('div');
        div.classList.add('digit');
        div.innerText = i;
        track.appendChild(div);
    }

    function updatePosition() {
        track.style.transform = `translateY(-${value * digitHeight}px)`;
    }
    // ... event listeners for arrows and mouse wheel
}
```

**Why max value 7 / MAX = 8?** Each input is a 4-bit number, and 4 bits can
represent `0`–`15`. But since this is an *adder* of two 4-bit numbers and the
display only shows a single result circle per bit (no separate overflow
digit display beyond the 4 bits), the inputs are capped at 0–7 so that the
sum never needs more than... actually 7+7=14 still fits in 4 bits (max 15),
so 0–7 for each input keeps every possible sum within the 4-bit range
(0 to 14), avoiding the need to handle 5-bit results in the main display.

### 3.2 The "+" operator

A custom SVG plus-sign drawn with a single `<path>` using a "step" outline
(like a plus-shaped puzzle piece), styled with `stroke: #00ff9c` (the signature
neon green used throughout). It has an `.active` class that thickens the
stroke during the compute animation.

### 3.3 Binary digit layers

```html
<div class="binary-layer" id="binaryA">0000</div>
```

These are hidden (`opacity: 0`) until COMPUTE is pressed, at which point
they're populated with the actual binary string and animated into view
(`.emerge` class), then later spread out and moved down the screen
(`.spread`, `.center-down` classes) to become the input row for the
gate diagram.

### 3.4 The canvas

```html
<canvas id="gateCanvas"></canvas>
```

A full-viewport `<canvas>` element, `position: fixed`, initially invisible
(`opacity: 0`, `.visible` class toggles it on). All gates, wires, and result
circles are drawn here using the 2D rendering context.

---

## 4. The Compute Sequence (timeline)

When **COMPUTE** is clicked, `computeBtn`'s click handler runs through a
carefully timed sequence using `setTimeout`:

| Time | Action |
|---|---|
| `0ms` | `playComputeSqueeze()` fires immediately. Roller values are read from `track.style.transform`, converted to binary strings, rollers visually "squeeze" (`scaleX(0.65)`), operator `+` thickens (`.active`) |
| `200ms` | Binary text becomes visible (`.emerge` class added) |
| `500ms` | Rollers and operator return to normal size/opacity |
| `1500ms` | Rollers, operator, compute button, arrows, and labels all fade out (`.fade-out`) |
| `2200ms` | Binary digits spread out (`letter-spacing`) and move down the screen (`.center-down`, `translateY(65vh)`) — this repositions them to become the "input row" feeding into the gate diagram |
| `3200ms` | `startGateAnimation()` is called — this is where the canvas gate-drawing animation begins. Reset and Replay buttons become visible |

### 4.1 Extracting the roller value

```javascript
const indexA = Math.abs(parseInt(trackA.style.transform.match(/-?\d+/)?.[0] || 0) / 130);
const valueA = indexA % 8;
```

This uses a regex to pull the numeric value out of the CSS `transform: translateY(-Npx)`
string, divides by `digitHeight` (130) to recover the roller's index/value,
and takes `% 8` as a safety wrap (since values are 0–7 anyway).

### 4.2 Converting to binary

```javascript
const bitsA = valueA.toString(2).padStart(4, '0').split('').map(Number);
```

- `.toString(2)` → binary string (e.g. `7` → `"111"`)
- `.padStart(4, '0')` → pad to 4 digits (`"0111"`)
- `.split('')` → array of characters `['0','1','1','1']`
- `.map(Number)` → array of numbers `[0, 1, 1, 1]`

---

## 5. The Gate Animation (Canvas drawing)

### 5.1 `startGateAnimation()`

```javascript
function startGateAnimation(bitsA, bitsB, binaryAEl, binaryBEl) {
    requestAnimationFrame(() => {
        const positions  = getBitPositions(binaryAEl, binaryBEl);
        globalBitsA      = bitsA;
        globalBitsB      = bitsB;
        globalPositions  = positions;
        animStart        = null;
        resultSoundFiredPerBit = [false, false, false, false];

        if (animationId) cancelAnimationFrame(animationId);
        canvas.classList.add('visible');
        playWireHum();
        animationId = requestAnimationFrame(animateTick);
    });
}
```

This stores the bit arrays and the screen-space pixel positions of each
binary digit (so wires can be drawn starting exactly at the visible "1" or
"0" characters), then kicks off the animation loop.

### 5.2 `getBitPositions()` — DOM Range API trick

```javascript
function getBitPositions(binaryA, binaryB) {
    const positions = [];
    const range = document.createRange();
    for (let i = 0; i < 4; i++) {
        range.setStart(binaryA.firstChild, i);
        range.setEnd(binaryA.firstChild, i + 1);
        const rA = range.getBoundingClientRect();
        // ... same for binaryB
        positions.push({ ax: rA.left + rA.width/2, ay: rA.top + rA.height/2, ... });
    }
    return positions;
}
```

This is a clever technique: `document.createRange()` lets you select a
**single character** within a text node and call `getBoundingClientRect()`
on it to get its exact pixel coordinates on screen. This is how the code
knows precisely where each binary digit ("0" or "1") is, so wires can
visually originate from that exact character.

### 5.3 The animation loop

```javascript
const DURATION = 7500; // 7.5 seconds total

function animateTick(timestamp) {
    if (!animStart) animStart = timestamp;
    const elapsed  = timestamp - animStart;
    const progress = Math.min(1, elapsed / DURATION);
    drawScene(globalBitsA, globalBitsB, progress, globalPositions);
    animationId = requestAnimationFrame(animateTick);
}
```

`progress` goes from `0` to `1` over 7.5 seconds. Every drawn element's
visibility/animation state is a function of `progress`.

### 5.4 The "phase" system — staggering animations

```javascript
const phase = (start, end) => Math.max(0, Math.min(1, (progress - start) / (end - start)));

function colPhase(col, start, end) {
    const delay = (3 - col) * 0.05;
    return phase(start + delay, end + delay);
}
```

- `phase(start, end)` maps the overall `progress` (0–1) onto a sub-range,
  clamped to [0,1]. E.g. `phase(0.2, 0.4)` returns `0` until progress hits
  0.2, then ramps linearly to `1` by progress 0.4, then stays at `1`.

- `colPhase` adds a **per-column delay**: column 3 (`3-3=0` delay) animates
  first, column 0 has the largest delay (`3-0=0.15`, i.e. 0.05×3). This
  creates the cascading, ripple-like visual effect where each bit column's
  gates light up slightly after the previous one — visually representing
  the carry **rippling** through the adder, matching the real hardware behavior.

Each column computes a series of phase values for different animation stages:

```javascript
const pW1   = colPhase(i, 0.00, 0.15);  // wires from inputs to xor1/and1
const pG1   = colPhase(i, 0.13, 0.23);  // xor1 + and1 gates drawn
const pW2   = colPhase(i, 0.21, 0.35);  // wires to xor2/and2 (+ cin routing)
const pG2   = colPhase(i, 0.33, 0.43);  // xor2 + and2 gates drawn
const pW3   = colPhase(i, 0.41, 0.53);  // wires to OR gate
const pG3   = colPhase(i, 0.51, 0.61);  // OR gate drawn
const pCout = colPhase(i, 0.59, 0.68);  // Cout wire to next column
const pSum  = colPhase(i, 0.63, 0.76);  // wire from xor2 down to result circle
const pFlip = colPhase(i, 0.74, 0.86);  // result circle "flips" to reveal value
```

### 5.5 Wire-drawing primitives

Three helper functions draw animated lines that "grow" as their `progress`
argument increases from 0 to 1:

```javascript
function vwire(x, y1, y2, color, progress) {
    if (progress <= 0) return;
    setWire(color);
    ctx.beginPath();
    ctx.moveTo(x, y1);
    ctx.lineTo(x, y1 + (y2 - y1) * progress); // partial line based on progress
    ctx.stroke();
}
```

- `vwire` — vertical wire
- `hwire` — horizontal wire
- `lwire` — "L-shaped" wire with a vertical segment, then horizontal, then
  vertical again (or similar), used for diagonal-feeling connections like
  input bits feeding into gates that aren't directly above them. It computes
  three segment lengths (`s1`, `s2`, `s3`), sums them as `total`, and figures
  out how much of the total path has been "drawn" based on `progress`.

All wires use a neon glow effect:

```javascript
function setWire(color) {
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur  = 18;
    ctx.lineWidth   = 2.5;
}
```

`shadowBlur` is what creates the glowing/neon look — Canvas draws a blurred
copy of the shape in `shadowColor` behind the actual stroke.

### 5.6 Gate-drawing functions

`drawXOR`, `drawAND`, `drawOR` each draw a classic logic-gate symbol using
`quadraticCurveTo` (for the curved XOR/OR body) or `arc` (for the AND gate's
rounded front), label the gate with text, and respect an `alpha` parameter
for fade-in.

```javascript
function drawAND(cx, cy, gw, gh, alpha) {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    setGate();
    const bot = cy + gh * 0.5, lft = cx - gw * 0.5, rgt = cx + gw * 0.5;
    ctx.beginPath();
    ctx.moveTo(lft, bot);
    ctx.lineTo(rgt, bot);
    ctx.lineTo(rgt, cy);
    ctx.arc(cx, cy, gw * 0.5, 0, Math.PI, true); // the characteristic "D" shape
    ctx.lineTo(lft, bot);
    ctx.stroke();
    // ... label "AND"
}
```

### 5.7 Cin/Cout routing — the carry chain visualization

This is the most "logically important" part of the diagram. For columns
`i < 3` (i.e. all columns except the LSB, which has `cin = 0`), a **cyan**
wire (`C_CYAN`) is drawn carrying the carry signal from the *previous*
column's OR gate output into the *current* column's second XOR/AND inputs:

```javascript
if (i < 3) {
    const dipGap     = 14;
    const underAnd1Y = a1_bot + dipGap;
    vwire(cinEntryX, carryBusY,       a2_bot + dipGap, C_CYAN, pW2);
    hwire(cinEntryX, a2_bot + dipGap, a2_iRx,          C_CYAN, pW2);
    vwire(a2_iRx,    a2_bot + dipGap, a2_bot,          C_CYAN, pW2);
    vwire(cinEntryX, a2_bot + dipGap, underAnd1Y,      C_CYAN, pW2);
    hwire(cinEntryX, underAnd1Y,      x2_iRx,          C_CYAN, pW2);
    vwire(x2_iRx,    underAnd1Y,      xor2_wireBot,    C_CYAN, pW2);
}
```

And separately, the **Cout** wire (also cyan) is drawn going *up and to the
left* from the current column's OR gate to the next column's "cin entry point":

```javascript
if (i > 0 && pCout > 0) {
    const nextCinX = colXs[i - 1] + XOFF + GW * 0.7;
    vwire(orCX,  or_top,    carryBusY, C_CYAN, pCout);
    hwire(orCX,  carryBusY, nextCinX,  C_CYAN, pCout);
    drawText(..., 'Cout', C_CYAN, 'bold 10px', pCout * 0.8);
}
```

**Color coding matters for the interview:** green (`#00ff9c`) = main data
wires (a, b, sum); cyan/yellow (`#fffb00`) = carry signal wires (cin/cout).
This visually separates "data path" from "carry path", which is a standard
way digital logic diagrams are presented.

### 5.8 Result circles

```javascript
function drawResultCircle(cx, cy, value, isOne, alpha) {
    const pulse = isOne ? 24 + Math.sin(Date.now() * 0.004) * 10 : 6;
    ctx.strokeStyle = isOne ? C_GREEN : 'rgba(0,255,156,0.3)';
    ctx.shadowBlur  = isOne ? pulse : 6;
    // draws a circle with the sum bit value inside
}
```

If the sum bit is `1`, the circle glows brighter and **pulses** continuously
(via `Math.sin(Date.now() * 0.004)` — a time-based oscillation independent of
the animation `progress`). If `0`, it's dim and static. This gives an
"active wire" feel to bits that are logically `1`.

### 5.9 Final equation display

```javascript
const rP = phase(0.93, 1.00);
if (rP > 0) {
    const vA  = bitsA.reduce((acc, b, idx) => acc + (b << (3 - idx)), 0);
    const vB  = bitsB.reduce((acc, b, idx) => acc + (b << (3 - idx)), 0);
    const sum = vA + vB;
    if (sum > 15) {
        // draw overflow Cout circle (would only trigger if both inputs could exceed limits)
    }
    ctx.fillText(`${vA} + ${vB} = ${sum}`, ...);
}
```

`bitsA.reduce((acc, b, idx) => acc + (b << (3-idx)), 0)` converts the 4-bit
array back to a decimal integer: each bit `b` is shifted left by
`(3 - idx)` positions (so `bitsA[0]` — the MSB — gets shifted by 3, i.e.
multiplied by 8; `bitsA[3]` — the LSB — shifted by 0). This is standard
binary-to-decimal conversion via bit-shifting.

---

## 6. Audio System (Web Audio API)

All audio is **synthesized programmatically** — there are no audio files.
Every sound is built from oscillators (tones) and/or buffered white noise
(for clicks/crackle), shaped with gain envelopes and filters.

### 6.1 AudioContext & the autoplay policy

```javascript
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function withAudio(fn) {
    if (audioCtx.state === 'running') {
        fn();
    } else {
        audioCtx.resume().then(fn);
    }
}
```

Browsers (Chrome, Firefox, Safari, Edge) **block all audio** from playing
until the user interacts with the page (this is the **Web Audio Autoplay
Policy**, a security/UX feature to stop sites auto-blasting sound).
`AudioContext` starts in a `'suspended'` state.

`withAudio()` is a wrapper: if the context is already running, call the sound
function immediately; otherwise, call `audioCtx.resume()` (which **must** be
triggered from inside a real user gesture handler — click, tap, etc.) and
play the sound the moment the resume completes. This guarantees no sound is
silently dropped on the very first interaction.

To make the *very first* interaction reliable, there's also a one-time
"TAP TO START" overlay:

```javascript
audioEnableBtn.addEventListener('click', () => {
    audioCtx.resume().then(() => {
        audioOverlay.classList.add('hidden');
    });
});
```

This single click guarantees `audioCtx` is `'running'` before the user ever
touches a roller — eliminating any first-click audio delay.

### 6.2 Sound 1 — Detent click (roller scroll / arrow buttons)

```javascript
function playDetentClick() {
    withAudio(() => {
        const t       = audioCtx.currentTime;
        const bufSize = Math.floor(audioCtx.sampleRate * 0.018);
        const buf     = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
        const data    = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 7);
        }
        const src = audioCtx.createBufferSource();
        src.buffer = buf;

        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass'; bp.frequency.value = 2500; bp.Q.value = 1.6;

        const hp = audioCtx.createBiquadFilter();
        hp.type = 'highpass'; hp.frequency.value = 900;

        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.6, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.018);

        src.connect(bp); bp.connect(hp); hp.connect(gain);
        gain.connect(audioCtx.destination);
        src.start(t); src.stop(t + 0.02);
    });
}
```

**How this works:**
- An `AudioBuffer` is filled with **white noise** (`Math.random() * 2 - 1`
  gives values between -1 and 1).
- Each sample is multiplied by `Math.pow(1 - i/bufSize, 7)` — an envelope
  that starts at 1 and decays to 0 with a steep curve (power of 7), giving
  an instant "snap" attack with a very fast decay — like a mechanical
  click/detent.
- The noise passes through a **bandpass filter** (centred at 2500Hz, only
  letting frequencies near there through) and a **highpass filter** (cuts
  everything below 900Hz) — this shapes white noise (which contains *all*
  frequencies) into a bright, "plasticky tick" sound, similar to a phone's
  scroll-wheel/picker detent sound.
- A **gain envelope** also fades the volume out exponentially for a clean,
  click decay.

### 6.3 Sound 2 — Compute squeeze

```javascript
function playComputeSqueeze() {
    withAudio(() => {
        const t = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(200, t);
        osc.frequency.exponentialRampToValueAtTime(60, t + 0.18);
        // ... gain envelope
        // + a short noise "air" transient layered on top
    });
}
```

- A **sine oscillator** sweeps from 200Hz down to 60Hz over 0.18s
  (`exponentialRampToValueAtTime`) — a falling pitch gives the impression of
  something being "squeezed" or compressed.
- A short burst of low-band noise (~400Hz, bandpassed) is layered on top to
  add a soft "air" texture, like a pneumatic seal.
- Fires the instant COMPUTE is clicked.

### 6.4 Sound 3 — Wire hum (during gate animation)

```javascript
function playWireHum() {
    withAudio(() => {
        const t = audioCtx.currentTime;
        const end = t + 7.5;

        // Layer 1: electrical buzz — bandpassed white noise, 1.8kHz–4.5kHz
        // Layer 2: rising sawtooth tone, 60Hz → 180Hz (low-passed)
        // Layer 3: 5 short "crackle" noise bursts at fixed timestamps
        //          (0.4s, 1.2s, 2.1s, 3.3s, 4.8s)
    });
}
```

Three layered sounds combine to create an "electrical circuit powering up"
atmosphere, lasting the full 7.5-second animation:
1. **Buzz** — continuous high-frequency noise, simulating current flow
2. **Rising tone** — a sawtooth wave climbing in pitch, simulating a charging
   circuit/transformer
3. **Crackles** — brief noise pops at specific times, simulating wire
   connections "snapping" into place

This is called both when the gate animation first starts (`startGateAnimation`)
and when **REPLAY** is clicked.

### 6.5 Sound 4 — Result connect (per-bit)

```javascript
function playResultConnect(delaySec) {
    withAudio(() => {
        const t = audioCtx.currentTime + (delaySec || 0);
        const o = audioCtx.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(880, t);
        o.frequency.exponentialRampToValueAtTime(440, t + 0.25);
        // ... gain envelope
    });
}
```

- A descending sine tone (880Hz → 440Hz, i.e. one octave down — A5 to A4)
  plays whenever a result bit's wire visually reaches its result circle
  **and that bit is `1`**.
- `delaySec` staggers the sound per column (`i * 0.08`) so that if multiple
  bits become `1` close together, they don't all play at the exact same
  instant (avoiding a jarring chord/clash).
- Triggered via a per-bit flag array:

```javascript
let resultSoundFiredPerBit = [false, false, false, false];
// ...
if (revealed && isOne && pSum >= 0.97 && !resultSoundFiredPerBit[i]) {
    resultSoundFiredPerBit[i] = true;
    playResultConnect(i * 0.08);
}
```

The `pSum >= 0.97` condition ensures the sound fires right as the wire
visually *touches* the result circle, not earlier — keeping audio and
visuals in sync.

---

## 7. State Management & Reset/Replay

- `resetBtn` → `location.reload()` — simplest possible reset, reloads the
  whole page back to initial state.
- `replayBtn` → resets `animStart = null` and `resultSoundFiredPerBit`,
  cancels any in-flight animation frame, replays `playWireHum()`, and
  restarts `animateTick` — re-running the *same* gate animation with the
  *same* bit values (since `globalBitsA`/`globalBitsB`/`globalPositions`
  are untouched), without needing to redo the roller/compute steps.

---

## 8. Likely Interviewer Questions & Answers

### Conceptual / Digital Logic

**Q: What is a Ripple Carry Adder, and what's its main drawback?**
A: It's a chain of full adders where each one's carry-out feeds the next
one's carry-in. The drawback is propagation delay — the carry has to
"ripple" through every stage sequentially before the final sum/carry is
correct, so an N-bit RCA's worst-case delay grows linearly with N. (This is
why faster designs like carry-lookahead adders exist.) My visualization's
staggered `colPhase` delays are actually a nice visual metaphor for this
real ripple delay.

**Q: Why does your loop go from `i=3` to `i=0` instead of `0` to `3`?**
A: Because `bitsA[0]` is the MSB and `bitsA[3]` is the LSB (from
`toString(2).padStart(4,'0')`), and addition must start from the LSB since
that's where the first carry can originate — exactly like adding numbers by
hand starting from the rightmost (ones) digit.

**Q: Why two XOR and two AND gates, plus one OR gate, per bit?**
A: That's the standard full-adder decomposition into two half adders:
- Half adder 1: `xor1 = a^b`, `and1 = a&b`
- Half adder 2: `xor2 (sum) = xor1^cin`, `and2 = xor1&cin`
- `cout = and1 | and2` (OR gate combines the two carry possibilities)

**Q: What happens if the sum overflows 4 bits (>15)?**
A: The code checks `if (sum > 15)` and draws an extra overflow "Cout" circle
to the left of column 0's gates. In practice, since both inputs are capped
at 0–7, the maximum possible sum is 14, so this branch is dead code in the
current input range — but it's there for correctness/extensibility if input
range were widened.

**Q: How would you extend this to an 8-bit adder?**
A: Change `MAX` constraints on rollers (or use a different input method for
larger numbers), make `bitsA`/`bitsB` 8-element arrays, loop `computeRCA`
from `i=7` to `i=0`, and add 4 more columns to the canvas layout (`colXs`
would need 8 entries, and the canvas width / gate spacing would need
adjusting). The core `computeRCA` logic itself doesn't change — it's already
written generically enough (just hardcoded to length 4 via `new Array(4)`
and the `for` loop bounds).

### Code / Implementation

**Q: Why use Canvas instead of SVG or DOM elements for the gates/wires?**
A: Canvas is efficient for frequent redraws of many shapes — every frame
(60fps via `requestAnimationFrame`) the entire scene is cleared
(`ctx.clearRect`) and redrawn based on `progress`. With SVG/DOM, you'd be
mutating many element attributes every frame, which is more expensive at
this density of moving elements (multiple wires, gates, glowing shadows,
pulsing circles).

**Q: Explain the `phase()` function.**
A: It's a linear interpolation/clamping helper:
`Math.max(0, Math.min(1, (progress - start) / (end - start)))`.
Given the overall animation `progress` (0 to 1), it returns 0 before `start`,
ramps linearly to 1 between `start` and `end`, and stays at 1 after `end`.
This lets each visual element have its own "animation window" within the
larger 7.5-second timeline.

**Q: What is `requestAnimationFrame` and why use it over `setInterval`?**
A: `requestAnimationFrame` schedules a callback to run before the browser's
next repaint, synced to the display's refresh rate (typically 60Hz). It's
more efficient than `setInterval` (which can drift, run when the tab is
hidden, or cause jank by not aligning with paint cycles) and automatically
pauses when the tab isn't visible, saving battery/CPU.

**Q: How are the binary digit positions on screen found for wire drawing?**
A: Via `document.createRange()` — by setting a `Range` to span a single
character within the binary text's text node and calling
`getBoundingClientRect()`, I get that character's exact pixel bounding box,
and use its centre point as the wire's starting coordinate.

**Q: Why is the Web Audio API used instead of `<audio>` tags / sound files?**
A: All sounds are short, simple, and proceduraly generated — synthesizing
them with oscillators and filtered noise avoids needing any audio asset
files, keeps the project a single self-contained HTML file, and allows
precise programmatic control over timing (e.g. syncing a sound to an exact
animation frame/progress value).

**Q: What's the browser's autoplay policy and how did you handle it?**
A: Browsers keep `AudioContext` in a `'suspended'` state until a real user
gesture (click/tap/key) calls `.resume()`. I handle it two ways: (1) a
`withAudio()` wrapper that resumes-then-plays on any sound call as a
fallback, and (2) a one-time "TAP TO START" overlay button whose click
handler resumes the context immediately, so by the time the user interacts
with the rollers, audio is already unlocked with zero delay.

**Q: How do you keep visuals and audio in sync (e.g. the result circle
sound)?**
A: By tying the sound trigger to the same `progress`-derived phase value
that drives the visual. The result-circle sound fires when `pSum >= 0.97`
— i.e. when the connecting wire's draw-progress is ~97% complete, which is
visually when the wire tip reaches the circle. A per-bit boolean array
(`resultSoundFiredPerBit`) prevents the sound from re-firing every frame
once triggered.

**Q: Why `Math.pow(1 - i/bufSize, 7)` for the click sound envelope?**
A: It's an amplitude envelope applied to white noise: at `i=0` the factor is
1 (full volume), and as `i` approaches `bufSize` it approaches 0. Raising to
the 7th power makes the curve drop off very steeply near the start — giving
a sharp "snap" attack and rapid decay rather than a linear fade, which
sounds more like a mechanical click than a soft swoosh.

**Q: What does `bp.Q.value` control on a BiquadFilter?**
A: `Q` (quality factor) controls how narrow/sharp the filter's frequency
response is. A higher `Q` on a bandpass filter means a narrower band of
frequencies passes through, producing a more "resonant"/tonal sound; a lower
`Q` lets a wider range through, sounding more like broadband noise.

### Design / Process

**Q: What was the hardest part to get right?**
A: Synchronizing the audio cues precisely with the visual animation phases —
since the entire animation is driven by a single `progress` value (0 to 1)
over 7.5 seconds, every sound trigger needed to be tied to the exact
`phase`/`colPhase` value that corresponds to the visual moment it represents
(e.g. the result-circle "connect" sound originally fired too early because
it was tied to `pFlip > 0` instead of `pSum >= 0.97`).

**Q: How would you test this for correctness?**
A: Since `computeRCA` is a pure function (no DOM/canvas dependencies), it
can be unit tested directly: feed in known bit arrays (e.g. `[0,1,1,1]` and
`[0,1,1,1]`), and assert the returned `sum` array and final `cout` match
expected full-adder truth-table outputs for all 16 possible input
combinations across all 4 columns with carry propagation.

**Q: What would you improve given more time?**
A: Responsive/mobile layout (currently fixed pixel widths assume desktop),
support for larger bit-widths (8/16-bit), a step-by-step "explain mode" that
pauses at each gate and shows the truth table values live, and replacing
`setTimeout`-based sequencing in the compute handler with a more robust
state-machine / Promise-chain for easier maintenance.

---

## 9. Quick Reference: Key Constants

| Constant | Value | Meaning |
|---|---|---|
| `MAX` (roller) | 8 | Roller digits range 0–7 |
| `digitHeight` | 130px | Height of each roller digit, used for scroll positioning |
| `DURATION` | 7500ms | Total gate animation length |
| `GW`, `GH` | 80, 52 | Gate width/height in pixels |
| `VGAP` | 85 | Vertical gap between stacked gates |
| `XOFF` | `GW * 0.9` = 72 | Horizontal offset of XOR/AND gates from column centre |
| `C_GREEN` | `#00ff9c` | Main data wire / gate color |
| `C_CYAN` | `#fffb00` | Carry (cin/cout) wire color *(note: hex is actually yellow, named "cyan" in code/comments)* |

---

*This README was generated to support an interview walkthrough of the
project. Every code excerpt above is taken directly from the project's
single `alu_visualizer.html` file.*
