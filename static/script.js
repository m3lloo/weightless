/* ═══════════════════════════════════════════════════
   WEIGHTLESS — script.js
   Features: breath pacer, particle fire/shred,
   Web Audio soundscape + release sounds,
   Claude reframe, echoes wall, gratitude mode,
   streak milestones
═══════════════════════════════════════════════════ */

// ─── State ────────────────────────────────────────
const masterPrompts = [
    "What is one thing you are holding onto that isn't yours to carry?",
    "If your tension had a shape and color, what would it look like?",
    "Write a letter to a version of you that didn't know better yet.",
    "Describe the noisy thoughts in your head right now.",
    "What would you say to your future self when things are lighter?",
    "Name three things you feel guilty about that are not your fault.",
    "What is a secret you are tired of keeping from yourself?",
    "What is the heaviest thing in your heart today?",
    "Describe the version of you that exists when no one is watching.",
    "Write down the words you've been waiting for someone else to say to you.",
    "If your fear was a person, what would you say to make them leave?",
    "What is one thing you are proud of yourself for, but haven't told anyone?",
    "What is a 'no' you should have said but didn't? Say it now.",
    "What part of your past are you still trying to apologize for?",
    "If you could forgive one person today, who would it be?",
    "Describe the feeling of weightless. What does it look like?",
    "Who is someone you miss, and what would you say to them right now?",
    "What is a habit that keeps you feeling heavy?",
    "Write about a time you felt truly understood.",
    "What would you say to your body today, if it could hear you?",
    "What does rest feel like — and when did you last have it?",
    "Finish this: I deserve to let go of…"
];

let promptPool = [];
let session = { before: "", after: "", words: 0, content: "" };
let flowTimer;
let soundEnabled = true;
let currentSoundscape = 'none';
let audioCtx = null;
let soundscapeNode = null;
let soundscapeGain = null;
let breathInterval = null;
let breathAnimFrame = null;

const textarea = document.getElementById('journal-input');
const flowCheckbox = document.getElementById('flow-mode');

// ─── Init ─────────────────────────────────────────
window.onload = () => {
    updateCounters();
    renderHistory();
    lucide.createIcons();
    checkMilestone(false);
};

// ─── Audio context (lazy init on first interaction) ───
function getAudioCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    return audioCtx;
}

// ─── Sound toggle ─────────────────────────────────
function toggleSound() {
    soundEnabled = !soundEnabled;
    const btn = document.getElementById('sound-toggle');
    btn.innerHTML = soundEnabled
        ? '<i data-lucide="volume-2"></i>'
        : '<i data-lucide="volume-x"></i>';
    lucide.createIcons();
    btn.classList.toggle('muted', !soundEnabled);
    if (!soundEnabled) stopSoundscape();
}

// ─── Mode select ──────────────────────────────────
function startMode(mode) {
    if (mode === 'release') {
        transition('step-0', 'step-breath');
        startBreath();
    } else {
        transition('step-0', 'step-gratitude');
        initGratitude();
    }
}

// ─── Breath pacer ─────────────────────────────────
function startBreath() {
    const ring = document.getElementById('breath-ring');
    const arc = document.getElementById('breath-arc');
    const label = document.getElementById('breath-label');
    const sub = document.getElementById('breath-sub');
    const circumference = 339.3;
    const phases = [
        { name: 'Inhale', sub: 'Breathe in slowly', dur: 4000, ring: 'expand', color: '#5aad3a' },
        { name: 'Hold', sub: 'Hold gently', dur: 4000, ring: 'hold', color: '#3d8a28' },
        { name: 'Exhale', sub: 'Release everything', dur: 6000, ring: 'exhale', color: '#2d6b1e' },
        { name: 'Rest', sub: 'A moment of stillness', dur: 2000, ring: '', color: '#1d4a12' }
    ];
    let phaseIdx = 0;
    let cycleCount = 0;
    let startTime = null;
    let running = true;
    let totalDone = 0;
    const totalCycles = 3;

    function runPhase() {
        if (!running) return;
        const phase = phases[phaseIdx];
        ring.className = 'breath-ring ' + phase.ring;
        label.innerText = phase.name;
        sub.innerText = phase.sub;
        arc.style.stroke = phase.color;
        startTime = performance.now();

        function tick(now) {
            if (!running) return;
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / phase.dur, 1);
            const offset = circumference * (1 - progress);
            arc.style.strokeDashoffset = offset;

            if (progress < 1) {
                breathAnimFrame = requestAnimationFrame(tick);
            } else {
                phaseIdx = (phaseIdx + 1) % phases.length;
                if (phaseIdx === 0) {
                    cycleCount++;
                    if (cycleCount >= totalCycles) {
                        running = false;
                        setTimeout(skipBreath, 600);
                        return;
                    }
                }
                breathAnimFrame = requestAnimationFrame(() => setTimeout(runPhase, 100));
            }
        }
        requestAnimationFrame(tick);
    }

    runPhase();
    window._stopBreath = () => { running = false; cancelAnimationFrame(breathAnimFrame); };
}

function skipBreath() {
    if (window._stopBreath) window._stopBreath();
    transition('step-breath', 'step-1');
}

// ─── Prompts ──────────────────────────────────────
function getPrompt() {
    const display = document.getElementById('prompt-display');
    if (promptPool.length === 0) promptPool = [...masterPrompts];
    const idx = Math.floor(Math.random() * promptPool.length);
    const selected = promptPool.splice(idx, 1)[0];
    display.style.opacity = 0;
    setTimeout(() => { display.innerText = selected; display.style.opacity = 1; }, 300);
}

// ─── Toast ────────────────────────────────────────
function showToast(msg) {
    const t = document.getElementById('toast');
    t.innerText = msg; t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3000);
}

// ─── Counters ─────────────────────────────────────
function updateCounters() {
    fetch('/api/stats')
        .then(r => r.json())
        .then(d => { document.getElementById('burn-count').innerText = d.total.toLocaleString(); })
        .catch(() => { });
    const lw = parseInt(localStorage.getItem('personal_word_count') || '0');
    const el = document.getElementById('local-count');
    if (el) el.innerText = lw.toLocaleString();
}

// ─── Step transitions ─────────────────────────────
function transition(fromId, toId) {
    const from = document.getElementById(fromId);
    const to = document.getElementById(toId);
    if (from) from.classList.remove('active');
    if (to) to.classList.add('active');
    lucide.createIcons();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ─── Mood ─────────────────────────────────────────
function setMood(type, val) {
    session[type] = val;
    if (type === 'before') {
        transition('step-1', 'step-2');
        if (soundEnabled) startSoundscapeForMood(val);
    } else {
        transition('step-3', 'step-4');
        displaySummary();
    }
}

// ─── Soundscape per mood ──────────────────────────
const moodSoundMap = { Heavy: 'drone', Sharp: 'none', Noisy: 'rain', Empty: 'none' };

function startSoundscapeForMood(mood) {
    const sc = moodSoundMap[mood] || 'none';
    if (sc !== 'none') {
        setSoundscape(sc);
        // update UI
        document.querySelectorAll('.sc-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.sc === sc);
        });
    }
}

// ─── Soundscape engine (Web Audio API) ───────────
function setSoundscape(type) {
    currentSoundscape = type;
    document.querySelectorAll('.sc-btn').forEach(b => b.classList.toggle('active', b.dataset.sc === type));
    stopSoundscape();
    if (type === 'none' || !soundEnabled) return;
    const ctx = getAudioCtx();
    soundscapeGain = ctx.createGain();
    soundscapeGain.gain.setValueAtTime(0, ctx.currentTime);
    soundscapeGain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 2);
    soundscapeGain.connect(ctx.destination);

    if (type === 'rain') {
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1);
        const source = ctx.createBufferSource();
        source.buffer = buffer; source.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass'; filter.frequency.value = 1200; filter.Q.value = 0.4;
        source.connect(filter); filter.connect(soundscapeGain);
        source.start();
        soundscapeNode = source;

    } else if (type === 'fire') {
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1);
        const source = ctx.createBufferSource();
        source.buffer = buffer; source.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass'; filter.frequency.value = 600;
        source.connect(filter); filter.connect(soundscapeGain);
        source.start();
        soundscapeNode = source;

    } else if (type === 'drone') {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        osc1.type = 'sine'; osc1.frequency.value = 55;
        osc2.type = 'sine'; osc2.frequency.value = 82.4;
        const merge = ctx.createGain(); merge.gain.value = 0.5;
        osc1.connect(merge); osc2.connect(merge); merge.connect(soundscapeGain);
        osc1.start(); osc2.start();
        soundscapeNode = { stop: () => { osc1.stop(); osc2.stop(); } };
    }
}

function stopSoundscape() {
    if (soundscapeNode) {
        try { soundscapeNode.stop(); } catch (e) { }
        soundscapeNode = null;
    }
    if (soundscapeGain) {
        try { soundscapeGain.disconnect(); } catch (e) { }
        soundscapeGain = null;
    }
}

// ─── Release sounds (one-shot) ────────────────────
function playReleaseSound(type) {
    if (!soundEnabled) return;
    const ctx = getAudioCtx();
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);
    gain.connect(ctx.destination);

    if (type === 'fire') {
        // crackle: short bursts of filtered noise
        for (let i = 0; i < 8; i++) {
            const bufSize = ctx.sampleRate * 0.08;
            const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
            const d = buf.getChannelData(0);
            for (let j = 0; j < bufSize; j++) d[j] = Math.random() * 2 - 1;
            const src = ctx.createBufferSource(); src.buffer = buf;
            const f = ctx.createBiquadFilter(); f.type = 'bandpass';
            f.frequency.value = 800 + Math.random() * 1200;
            const g = ctx.createGain(); g.gain.value = 0.15 + Math.random() * 0.2;
            src.connect(f); f.connect(g); g.connect(ctx.destination);
            src.start(ctx.currentTime + i * 0.09);
        }
    } else if (type === 'shred') {
        // paper tear: downward noise sweep
        const bufSize = ctx.sampleRate * 0.6;
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let j = 0; j < bufSize; j++) d[j] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource(); src.buffer = buf;
        const f = ctx.createBiquadFilter(); f.type = 'highpass';
        f.frequency.setValueAtTime(3000, ctx.currentTime);
        f.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.5);
        src.connect(f); f.connect(gain); gain.connect(ctx.destination);
        src.start();
    }
}

// ─── Flow mode ────────────────────────────────────
textarea.addEventListener('input', () => {
    if (flowCheckbox.checked) {
        textarea.style.filter = 'blur(0px)';
        clearTimeout(flowTimer);
        flowTimer = setTimeout(() => {
            if (flowCheckbox.checked) textarea.style.filter = 'blur(22px)';
        }, 1200);
    }
});
flowCheckbox.addEventListener('change', () => {
    if (!flowCheckbox.checked) { textarea.style.filter = 'none'; clearTimeout(flowTimer); }
});

// ─── Particle canvas fire/shred ───────────────────
const canvas = document.getElementById('particle-canvas');
const pctx = canvas.getContext('2d');
let particles = [];
let animating = false;

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class Particle {
    constructor(x, y, type) {
        this.x = x; this.y = y; this.type = type;
        this.life = 1;
        if (type === 'fire') {
            this.vx = (Math.random() - 0.5) * 3;
            this.vy = -(Math.random() * 4 + 2);
            this.size = Math.random() * 8 + 4;
            this.hue = Math.random() * 30 + 10;
        } else {
            this.vx = (Math.random() - 0.5) * 8;
            this.vy = Math.random() * 4 + 1;
            this.size = Math.random() * 4 + 2;
            this.rot = Math.random() * Math.PI * 2;
            this.rotV = (Math.random() - 0.5) * 0.3;
        }
    }
    update() {
        this.x += this.vx; this.y += this.vy;
        this.life -= this.type === 'fire' ? 0.018 : 0.022;
        if (this.type === 'fire') { this.vy -= 0.08; this.vx *= 0.98; }
        else { this.vy += 0.15; this.rot += this.rotV; }
    }
    draw(ctx) {
        ctx.save(); ctx.globalAlpha = Math.max(0, this.life);
        if (this.type === 'fire') {
            const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
            grad.addColorStop(0, `hsla(${this.hue + 40}, 100%, 90%, 1)`);
            grad.addColorStop(0.4, `hsla(${this.hue + 20}, 100%, 60%, 0.8)`);
            grad.addColorStop(1, `hsla(${this.hue}, 100%, 30%, 0)`);
            ctx.fillStyle = grad;
            ctx.beginPath(); ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.translate(this.x, this.y); ctx.rotate(this.rot);
            ctx.fillStyle = `rgba(200, 200, 200, ${this.life})`;
            ctx.fillRect(-this.size * 2, -this.size / 2, this.size * 4, this.size);
        }
        ctx.restore();
    }
}

function spawnParticles(type) {
    const ta = textarea.getBoundingClientRect();
    const cx = ta.left + ta.width / 2;
    const cy = ta.top + ta.height / 2;
    const count = type === 'fire' ? 180 : 120;
    for (let i = 0; i < count; i++) {
        const x = ta.left + Math.random() * ta.width;
        const y = ta.top + Math.random() * ta.height;
        particles.push(new Particle(x, y, type));
    }
    canvas.classList.add('active');
    if (!animating) animateParticles();
}

function animateParticles() {
    animating = true;
    pctx.clearRect(0, 0, canvas.width, canvas.height);
    particles = particles.filter(p => p.life > 0);
    particles.forEach(p => { p.update(); p.draw(pctx); });
    if (particles.length > 0) requestAnimationFrame(animateParticles);
    else { animating = false; canvas.classList.remove('active'); }
}

// ─── Release ──────────────────────────────────────
function release(type) {
    const val = textarea.value.trim();
    const wordCount = val.split(/\s+/).filter(w => w.length > 0).length;
    if (wordCount < 1) { showToast('Name the weight first.'); return; }

    session.words = wordCount;
    session.content = val;

    playReleaseSound(type);
    spawnParticles(type);
    textarea.classList.add(`${type}-anim`);
    stopSoundscape();

    fetch('/api/burn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: val, mood_before: session.before })
    })
        .then(r => r.json())
        .then(d => {
            document.getElementById('burn-count').innerText = d.total.toLocaleString();
            saveLocal();
        })
        .catch(() => saveLocal());

    setTimeout(() => {
        textarea.value = '';
        textarea.classList.remove(`${type}-anim`);
        textarea.style.filter = 'none';
        clearTimeout(flowTimer);
        // Go to reframe step
        transition('step-2', 'step-reframe');
        fetchReframe(val, session.before);
    }, 1400);
}

function saveLocal() {
    let history = JSON.parse(localStorage.getItem('weightless_history') || '[]');
    history.push({ time: Date.now(), words: session.words });
    localStorage.setItem('weightless_history', JSON.stringify(history));
    let total = parseInt(localStorage.getItem('personal_word_count') || '0');
    localStorage.setItem('personal_word_count', total + session.words);
    checkMilestone(true);
}

// ─── Claude reframe ───────────────────────────────
function fetchReframe(content, mood) {
    const loadingEl = document.getElementById('reframe-loading');
    const textEl = document.getElementById('reframe-text');
    loadingEl.style.display = 'flex';
    textEl.style.display = 'none';

    fetch('/api/reframe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, mood_before: mood })
    })
        .then(r => r.json())
        .then(d => {
            loadingEl.style.display = 'none';
            textEl.style.display = 'block';
            textEl.innerText = d.reframe || 'You showed up today. That\'s enough.';
        })
        .catch(() => {
            loadingEl.style.display = 'none';
            textEl.style.display = 'block';
            textEl.innerText = 'You showed up today. That\'s enough.';
        });
}

// ─── Mood after ───────────────────────────────────
function displaySummary() {
    const wordLabel = session.words === 1 ? 'word' : 'words';
    const weight = (session.words * 0.5).toFixed(1);
    document.getElementById('weight-display').innerHTML =
        `You released <strong>${session.words} ${wordLabel}</strong>.<br>That's <strong>${weight} mg</strong> you no longer carry.`;
    updateCounters();
    renderHistory();
}

// ─── History / dots ───────────────────────────────
function renderHistory() {
    const container = document.getElementById('calendar-dots');
    if (!container) return;
    const history = JSON.parse(localStorage.getItem('weightless_history') || '[]');
    container.innerHTML = '';
    for (let i = 0; i < 35; i++) {
        const dot = document.createElement('div');
        dot.className = 'dot';
        if (i < history.length) {
            dot.classList.add('active');
            if (i === history.length - 1) dot.classList.add('recent');
        }
        container.appendChild(dot);
    }
}

function clearHistory() {
    if (confirm('This will erase your journey record. Continue?')) {
        localStorage.clear(); location.reload();
    }
}

// ─── Streak milestones ────────────────────────────
const milestones = [
    { sessions: 1, msg: 'Your first release. Something began today.' },
    { sessions: 3, msg: 'Three sessions. You keep coming back.' },
    { sessions: 7, msg: 'Seven sessions. A week of showing up.' },
    { sessions: 14, msg: 'Fourteen sessions. This is a practice now.' },
    {
        sessions: 21, msg: 'Twenty-one sessions. You\'ve built something real.'
    },
    { sessions: 30, msg: 'Thirty sessions. You are the proof it works.' },
];

function checkMilestone(announce) {
    const history = JSON.parse(localStorage.getItem('weightless_history') || '[]');
    const count = history.length;
    const reached = localStorage.getItem('milestone_reached') || '0';
    const milestone = milestones.find(m => m.sessions === count && count > parseInt(reached));
    if (milestone && announce) {
        localStorage.setItem('milestone_reached', count);
        showMilestoneBanner(milestone.msg);
    }
}

function showMilestoneBanner(msg) {
    const banner = document.getElementById('milestone-banner');
    banner.innerText = msg;
    banner.classList.add('show');
    setTimeout(() => banner.classList.remove('show'), 5000);
}

// ─── Gratitude mode ───────────────────────────────
const gratValues = ['', '', ''];

function initGratitude() {
    for (let i = 0; i < 3; i++) {
        const input = document.getElementById(`grat-${i}`);
        input.value = '';
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') handleGratInput(i);
        });
        input.addEventListener('blur', () => handleGratInput(i));
    }
    document.getElementById('grat-0').focus();
}

function handleGratInput(idx) {
    const input = document.getElementById(`grat-${idx}`);
    const val = input.value.trim();
    if (!val) return;
    gratValues[idx] = val;
    const row = document.getElementById(`grat-row-${idx}`);
    row.classList.add('done');
    input.disabled = true;

    if (idx < 2) {
        const nextRow = document.getElementById(`grat-row-${idx + 1}`);
        const nextInput = document.getElementById(`grat-${idx + 1}`);
        nextRow.classList.remove('locked');
        nextInput.disabled = false;
        setTimeout(() => nextInput.focus(), 100);
    }

    if (idx === 2) {
        setTimeout(() => {
            document.getElementById('grat-complete').style.display = 'block';
        }, 400);
    }
}

function completeGratitude() {
    const btn = document.getElementById('grat-hold-btn');
    btn.disabled = true;

    // Play gentle sound
    if (soundEnabled) {
        const ctx = getAudioCtx();
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine'; osc.frequency.value = 528;
        g.gain.setValueAtTime(0, ctx.currentTime);
        g.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.3);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(); osc.stop(ctx.currentTime + 2);
    }

    transition('step-gratitude', 'step-gratitude-done');

    const summary = document.getElementById('grat-summary');
    summary.innerHTML = gratValues.map((v, i) => `
        <div class="grat-summary-item">
            <span class="grat-summary-num">0${i + 1}</span>
            <span>${v}</span>
        </div>
    `).join('');

    // Save to history
    let history = JSON.parse(localStorage.getItem('weightless_history') || '[]');
    history.push({ time: Date.now(), words: 3, type: 'gratitude' });
    localStorage.setItem('weightless_history', JSON.stringify(history));
    checkMilestone(true);
    renderHistory();
}

// ─── Echoes wall ──────────────────────────────────
function openEchoes() {
    const overlay = document.getElementById('echoes-overlay');
    overlay.classList.add('open');
    loadEchoes();
}

function closeEchoes() {
    document.getElementById('echoes-overlay').classList.remove('open');
}

function loadEchoes() {
    const feed = document.getElementById('echoes-feed');
    feed.innerHTML = '<div class="echoes-loading">Loading echoes…</div>';
    fetch('/api/echoes')
        .then(r => r.json())
        .then(d => {
            if (!d.echoes || d.echoes.length === 0) {
                feed.innerHTML = '<div class="echoes-loading">No echoes yet. Be the first to release.</div>';
                return;
            }
            feed.innerHTML = '';
            d.echoes.forEach((echo, i) => {
                const el = document.createElement('div');
                el.className = 'echo-item';
                el.style.animationDelay = (i * 0.06) + 's';
                const moodColor = { Heavy: '#4a6a8a', Sharp: '#8a6a4a', Noisy: '#6a4a8a', Empty: '#4a8a6a' };
                const color = moodColor[echo.mood] || '#4a4a4a';
                el.innerHTML = `
                    <div>${echo.fragment}</div>
                    <div class="echo-meta">
                        <span class="echo-mood-dot" style="background:${color}"></span>
                        ${echo.mood ? echo.mood.toLowerCase() : 'released'}
                        &nbsp;·&nbsp; ${echo.words} words
                    </div>
                `;
                feed.appendChild(el);
            });
        })
        .catch(() => {
            feed.innerHTML = '<div class="echoes-loading">Could not load echoes.</div>';
        });
}

// ─── Panic key ────────────────────────────────────
window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        stopSoundscape();
        const ps = document.getElementById('panic-screen');
        ps.style.display = 'flex';
        setTimeout(() => location.reload(), 2500);
    }
});

// Close echoes on backdrop click
document.getElementById('echoes-overlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('echoes-overlay')) closeEchoes();
});