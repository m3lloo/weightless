const masterPrompts = [
    "What is one thing you are holding onto that isn't yours to carry?",
    "If your tension had a shape and color, what would it look like?",
    "Write a letter to a version of you that didn't know better yet.",
    "Describe the 'Noisy' thoughts in your head right now.",
    "What would you say to your future self when things are lighter?",
    "Name three things you feel guilty about that are not your fault.",
    "What is a secret you are tired of keeping from yourself?",
    "What is the heaviest thing in your heart today?",
    "Describe the version of you that exists when no one is watching.",
    "Write down the words you’ve been waiting for someone else to say to you.",
    "If your fear was a person, what would you say to them to make them leave?",
    "What is one thing you are proud of yourself for, but haven't told anyone?",
    "What is a 'no' you should have said but didn't? Say it now.",
    "What part of your past are you still trying to apologize for?",
    "If you could forgive one person today, who would it be?",
    "Describe the feeling of being 'weightless.' What does it look like?",
    "Who is someone you miss, and what would you say to them right now?",
    "What is a habit you have that keeps you feeling heavy?",
    "Write about a time you felt truly understood."
];

let promptPool = [];
let session = { before: "", after: "", words: 0 };
let flowTimer;
const textarea = document.getElementById('journal-input');
const flowCheckbox = document.getElementById('flow-mode');

window.onload = () => { updateCounters(); renderHistory(); lucide.createIcons(); };

function getPrompt() {
    const display = document.getElementById('prompt-display');
    if (promptPool.length === 0) promptPool = [...masterPrompts];
    const randomIndex = Math.floor(Math.random() * promptPool.length);
    const selectedPrompt = promptPool[randomIndex];
    promptPool.splice(randomIndex, 1);

    display.style.opacity = 0;
    setTimeout(() => {
        display.innerText = selectedPrompt;
        display.style.opacity = 1;
    }, 300);
}

function showToast(msg) {
    const t = document.getElementById('toast');
    t.innerText = msg; t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3000);
}

function updateCounters() {
    fetch('/api/stats').then(res => res.json()).then(data => {
        document.getElementById('burn-count').innerText = data.total.toLocaleString();
    });
    const localWords = localStorage.getItem('personal_word_count') || 0;
    document.getElementById('local-count').innerText = localWords;
}

function setMood(type, val) {
    session[type] = val;
    if (type === 'before') transition(1, 2);
    else { transition(3, 4); displaySummary(); }
}

function transition(from, to) {
    document.getElementById(`step-${from}`).classList.remove('active');
    document.getElementById(`step-${to}`).classList.add('active');
    lucide.createIcons();
}

textarea.addEventListener('input', () => {
    if (flowCheckbox.checked) {
        textarea.style.filter = "blur(0px)";
        clearTimeout(flowTimer);
        flowTimer = setTimeout(() => { if (flowCheckbox.checked) textarea.style.filter = "blur(25px)"; }, 1200);
    }
});

function release(type) {
    const val = textarea.value.trim();
    if (val.split(/\s+/).filter(w => w.length > 0).length < 1) return showToast("Name the weight first.");

    session.words = val.split(/\s+/).length;
    textarea.classList.add(`${type}-anim`);

    fetch('/api/burn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: val, mood_before: session.before })
    })
        .then(res => res.json())
        .then(data => {
            document.getElementById('burn-count').innerText = data.total.toLocaleString();
            let history = JSON.parse(localStorage.getItem('weightless_history') || "[]");
            history.push({ time: new Date().getTime(), words: session.words });
            localStorage.setItem('weightless_history', JSON.stringify(history));
            let totalWords = parseInt(localStorage.getItem('personal_word_count') || 0);
            localStorage.setItem('personal_word_count', totalWords + session.words);
        });

    setTimeout(() => {
        textarea.value = ""; textarea.classList.remove(`${type}-anim`);
        textarea.style.filter = "none"; transition(2, 3);
    }, 1500);
}

function displaySummary() {
    const wordLabel = session.words === 1 ? "word" : "words";
    const weight = (session.words * 0.5).toFixed(1);
    document.getElementById('weight-display').innerHTML = `You released <strong>${session.words} ${wordLabel}</strong>.<br>That's <strong>${weight}mg</strong> gone.`;
    updateCounters();
    renderHistory();
}

function renderHistory() {
    const container = document.getElementById('calendar-dots');
    const history = JSON.parse(localStorage.getItem('weightless_history') || "[]");
    container.innerHTML = "";
    for (let i = 0; i < 28; i++) {
        const dot = document.createElement('div');
        dot.className = 'dot';
        if (history[i]) {
            dot.classList.add('active');
            if (i === history.length - 1) dot.classList.add('recent');
        }
        container.appendChild(dot);
    }
}

function clearHistory() { if (confirm("Reset journey?")) { localStorage.clear(); location.reload(); } }

window.addEventListener('keydown', (e) => {
    if (e.key === "Escape") { document.getElementById('panic-screen').style.display = 'flex'; setTimeout(() => location.reload(), 2000); }
});