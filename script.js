// ── AUDIO ─────────────────────────────────────────────────────────────────────

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

// Unlock helper — resumes context and fires a callback once ready.
// Every sound call goes through this so the very first interaction
// never silently drops even if the context was still suspended.
function withAudio(fn) {
    if (audioCtx.state === 'running') {
        fn();
    } else {
        audioCtx.resume().then(fn);
    }
}

// Audio enable overlay — single tap unlocks the AudioContext immediately
// so every subsequent sound (including the very first arrow click) plays instantly
const audioOverlay = document.getElementById('audioOverlay');
const audioEnableBtn = document.getElementById('audioEnableBtn');

audioEnableBtn.addEventListener('click', () => {
    audioCtx.resume().then(() => {
        audioOverlay.classList.add('hidden');
    });
});

// SOUND 1: Detent click — roller scroll + arrow buttons
function playDetentClick() {
    withAudio(() => {
        const t = audioCtx.currentTime;
        const bufSize = Math.floor(audioCtx.sampleRate * 0.018);
        const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 7);
        }
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 2500;
        bp.Q.value = 1.6;
        const hp = audioCtx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 900;
        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.6, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.018);
        src.connect(bp); bp.connect(hp); hp.connect(gain);
        gain.connect(audioCtx.destination);
        src.start(t);
        src.stop(t + 0.02);
    });
}

// SOUND 2: Compute squeeze — fires on button click
function playComputeSqueeze() {
    withAudio(() => {
        const t = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(200, t);
        osc.frequency.exponentialRampToValueAtTime(60, t + 0.18);
        const oscGain = audioCtx.createGain();
        oscGain.gain.setValueAtTime(0.0, t);
        oscGain.gain.linearRampToValueAtTime(0.22, t + 0.015);
        oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.20);
        osc.connect(oscGain);
        oscGain.connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.22);
        const bufSize = Math.floor(audioCtx.sampleRate * 0.03);
        const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 4);
        }
        const nSrc = audioCtx.createBufferSource();
        nSrc.buffer = buf;
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 400;
        bp.Q.value = 0.7;
        const nGain = audioCtx.createGain();
        nGain.gain.setValueAtTime(0.15, t);
        nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
        nSrc.connect(bp); bp.connect(nGain);
        nGain.connect(audioCtx.destination);
        nSrc.start(t);
        nSrc.stop(t + 0.032);
    });
}

// SOUND 3: Wiring-up sound — plays during gate/wire animation
function playWireHum() {
    withAudio(() => {
        const t = audioCtx.currentTime;
        const end = t + 7.5;

        // Layer 1: electrical buzz
        const buzzBufSize = Math.floor(audioCtx.sampleRate * 7.5);
        const buzzBuf = audioCtx.createBuffer(1, buzzBufSize, audioCtx.sampleRate);
        const buzzData = buzzBuf.getChannelData(0);
        for (let i = 0; i < buzzBufSize; i++) {
            buzzData[i] = Math.random() * 2 - 1;
        }
        const buzzSrc = audioCtx.createBufferSource();
        buzzSrc.buffer = buzzBuf;
        const buzzBP = audioCtx.createBiquadFilter();
        buzzBP.type = 'bandpass';
        buzzBP.frequency.value = 3000;
        buzzBP.Q.value = 2.5;
        const buzzHP = audioCtx.createBiquadFilter();
        buzzHP.type = 'highpass';
        buzzHP.frequency.value = 1800;
        const buzzGain = audioCtx.createGain();
        buzzGain.gain.setValueAtTime(0.0, t);
        buzzGain.gain.linearRampToValueAtTime(0.045, t + 0.6);
        buzzGain.gain.linearRampToValueAtTime(0.055, t + 3.5);
        buzzGain.gain.linearRampToValueAtTime(0.025, t + 6.5);
        buzzGain.gain.linearRampToValueAtTime(0.0, end);
        buzzSrc.connect(buzzBP); buzzBP.connect(buzzHP); buzzHP.connect(buzzGain);
        buzzGain.connect(audioCtx.destination);
        buzzSrc.start(t);
        buzzSrc.stop(end);

        // Layer 2: rising tone
        const tone = audioCtx.createOscillator();
        tone.type = 'sawtooth';
        tone.frequency.setValueAtTime(60, t);
        tone.frequency.linearRampToValueAtTime(180, t + 5.5);
        tone.frequency.linearRampToValueAtTime(140, end);
        const toneLP = audioCtx.createBiquadFilter();
        toneLP.type = 'lowpass';
        toneLP.frequency.value = 300;
        const toneGain = audioCtx.createGain();
        toneGain.gain.setValueAtTime(0.0, t);
        toneGain.gain.linearRampToValueAtTime(0.04, t + 0.8);
        toneGain.gain.linearRampToValueAtTime(0.04, t + 5.5);
        toneGain.gain.linearRampToValueAtTime(0.0, end);
        tone.connect(toneLP); toneLP.connect(toneGain);
        toneGain.connect(audioCtx.destination);
        tone.start(t);
        tone.stop(end);

        // Layer 3: crackle bursts — wire connections snapping in
        const crackleTimes = [0.4, 1.2, 2.1, 3.3, 4.8];
        crackleTimes.forEach((offset) => {
            const ct = t + offset;
            const cBufSize = Math.floor(audioCtx.sampleRate * 0.025);
            const cBuf = audioCtx.createBuffer(1, cBufSize, audioCtx.sampleRate);
            const cData = cBuf.getChannelData(0);
            for (let i = 0; i < cBufSize; i++) {
                cData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / cBufSize, 3);
            }
            const cSrc = audioCtx.createBufferSource();
            cSrc.buffer = cBuf;
            const cBP = audioCtx.createBiquadFilter();
            cBP.type = 'bandpass';
            cBP.frequency.value = 4500;
            cBP.Q.value = 1.2;
            const cGain = audioCtx.createGain();
            cGain.gain.setValueAtTime(0.12, ct);
            cGain.gain.exponentialRampToValueAtTime(0.001, ct + 0.025);
            cSrc.connect(cBP); cBP.connect(cGain);
            cGain.connect(audioCtx.destination);
            cSrc.start(ct);
            cSrc.stop(ct + 0.03);
        });
    });
}

// SOUND 4: Result connect — per bit that is 1, staggered by column
function playResultConnect(delaySec) {
    withAudio(() => {
        const t = audioCtx.currentTime + (delaySec || 0);
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.connect(g); g.connect(audioCtx.destination);
        o.type = 'sine';
        o.frequency.setValueAtTime(880, t);
        o.frequency.exponentialRampToValueAtTime(440, t + 0.25);
        g.gain.setValueAtTime(0.0, t);
        g.gain.linearRampToValueAtTime(0.10, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        o.start(t); o.stop(t + 0.30);
    });
}

// ── ROLLERS ───────────────────────────────────────────────────────────────────

function setupRoller(moduleId, trackId) {
    const mod = document.getElementById(moduleId);
    const track = document.getElementById(trackId);
    const up = mod.querySelector('.up');
    const down = mod.querySelector('.down');

    const digitHeight = 130;
    const MAX = 8;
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

    up.addEventListener('click', () => {
        value = (value - 1 + MAX) % MAX;
        updatePosition();
        playDetentClick();
    });

    down.addEventListener('click', () => {
        value = (value + 1) % MAX;
        updatePosition();
        playDetentClick();
    });

    mod.addEventListener('wheel', (e) => {
        e.preventDefault();
        value = e.deltaY < 0
            ? (value - 1 + MAX) % MAX
            : (value + 1) % MAX;
        updatePosition();
        playDetentClick();
    }, { passive: false });
}

setupRoller('rollerA', 'trackA');
setupRoller('rollerB', 'trackB');

// ── COMPUTE ───────────────────────────────────────────────────────────────────

const computeBtn = document.getElementById('computeBtn');
const operator = document.getElementById('operator');
const resetBtn = document.getElementById('resetBtn');
const replayBtn = document.getElementById('replayBtn');

computeBtn.addEventListener('click', () => {
    playComputeSqueeze();

    const rollerA = document.querySelector('#rollerA .roller-window');
    const rollerB = document.querySelector('#rollerB .roller-window');
    const binaryA = document.getElementById('binaryA');
    const binaryB = document.getElementById('binaryB');
    const trackA = document.getElementById('trackA');
    const trackB = document.getElementById('trackB');
    const arrows = document.querySelectorAll('.arrow');
    const labels = document.querySelectorAll('.label');
    const computeWrapper = document.querySelector('.compute-wrapper');

    const indexA = Math.abs(parseInt(trackA.style.transform.match(/-?\d+/)?.[0] || 0) / 130);
    const indexB = Math.abs(parseInt(trackB.style.transform.match(/-?\d+/)?.[0] || 0) / 130);
    const valueA = indexA % 8;
    const valueB = indexB % 8;

    binaryA.classList.remove('emerge', 'spread', 'center-down');
    binaryB.classList.remove('emerge', 'spread', 'center-down');
    void binaryA.offsetWidth;
    void binaryB.offsetWidth;

    binaryA.innerText = valueA.toString(2).padStart(4, '0');
    binaryB.innerText = valueB.toString(2).padStart(4, '0');

    rollerA.classList.add('squeezed');
    rollerB.classList.add('squeezed');
    operator.classList.add('active');

    setTimeout(() => {
        binaryA.classList.add('emerge');
        binaryB.classList.add('emerge');
    }, 200);

    setTimeout(() => {
        rollerA.classList.remove('squeezed');
        rollerB.classList.remove('squeezed');
        operator.classList.remove('active');
    }, 500);

    setTimeout(() => {
        rollerA.classList.add('fade-out');
        rollerB.classList.add('fade-out');
        operator.classList.add('fade-out');
        computeWrapper.classList.add('fade-out');
        arrows.forEach(a => a.classList.add('fade-out'));
        labels.forEach(l => l.classList.add('fade-out'));
    }, 1500);

    setTimeout(() => {
        binaryA.classList.add('spread', 'center-down');
        binaryB.classList.add('spread', 'center-down');
    }, 2200);

    setTimeout(() => {
        const bitsA = valueA.toString(2).padStart(4, '0').split('').map(Number);
        const bitsB = valueB.toString(2).padStart(4, '0').split('').map(Number);
        startGateAnimation(bitsA, bitsB, binaryA, binaryB);
        resetBtn.classList.add('visible');
        replayBtn.classList.add('visible');
    }, 3200);
});

resetBtn.addEventListener('click', () => { location.reload(); });

replayBtn.addEventListener('click', () => {
    animStart = null;
    resultSoundFiredPerBit = [false, false, false, false];
    if (animationId) cancelAnimationFrame(animationId);
    playWireHum();
    animationId = requestAnimationFrame(animateTick);
});

// ── CANVAS SETUP ──────────────────────────────────────────────────────────────

const canvas = document.getElementById('gateCanvas');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// ── COLOURS ───────────────────────────────────────────────────────────────────

const C_GREEN = '#00ff9c';
const C_CYAN = '#fffb00';

// ── WIRE HELPERS ──────────────────────────────────────────────────────────────

function setWire(color) {
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.lineWidth = 2.5;
}

function vwire(x, y1, y2, color, progress) {
    if (progress <= 0) return;
    setWire(color);
    ctx.beginPath();
    ctx.moveTo(x, y1);
    ctx.lineTo(x, y1 + (y2 - y1) * progress);
    ctx.stroke();
}

function hwire(x1, y, x2, color, progress) {
    if (progress <= 0) return;
    setWire(color);
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x1 + (x2 - x1) * progress, y);
    ctx.stroke();
}

function lwire(x1, y1, x2, y2, color, progress) {
    if (progress <= 0) return;
    const yKnee = y1 + (y2 - y1) * 0.5;
    const s1 = Math.abs(yKnee - y1);
    const s2 = Math.abs(x2 - x1);
    const s3 = Math.abs(y2 - yKnee);
    const total = s1 + s2 + s3;
    const drawn = total * progress;
    setWire(color);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    if (drawn <= s1) {
        ctx.lineTo(x1, y1 + (y2 < y1 ? -drawn : drawn));
    } else if (drawn <= s1 + s2) {
        ctx.lineTo(x1, yKnee);
        const hd = drawn - s1;
        ctx.lineTo(x1 + (x2 > x1 ? hd : -hd), yKnee);
    } else {
        ctx.lineTo(x1, yKnee);
        ctx.lineTo(x2, yKnee);
        const vd = drawn - s1 - s2;
        ctx.lineTo(x2, yKnee + (y2 > yKnee ? vd : -vd));
    }
    ctx.stroke();
}

// ── GATE DRAWING ──────────────────────────────────────────────────────────────

function setGate() {
    ctx.strokeStyle = C_GREEN;
    ctx.shadowColor = C_GREEN;
    ctx.shadowBlur = 20;
    ctx.lineWidth = 2.5;
}

function drawXOR(cx, cy, gw, gh, alpha) {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    setGate();
    const top = cy - gh * 0.5, bot = cy + gh * 0.5;
    const lft = cx - gw * 0.5, rgt = cx + gw * 0.5;
    ctx.beginPath();
    ctx.moveTo(lft, bot);
    ctx.quadraticCurveTo(cx - gw * 0.15, cy, cx, top);
    ctx.quadraticCurveTo(cx + gw * 0.15, cy, rgt, bot);
    ctx.quadraticCurveTo(cx, bot - gh * 0.2, lft, bot);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lft - gw * 0.06, bot + gh * 0.2);
    ctx.quadraticCurveTo(cx, bot + gh * 0.02, rgt + gw * 0.06, bot + gh * 0.2);
    ctx.stroke();
    ctx.fillStyle = C_GREEN; ctx.shadowBlur = 10;
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('XOR', cx, cy + gh * 0.2);
    ctx.globalAlpha = 1;
}

function drawAND(cx, cy, gw, gh, alpha) {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    setGate();
    const bot = cy + gh * 0.5, lft = cx - gw * 0.5, rgt = cx + gw * 0.5;
    ctx.beginPath();
    ctx.moveTo(lft, bot);
    ctx.lineTo(rgt, bot);
    ctx.lineTo(rgt, cy);
    ctx.arc(cx, cy, gw * 0.5, 0, Math.PI, true);
    ctx.lineTo(lft, bot);
    ctx.stroke();
    ctx.fillStyle = C_GREEN; ctx.shadowBlur = 10;
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('AND', cx, cy + gh * 0.25);
    ctx.globalAlpha = 1;
}

function drawOR(cx, cy, gw, gh, alpha) {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    setGate();
    const bot = cy + gh * 0.5, lft = cx - gw * 0.5, rgt = cx + gw * 0.5;
    ctx.beginPath();
    ctx.moveTo(lft, bot);
    ctx.quadraticCurveTo(cx - gw * 0.15, cy, cx, cy - gh * 0.5);
    ctx.quadraticCurveTo(cx + gw * 0.15, cy, rgt, bot);
    ctx.quadraticCurveTo(cx, bot - gh * 0.2, lft, bot);
    ctx.stroke();
    ctx.fillStyle = C_GREEN; ctx.shadowBlur = 10;
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('OR', cx, cy + gh * 0.2);
    ctx.globalAlpha = 1;
}

function drawResultCircle(cx, cy, value, isOne, alpha) {
    if (alpha <= 0) return;
    const pulse = isOne ? 24 + Math.sin(Date.now() * 0.004) * 10 : 6;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = isOne ? C_GREEN : 'rgba(0,255,156,0.3)';
    ctx.shadowColor = isOne ? C_GREEN : 'rgba(0,255,156,0.3)';
    ctx.shadowBlur = isOne ? pulse : 6;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = isOne ? C_GREEN : 'rgba(0,255,156,0.4)';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(value, cx, cy);
    ctx.globalAlpha = 1;
}

function drawText(x, y, text, color, size, alpha) {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = color === C_CYAN ? 28 : 8;
    ctx.font = (size || '11px') + ' monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.globalAlpha = 1;
}

// ── RIPPLE CARRY LOGIC ────────────────────────────────────────────────────────

function computeRCA(bitsA, bitsB) {
    let carry = 0;
    const result = new Array(4);
    for (let i = 3; i >= 0; i--) {
        const a = bitsA[i], b = bitsB[i], cin = carry;
        const xor1 = a ^ b, and1 = a & b;
        const xor2 = xor1 ^ cin, and2 = xor1 & cin;
        const or1 = and1 | and2;
        result[i] = { a, b, cin, xor1, and1, xor2, and2, or1, sum: xor2, cout: or1 };
        carry = or1;
    }
    return result;
}

let resultSoundFiredPerBit = [false, false, false, false];

function drawScene(bitsA, bitsB, progress, bitPositions) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const W = canvas.width, H = canvas.height;
    const rca = computeRCA(bitsA, bitsB);

    const GW = 80, GH = 52, VGAP = 85, XOFF = GW * 0.9;
    const margin = W * 0.1;
    const colXs = [0, 1, 2, 3].map(i => margin + (W - margin * 2) * (i / 3));

    const bitAY = bitPositions[0].ay;
    const bitBY = bitPositions[0].by;

    const xor1Y = bitAY - 160;
    const and1Y = xor1Y - VGAP;
    const xor2Y = and1Y - VGAP;
    const and2Y = xor2Y - VGAP;
    const orY = and2Y - VGAP;
    const resY = Math.max(orY - VGAP - 20, 60);

    const phase = (start, end) => Math.max(0, Math.min(1, (progress - start) / (end - start)));

    function colPhase(col, start, end) {
        const delay = (3 - col) * 0.05;
        return phase(start + delay, end + delay);
    }

    for (let i = 0; i < 4; i++) {
        const cx = colXs[i];
        const r = rca[i];
        const xorCX = cx - XOFF;
        const andCX = cx + XOFF;
        const orCX = cx;
        const aX = bitPositions[i].ax;
        const bX = bitPositions[i].bx;

        const a1_bot = and1Y + GH * 0.5;
        const a2_bot = and2Y + GH * 0.5;
        const a2_iRx = andCX + GW * 0.22;
        const x2_iRx = xorCX + GW * 0.2;
        const or_bot = orY + GH * 0.5;
        const or_top = orY - GH * 0.5;
        const or_iLx = orCX - GW * 0.2;
        const or_iRx = orCX + GW * 0.2;

        const xor1_wireBot = xor1Y + GH * 0.5 + GH * 0.2;
        const xor2_wireBot = xor2Y + GH * 0.5 + GH * 0.2;
        const x1_top = xor1Y - GH * 0.5;
        const x2_top = xor2Y - GH * 0.5;

        const cinEntryX = andCX + GW * 0.7;
        const carryBusY = or_top - 26;

        const pW1 = colPhase(i, 0.00, 0.15);
        const pG1 = colPhase(i, 0.13, 0.23);
        const pW2 = colPhase(i, 0.21, 0.35);
        const pG2 = colPhase(i, 0.33, 0.43);
        const pW3 = colPhase(i, 0.41, 0.53);
        const pG3 = colPhase(i, 0.51, 0.61);
        const pCout = colPhase(i, 0.59, 0.68);
        const pSum = colPhase(i, 0.63, 0.76);
        const pFlip = colPhase(i, 0.74, 0.86);

        lwire(aX, bitAY - 14, xorCX, xor1_wireBot, C_GREEN, pW1);
        lwire(aX, bitAY - 14, andCX, a1_bot, C_GREEN, pW1);
        lwire(bX, bitBY - 14, xorCX, xor1_wireBot, C_GREEN, pW1);
        lwire(bX, bitBY - 14, andCX, a1_bot, C_GREEN, pW1);

        drawXOR(xorCX, xor1Y, GW, GH, pG1);
        drawAND(andCX, and1Y, GW, GH, pG1);

        vwire(xorCX, x1_top, xor2_wireBot, C_GREEN, pW2);
        vwire(andCX, and1Y - GW * 0.5, a2_bot, C_GREEN, pW2);

        if (i < 3) {
            const dipGap = 14;
            const underAnd1Y = a1_bot + dipGap;
            vwire(cinEntryX, carryBusY, a2_bot + dipGap, C_CYAN, pW2);
            hwire(cinEntryX, a2_bot + dipGap, a2_iRx, C_CYAN, pW2);
            vwire(a2_iRx, a2_bot + dipGap, a2_bot, C_CYAN, pW2);
            vwire(cinEntryX, a2_bot + dipGap, underAnd1Y, C_CYAN, pW2);
            hwire(cinEntryX, underAnd1Y, x2_iRx, C_CYAN, pW2);
            vwire(x2_iRx, underAnd1Y, xor2_wireBot, C_CYAN, pW2);
        }

        drawXOR(xorCX, xor2Y, GW, GH, pG2);
        drawAND(andCX, and2Y, GW, GH, pG2);

        lwire(andCX, and1Y - GW * 0.5, or_iLx, or_bot, C_GREEN, pW3);
        lwire(andCX, and2Y - GW * 0.5, or_iRx, or_bot, C_GREEN, pW3);

        drawOR(orCX, orY, GW, GH, pG3);

        if (i > 0 && pCout > 0) {
            const nextCinX = colXs[i - 1] + XOFF + GW * 0.7;
            vwire(orCX, or_top, carryBusY, C_CYAN, pCout);
            hwire(orCX, carryBusY, nextCinX, C_CYAN, pCout);
            drawText(
                orCX - (orCX - nextCinX) * 0.5,
                carryBusY - 14,
                'Cout', C_CYAN, 'bold 10px', pCout * 0.8
            );
        }

        vwire(xorCX, x2_top, resY + 22, C_GREEN, pSum);

        if (pSum > 0.05) {
            let alpha = Math.min(1, pG2 * 3);
            const revealed = pFlip > 0;

            if (revealed && pFlip < 0.3) {
                alpha *= 0.3 + Math.abs(Math.sin(pFlip * 55)) * 0.7;
            }

            const displayVal = revealed ? r.sum : 0;
            const isOne = revealed && r.sum === 1;

            if (revealed && isOne && pSum >= 0.97 && !resultSoundFiredPerBit[i]) {
                resultSoundFiredPerBit[i] = true;
                playResultConnect(i * 0.08);
            }

            drawResultCircle(xorCX, resY, displayVal, isOne, alpha);
        }
    }

    const hP = phase(0.00, 0.10);
    drawText(W * 0.5, H * 0.04, '4-BIT RIPPLE CARRY ADDER', 'rgba(0,255,156,0.5)', 'bold 11px', hP);

    const rP = phase(0.93, 1.00);
    if (rP > 0) {
        const vA = bitsA.reduce((acc, b, idx) => acc + (b << (3 - idx)), 0);
        const vB = bitsB.reduce((acc, b, idx) => acc + (b << (3 - idx)), 0);
        const sum = vA + vB;

        if (sum > 15) {
            const overflowX = colXs[0] - XOFF - 60;
            drawResultCircle(overflowX, resY, 1, true, rP);
            drawText(overflowX, resY + 34, 'Cout', C_CYAN, 'bold 10px', rP * 0.8);
        }

        ctx.globalAlpha = rP;
        ctx.fillStyle = C_GREEN;
        ctx.shadowColor = C_GREEN;
        ctx.shadowBlur = 14;
        ctx.font = 'bold 15px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${vA} + ${vB} = ${sum}`, W * 0.5, H * 0.04 + 22);
        ctx.globalAlpha = 1;
    }
}

// ── ANIMATION LOOP ────────────────────────────────────────────────────────────

let animationId = null;
let animStart = null;
const DURATION = 7500;
let globalBitsA = null;
let globalBitsB = null;
let globalPositions = null;

function animateTick(timestamp) {
    if (!animStart) animStart = timestamp;
    const elapsed = timestamp - animStart;
    const progress = Math.min(1, elapsed / DURATION);
    drawScene(globalBitsA, globalBitsB, progress, globalPositions);
    animationId = requestAnimationFrame(animateTick);
}

function getBitPositions(binaryA, binaryB) {
    const positions = [];
    const range = document.createRange();
    for (let i = 0; i < 4; i++) {
        range.setStart(binaryA.firstChild, i);
        range.setEnd(binaryA.firstChild, i + 1);
        const rA = range.getBoundingClientRect();
        range.setStart(binaryB.firstChild, i);
        range.setEnd(binaryB.firstChild, i + 1);
        const rB = range.getBoundingClientRect();
        positions.push({
            ax: rA.left + rA.width / 2,
            ay: rA.top + rA.height / 2,
            bx: rB.left + rB.width / 2,
            by: rB.top + rB.height / 2
        });
    }
    return positions;
}

function startGateAnimation(bitsA, bitsB, binaryAEl, binaryBEl) {
    requestAnimationFrame(() => {
        const positions = getBitPositions(binaryAEl, binaryBEl);
        globalBitsA = bitsA;
        globalBitsB = bitsB;
        globalPositions = positions;
        animStart = null;
        resultSoundFiredPerBit = [false, false, false, false];

        if (animationId) cancelAnimationFrame(animationId);
        canvas.classList.add('visible');
        playWireHum();
        animationId = requestAnimationFrame(animateTick);
    });
}
