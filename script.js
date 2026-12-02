const yesBtn = document.getElementById("yes");
const noBtn = document.getElementById("no");

let yesScale = 1;
const YES_GROW = 0.12;   // o kolik se "Ano" zvětší při každém pokusu
const YES_MAX = 2.2;     // maximální zvětšení
const HOP_MIN = 120;     // minimální skok "Ne" v px
const HOP_MAX = 260;     // maximální skok "Ne" v px
const EDGE = 12;         // odstup od okraje obrazovky

// Pořadí kroků po kliknutí na "Ano" (pro ukazatel postupu a Zpět)
const FLOW = ["step-places", "step-dates", "step-excite", "step-pace", "step-quiz", "step-wish", "step-final"];

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let currentStep = "step-question";
let switching = false;

// Přechod mezi kroky: starý odjede, nový přijede (vpřed zprava, zpět zleva) + přelet letadla
function showStep(id) {
  if (switching || id === currentStep) return;
  const from = document.getElementById(currentStep);
  const to = document.getElementById(id);
  const fi = FLOW.indexOf(currentStep);
  const ti = FLOW.indexOf(id);
  const back = fi >= 0 && ti >= 0 && ti < fi;
  const dir = back ? "back" : "forward";

  if (!back && !reduceMotion) flyPlane();
  switching = true;
  from.classList.add("leave-" + dir);

  setTimeout(() => {
    from.classList.remove("active", "leave-forward", "leave-back", "enter-forward", "enter-back");
    to.classList.remove("enter-forward", "enter-back");
    to.classList.add("active", "enter-" + dir);
    currentStep = id;
    updateProgress(id);
    window.scrollTo(0, 0);
    switching = false;
  }, reduceMotion ? 0 : 260);
}

const flyover = document.createElement("div");
flyover.className = "flyover";
flyover.setAttribute("aria-hidden", "true");
flyover.textContent = "✈️";
document.body.appendChild(flyover);
function flyPlane() {
  flyover.classList.remove("go");
  void flyover.offsetWidth;
  flyover.classList.add("go");
}

function updateProgress(id) {
  const nav = document.getElementById("progress");
  const idx = FLOW.indexOf(id);
  nav.hidden = idx < 0;
  if (idx < 0) return;
  const last = FLOW.length - 1;
  const pct = (idx / last) * 100;
  document.getElementById("progress-fill").style.width = pct + "%";
  document.getElementById("progress-plane").style.left = pct + "%";
  document.getElementById("progress-count").textContent =
    idx === last ? "Přistáno! 🛬" : `Krok ${idx + 1} z ${last}`;
  // Zpět jen tam, kde dává smysl (ne na prvním výběru a ne na letence)
  document.getElementById("back-btn").style.visibility = idx > 0 && idx < last ? "visible" : "hidden";
}

document.getElementById("back-btn").addEventListener("click", () => {
  const idx = FLOW.indexOf(currentStep);
  if (idx > 0) showStep(FLOW[idx - 1]);
});

function overlaps(a, b, pad = 16) {
  return !(a.right + pad < b.left || a.left - pad > b.right ||
           a.bottom + pad < b.top || a.top - pad > b.bottom);
}

function hopNo() {
  const rect = noBtn.getBoundingClientRect();

  // Při prvním útěku přesuneme tlačítko přímo do <body> a přepneme na pevnou pozici.
  // (Karta má backdrop-filter, který by jinak posouval "fixed" souřadnice – tlačítko pak mizelo mimo obrazovku.)
  if (!noBtn.classList.contains("running")) {
    document.body.appendChild(noBtn);
    noBtn.style.left = rect.left + "px";
    noBtn.style.top = rect.top + "px";
    noBtn.classList.add("running");
    void noBtn.offsetWidth; // ať se první skok taky animuje
  }

  const w = rect.width;
  const h = rect.height;
  const maxX = window.innerWidth - w - EDGE;
  const maxY = window.innerHeight - h - EDGE;
  const yesRect = yesBtn.getBoundingClientRect();

  let x, y;
  for (let i = 0; i < 30; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = HOP_MIN + Math.random() * (HOP_MAX - HOP_MIN);
    x = Math.min(Math.max(rect.left + Math.cos(angle) * dist, EDGE), maxX);
    y = Math.min(Math.max(rect.top + Math.sin(angle) * dist, EDGE), maxY);

    const moved = Math.hypot(x - rect.left, y - rect.top);
    const candidate = { left: x, top: y, right: x + w, bottom: y + h };
    if (moved >= HOP_MIN * 0.8 && !overlaps(candidate, yesRect)) break;
  }

  noBtn.style.left = x + "px";
  noBtn.style.top = y + "px";

  yesScale = Math.min(yesScale + YES_GROW, YES_MAX);
  yesBtn.style.setProperty("--yes-scale", yesScale);
  showQuip();
}

// Hlášky, když se snaží kliknout na "Ne"
const NO_QUIPS = [
  "Tohle není písemka, tady se „Ne“ neuznává 😄",
  "Veni, vidi… a „Ne“? Caesar by nechápal 🏛️",
  "Pan inženýr spočítal, že tohle tlačítko nejde trefit. Exaktně 📐",
  "Za tohle by byla poznámka do žákovské! 📒",
  "Hannibal šel přes Alpy se slony. A ty nechceš ani letadlem? 🐘",
  "Takhle utíkají žáci, když se má zkoušet 🏃",
  "Pětka z rozhodování. Zkus to znovu 😜",
  "Řím nebyl postaven za den, ale tohle rozhodnutí zvládneš za vteřinu ⏱️",
  "„Ne“? To jako radši dozor o velké přestávce?",
  "Pompeje taky neutekly. Ani ty neutečeš 🌋",
  "Ani žák s nejlepší výmluvou by tohle nevymyslel 😂",
  "Technická zpráva pana inženýra: „Ne“ je mimo provoz 🔧",
];
let quipIdx = 0;
const quipEl = document.getElementById("no-quip");
function showQuip() {
  quipEl.textContent = NO_QUIPS[quipIdx % NO_QUIPS.length];
  quipIdx++;
  quipEl.classList.remove("pop");
  void quipEl.offsetWidth;
  quipEl.classList.add("pop");
}

// Myš: uteče, jakmile se kurzor přiblíží
noBtn.addEventListener("pointerenter", (e) => {
  if (e.pointerType === "mouse") hopNo();
});

// Dotyk / jakýkoli pokus o kliknutí: uteče a nic se nestane
noBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  hopNo();
});
// (skok už proběhl při pointerdown, tady jen zablokujeme samotné kliknutí)
noBtn.addEventListener("click", (e) => e.preventDefault());

yesBtn.addEventListener("click", () => {
  if (yesBtn.disabled) return;
  yesBtn.disabled = true;
  noBtn.hidden = true;
  quipEl.textContent = "Jupííí! 🎉";
  quipEl.classList.remove("pop");
  void quipEl.offsetWidth;
  quipEl.classList.add("pop");
  yesBtn.classList.add("celebrate");
  launchConfetti();
  setTimeout(() => showStep("step-places"), reduceMotion ? 300 : 1300);
});

// ---------- Krok 2: výběr míst ----------
const answers = { places: [] };
const placesGrid = document.getElementById("places-grid");
const placesNext = document.getElementById("places-next");

PLACES.forEach((p) => {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "place-card";
  card.setAttribute("aria-pressed", "false");
  card.innerHTML = `
    <span class="photo"><img src="${p.src}" alt="" loading="lazy"></span>
    <span class="pin" aria-hidden="true">📌</span>
    <span class="place-info"><strong>${p.name}</strong><small>${p.text}</small></span>`;
  card.addEventListener("click", () => {
    const on = card.getAttribute("aria-pressed") !== "true";
    card.setAttribute("aria-pressed", String(on));
    answers.places = on
      ? [...answers.places, p.name]
      : answers.places.filter((n) => n !== p.name);
    const n = answers.places.length;
    placesNext.disabled = n === 0;
    placesNext.textContent = n ? `Pokračovat (${n})` : "Pokračovat";
  });
  placesGrid.appendChild(card);
});

placesNext.addEventListener("click", () => showStep("step-dates"));

// ---------- Krok 3: výběr termínu (duben–červen 2027) ----------
const CAL_YEAR = 2027;
const CAL_MONTHS = [3, 4, 5]; // duben, květen, červen (0 = leden)
const MONTH_NAMES = ["leden", "únor", "březen", "duben", "květen", "červen",
  "červenec", "srpen", "září", "říjen", "listopad", "prosinec"];
const DAY_NAMES = ["ne", "po", "út", "st", "čt", "pá", "so"];

let calMonth = 0;          // index do CAL_MONTHS
let rangeStart = null;
let rangeEnd = null;
let hoverDay = null;

const calDays = document.getElementById("cal-days");
const calTitle = document.getElementById("cal-title");
const calPrev = document.getElementById("cal-prev");
const calNext = document.getElementById("cal-next");
const datesNext = document.getElementById("dates-next");

const sameDay = (a, b) => a && b && a.getTime() === b.getTime();
const fmtDate = (d) => `${DAY_NAMES[d.getDay()]} ${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}`;
const nightsBetween = (a, b) => Math.round((b - a) / 86400000);
function nightsLabel(n) {
  if (n === 1) return "1 noc";
  if (n >= 2 && n <= 4) return `${n} noci`;
  return `${n} nocí`;
}

function renderCalendar() {
  const month = CAL_MONTHS[calMonth];
  calTitle.textContent = `${MONTH_NAMES[month]} ${CAL_YEAR}`;
  calPrev.disabled = calMonth === 0;
  calNext.disabled = calMonth === CAL_MONTHS.length - 1;

  const first = new Date(CAL_YEAR, month, 1);
  const daysInMonth = new Date(CAL_YEAR, month + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7; // pondělí = 0

  calDays.innerHTML = "";
  for (let i = 0; i < offset; i++) calDays.appendChild(document.createElement("span"));

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(CAL_YEAR, month, day);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cal-day";
    btn.textContent = day;
    btn.dataTime = d.getTime();
    if (d.getDay() === 0 || d.getDay() === 6) btn.classList.add("weekend");
    btn.addEventListener("click", () => pickDay(d));
    btn.addEventListener("mouseenter", () => {
      if (rangeStart && !rangeEnd) { hoverDay = d; paintRange(); }
    });
    calDays.appendChild(btn);
  }
  // Doplnit prázdná místa na pevných 6 řádků (42 políček), ať kalendář neskáče
  for (let i = offset + daysInMonth; i < 42; i++) {
    const filler = document.createElement("span");
    filler.className = "cal-filler";
    calDays.appendChild(filler);
  }
  paintRange();
}

// Jen přebarví dny (nepřekresluje tlačítka, aby se neztrácely kliky)
function paintRange() {
  // náhled rozsahu při najetí myší (když je vybraný jen začátek)
  const previewEnd = rangeStart && !rangeEnd && hoverDay && hoverDay > rangeStart ? hoverDay : null;
  const end = rangeEnd || previewEnd;
  calDays.querySelectorAll(".cal-day").forEach((btn) => {
    const t = btn.dataTime;
    btn.classList.toggle("start", !!rangeStart && t === rangeStart.getTime());
    btn.classList.toggle("end", !!end && t === end.getTime());
    btn.classList.toggle("in-range", !!(rangeStart && end && t > rangeStart.getTime() && t < end.getTime()));
    btn.classList.toggle("preview", !!previewEnd);
  });
}

function pickDay(d) {
  if (!rangeStart || rangeEnd || d < rangeStart) {
    rangeStart = d;
    rangeEnd = null;
  } else {
    rangeEnd = d;
  }
  hoverDay = null;
  updateRangeInfo();
  paintRange();
}

function updateRangeInfo() {
  document.getElementById("date-from").textContent = rangeStart ? fmtDate(rangeStart) : "—";
  document.getElementById("date-to").textContent = rangeEnd ? fmtDate(rangeEnd) : "—";
  const len = document.getElementById("range-length");
  if (rangeStart && rangeEnd) {
    const n = nightsBetween(rangeStart, rangeEnd);
    len.textContent = n === 0
      ? "Jednodenní výlet? Pan inženýr hlásí: to je na Itálii málo! 😄"
      : `${n + 1} dní · ${nightsLabel(n)} v Itálii 🍝`;
  } else {
    len.innerHTML = "&nbsp;";
  }
  datesNext.disabled = !(rangeStart && rangeEnd);
  answers.dates = rangeStart && rangeEnd ? { from: rangeStart, to: rangeEnd } : null;
}

calDays.addEventListener("mouseleave", () => {
  if (hoverDay) { hoverDay = null; paintRange(); }
});
calPrev.addEventListener("click", () => { calMonth--; renderCalendar(); });
calNext.addEventListener("click", () => { calMonth++; renderCalendar(); });
renderCalendar();

datesNext.addEventListener("click", () => showStep("step-excite"));

// ---------- Krok 4: na co se těší ----------
const EXCITE = [
  { emoji: "🍕", label: "Jídlo" },
  { emoji: "🏖️", label: "Moře a pláže" },
  { emoji: "🏛️", label: "Dějepis naživo" },
  { emoji: "🍷", label: "Víno" },
  { emoji: "🛍️", label: "Nakupování" },
  { emoji: "🌅", label: "Západy slunce" },
  { emoji: "🛵", label: "Vespa po pobřeží" },
  { emoji: "🤫", label: "Týden bez žáků" },
];
answers.excite = [];
const exciteGrid = document.getElementById("excite-grid");
const exciteNext = document.getElementById("excite-next");

EXCITE.forEach((item) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "choice";
  b.setAttribute("aria-pressed", "false");
  b.innerHTML = `<span class="choice-emoji" aria-hidden="true">${item.emoji}</span><span>${item.label}</span>`;
  b.addEventListener("click", () => {
    const on = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", String(on));
    answers.excite = on
      ? [...answers.excite, item]
      : answers.excite.filter((x) => x !== item);
    exciteNext.disabled = answers.excite.length === 0;
  });
  exciteGrid.appendChild(b);
});
exciteNext.addEventListener("click", () => showStep("step-pace"));

// ---------- Krok 5: tempo ----------
const PACE = [
  { emoji: "😴", label: "Lehátko a kniha" },
  { emoji: "🍹", label: "Hlavně v klidu" },
  { emoji: "⚖️", label: "Napůl relax, napůl výlety" },
  { emoji: "🚌", label: "Jako školní výlet, jen bez dětí" },
  { emoji: "🏃‍♀️", label: "Chci vidět úplně všechno!" },
];
const paceInput = document.getElementById("pace");
function updatePace() {
  const p = PACE[paceInput.value];
  document.getElementById("pace-emoji").textContent = p.emoji;
  document.getElementById("pace-label").textContent = p.label;
  paceInput.style.setProperty("--fill", `${(paceInput.value / 4) * 100}%`);
  answers.pace = p;
}
paceInput.addEventListener("input", updatePace);
updatePace();
document.getElementById("pace-next").addEventListener("click", () => showStep("step-quiz"));

// ---------- Krok 6: dějepisný kvíz ----------
const QUIZ = [
  { q: "Kdy vybuchl Vesuv a zasypal Pompeje?",
    options: ["44 př. n. l.", "79 n. l.", "476 n. l."], correct: 1 },
  { q: "Kdo podle pověsti založil Řím?",
    options: ["Julius Caesar", "Hannibal", "Romulus"], correct: 2 },
  { q: "Ve kterém městě vládli Medicejové a rozkvetla renesance?",
    options: ["Florencie", "Benátky", "Neapol"], correct: 0 },
];
const QUIZ_RIGHT = [
  "Výborně, jednička! ⭐",
  "Správně! Pan inženýr je ohromen 📗",
  "Bez chyby, paní učitelko! 👏",
  "Jednička s hvězdičkou, jde se do žákovské ⭐",
  "Caesar by tleskal. Teda kdyby mohl 🏛️",
  "Přesně tak! Tohle by nezvládl ani premiant třídy 🤓",
  "Správně! Pan inženýr si to ověřil na kalkulačce 🧮",
  "Jako z učebnice. Vlastně líp 📚",
  "Bingo! Dějepis máš v malíčku ☝️",
  "Ano! Pochvala třídního učitele 🏅",
];
const QUIZ_WRONG = [
  "Au! Za tohle bys dala pětku 😄",
  "Ehm… tohle by v písemce prošlo jen s tahákem 📝",
  "Vedle! Pan inženýr zvedá obočí 🤨",
  "Kdyby to řekl žák, šel by k tabuli 😄",
  "Tohle by Caesar nerozdýchal 🏛️",
  "Hmm, to vypadá na doučování. Nejlíp přímo v Itálii 🇮🇹",
  "Nevadí, i Napoleon občas prohrál 🙃",
  "Pan inženýr to přepočítal a nevychází to 📐",
  "Tak tohle zůstane mezi námi. Do třídnice to nepíšu 🤫",
  "Skoro! Teda… vlastně vůbec 😅",
];

// Náhodná hláška z balíčku, která se neopakuje, dokud se nevystřídají všechny
function makePicker(list) {
  let bag = [];
  return () => {
    if (!bag.length) bag = [...list].sort(() => Math.random() - 0.5);
    return bag.pop();
  };
}
const pickRight = makePicker(QUIZ_RIGHT);
const pickWrong = makePicker(QUIZ_WRONG);
const quizEl = document.getElementById("quiz");
const quizNext = document.getElementById("quiz-next");
answers.quiz = Array(QUIZ.length).fill(null); // true/false za každou otázku

QUIZ.forEach((item, qi) => {
  const box = document.createElement("div");
  box.className = "quiz-q";
  box.innerHTML = `<p class="quiz-question"><span>${qi + 1}.</span> ${item.q}</p>
    <div class="quiz-options"></div><p class="quiz-feedback" aria-live="polite"></p>`;
  const opts = box.querySelector(".quiz-options");
  const fb = box.querySelector(".quiz-feedback");
  item.options.forEach((label, oi) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "quiz-option";
    b.textContent = label;
    b.addEventListener("click", () => {
      if (answers.quiz[qi] !== null) return; // odpovídá se jen jednou, jako v písemce
      const ok = oi === item.correct;
      answers.quiz[qi] = ok;
      b.classList.add(ok ? "right" : "wrong");
      opts.children[item.correct].classList.add("right");
      opts.querySelectorAll("button").forEach((x) => (x.disabled = true));
      fb.textContent = ok
        ? pickRight()
        : `${pickWrong()} Správně je ${item.options[item.correct]}.`;
      fb.className = "quiz-feedback " + (ok ? "ok" : "bad");
      updateGrade();
    });
    opts.appendChild(b);
  });
  quizEl.appendChild(box);
});

function quizGrade() {
  const right = answers.quiz.filter(Boolean).length;
  const g = [
    { n: 5, comment: "ale v Itálii se to doučíme 😅" },
    { n: 3, comment: "dobrý, ale chtělo by to víc 😉" },
    { n: 2, comment: "chvalitebně! 👍" },
    { n: 1, comment: "výborně, samé jedničky! ⭐" },
  ][right];
  return { ...g, text: `${g.n} – ${g.comment}` };
}

function updateGrade() {
  if (answers.quiz.includes(null)) return;
  const g = quizGrade();
  document.getElementById("quiz-grade").innerHTML =
    `<span class="grade-num">${g.n}</span><span class="grade-text">${g.comment}</span>`;
  quizNext.disabled = false;
}
quizNext.addEventListener("click", () => showStep("step-wish"));

// ---------- Krok 6: přání ----------
const wishInput = document.getElementById("wish");
const wishNext = document.getElementById("wish-next");
wishInput.addEventListener("input", () => {
  wishNext.textContent = wishInput.value.trim() ? "Pokračovat" : "Přeskočit";
});
wishNext.addEventListener("click", () => {
  answers.wish = wishInput.value.trim();
  fillTicket();
  updateCountdown();
  showStep("step-final");
  launchConfetti();
});

// ---------- Finále: letenka ----------
const PASSENGER = "Tereza Chovancová";

function fillTicket() {
  const n = nightsBetween(answers.dates.from, answers.dates.to);
  const short = (d) => `${DAY_NAMES[d.getDay()]} ${d.getDate()}. ${d.getMonth() + 1}.`;
  document.getElementById("t-passenger").textContent = PASSENGER;
  document.getElementById("t-from").textContent = short(answers.dates.from);
  document.getElementById("t-to").textContent = `${short(answers.dates.to)} (${n + 1} dní)`;
  document.getElementById("t-places").textContent = answers.places.join(" · ");
  document.getElementById("t-excite").textContent = answers.excite.map((x) => `${x.emoji} ${x.label}`).join("  ");
  document.getElementById("t-pace").textContent = `${answers.pace.emoji} ${answers.pace.label}`;
  document.getElementById("t-wish").textContent = answers.wish;
  document.getElementById("t-wish-row").hidden = !answers.wish;
  document.getElementById("t-grade").textContent = quizGrade().text;

  // 2D kód a číslo rezervace – náhodné, ale odvozené z odpovědí (stejné odpovědi = stejný kód)
  const rand = seededRandom(answerText());
  draw2DCode(document.getElementById("code2d"), rand);
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  document.getElementById("t-ref").textContent =
    Array.from({ length: 6 }, () => chars[Math.floor(rand() * chars.length)]).join("");
}

// Otáčení letenky
const ticketFlip = document.getElementById("ticket-flip");
function flipTicket() {
  const flipped = ticketFlip.classList.toggle("flipped");
  ticketFlip.querySelector(".ticket-front").setAttribute("aria-hidden", String(flipped));
  ticketFlip.querySelector(".ticket-back").setAttribute("aria-hidden", String(!flipped));
}
ticketFlip.addEventListener("click", flipTicket);
ticketFlip.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flipTicket(); }
});
document.getElementById("flip-btn").addEventListener("click", flipTicket);

// ---------- Odpočet do odletu ----------
function updateCountdown() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((answers.dates.from - today) / 86400000);
  let text;
  if (days > 4) text = `Do odletu zbývá ${days} dní ✈️`;
  else if (days >= 2) text = `Do odletu zbývají ${days} dny ✈️`;
  else if (days === 1) text = "Odlet je už zítra! ✈️";
  else if (days === 0) text = "Odlet je dnes! ✈️";
  else text = "Bon voyage! ✈️";
  document.getElementById("countdown").textContent = text;
}

// ---------- Uložení letenky jako obrázek ----------
const HTML2CANVAS_URL = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
let html2canvasLoading = null;
function loadHtml2canvas() {
  if (window.html2canvas) return Promise.resolve();
  if (!html2canvasLoading) {
    html2canvasLoading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = HTML2CANVAS_URL;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  return html2canvasLoading;
}

const saveBtn = document.getElementById("save-ticket");
const saveModal = document.getElementById("save-modal");
saveBtn.addEventListener("click", async () => {
  const label = saveBtn.textContent;
  saveBtn.disabled = true;
  saveBtn.textContent = "Tisknu letenku… 🖨️";
  const wasFlipped = ticketFlip.classList.contains("flipped");
  try {
    await loadHtml2canvas();
    if (wasFlipped) ticketFlip.classList.remove("flipped");
    ticketFlip.classList.add("capturing");
    const opts = { scale: 2, backgroundColor: null, useCORS: true };
    const front = await html2canvas(document.getElementById("ticket"), opts);
    ticketFlip.classList.add("capturing-back");
    const back = await html2canvas(ticketFlip.querySelector(".ticket-back"), opts);
    ticketFlip.classList.remove("capturing-back");

    // obě strany pod sebe do jednoho obrázku
    const gap = 40;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(front.width, back.width);
    canvas.height = front.height + gap + back.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(front, (canvas.width - front.width) / 2, 0);
    ctx.drawImage(back, (canvas.width - back.width) / 2, front.height + gap);
    const url = canvas.toDataURL("image/png");
    document.getElementById("save-img").src = url;
    document.getElementById("save-link").href = url;
    saveModal.hidden = false;
  } catch (err) {
    document.getElementById("send-status").textContent = "Letenku se nepovedlo uložit, zkus to prosím znovu.";
  } finally {
    ticketFlip.classList.remove("capturing", "capturing-back");
    if (wasFlipped) ticketFlip.classList.add("flipped");
    saveBtn.disabled = false;
    saveBtn.textContent = label;
  }
});
document.getElementById("save-close").addEventListener("click", () => (saveModal.hidden = true));
saveModal.addEventListener("click", (e) => { if (e.target === saveModal) saveModal.hidden = true; });

// ---------- „Vlastně si to rozmyslím…“ ----------
const RETHINK = [
  "Pozdě, letenka už je vytištěná 😄",
  "Pan inženýr to zamítl. Bez odvolání 📐",
  "Tohle tlačítko je jen na ozdobu, jako „Ne“ na začátku 😜",
];
let rethinkIdx = 0;
const rethinkBtn = document.getElementById("rethink");
rethinkBtn.addEventListener("click", () => {
  rethinkBtn.textContent = RETHINK[rethinkIdx % RETHINK.length];
  rethinkIdx++;
  rethinkBtn.classList.remove("shake");
  void rethinkBtn.offsetWidth;
  rethinkBtn.classList.add("shake");
});

function seededRandom(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

// Kreslí kód ve stylu QR: 3 rohové značky, časovací linky a náhodné moduly
function draw2DCode(svg, rand) {
  const N = 29;
  const grid = Array.from({ length: N }, () => Array(N).fill(null));

  const finder = (r0, c0) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r, cc = c0 + c;
        if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue;
        const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
        grid[rr][cc] = ring === 3 || ring <= 1; // vnější rám + střed, mezera mezi nimi
        if (r === -1 || c === -1 || r === 7 || c === 7) grid[rr][cc] = false; // okraj
      }
    }
  };
  finder(0, 0);
  finder(0, N - 7);
  finder(N - 7, 0);

  // malá zarovnávací značka vpravo dole
  for (let r = -2; r <= 2; r++)
    for (let c = -2; c <= 2; c++)
      grid[N - 7 + r][N - 7 + c] = Math.max(Math.abs(r), Math.abs(c)) !== 1;

  // časovací linky
  for (let i = 8; i < N - 8; i++) {
    if (grid[6][i] === null) grid[6][i] = i % 2 === 0;
    if (grid[i][6] === null) grid[i][6] = i % 2 === 0;
  }

  let rects = "";
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const on = grid[r][c] === null ? rand() < 0.5 : grid[r][c];
      if (on) rects += `<rect x="${c}" y="${r}" width="1.02" height="1.02"/>`;
    }
  }
  svg.setAttribute("viewBox", `-2 -2 ${N + 4} ${N + 4}`);
  svg.innerHTML = `<rect x="-2" y="-2" width="${N + 4}" height="${N + 4}" fill="#fff"/><g fill="#2b2420">${rects}</g>`;
}

function answerText() {
  return [
    "Jedu s tebou do Itálie! 🇮🇹",
    `Termín: ${fmtDate(answers.dates.from)} – ${fmtDate(answers.dates.to)}`,
    `Místa: ${answers.places.join(", ")}`,
    `Těším se na: ${answers.excite.map((x) => x.label).join(", ")}`,
    `Tempo: ${answers.pace.label}`,
    answers.wish ? `Musíme zažít: ${answers.wish}` : "",
    `Známka z dějepisného kvízu: ${quizGrade().n}`,
  ].filter(Boolean).join("\n");
}

// ---------- Odeslání odpovědi e-mailem (Web3Forms) ----------
// Klíč získáš zdarma na https://web3forms.com – zadáš svůj e-mail a klíč ti přijde poštou.
// Klíč není tajný (jen říká, na jaký e-mail se má zpráva poslat), takže může být tady.
const WEB3FORMS_KEY = "0e57fb5c-e235-4390-ae24-72cd312455f8";

const sendBtn = document.getElementById("send-answer");
sendBtn.addEventListener("click", async () => {
  const status = document.getElementById("send-status");

  // Bez klíče aspoň zkopírujeme text do schránky
  if (!WEB3FORMS_KEY) {
    try {
      await navigator.clipboard.writeText(answerText());
      status.textContent = "Zkopírováno – pošli to panu inženýrovi zprávou 😊";
    } catch {
      status.textContent = "Nepovedlo se zkopírovat.";
    }
    return;
  }

  sendBtn.disabled = true;
  sendBtn.textContent = "Odesílám… ✈️";
  status.textContent = "";
  try {
    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: WEB3FORMS_KEY,
        subject: `Itálie 2027 – odpověď od ${PASSENGER} ✈️`,
        from_name: "Pozvánka do Itálie",
        "Odpověď": answerText(),
        "Termín": `${fmtDate(answers.dates.from)} – ${fmtDate(answers.dates.to)}`,
        "Místa": answers.places.join(", "),
        "Těší se na": answers.excite.map((x) => x.label).join(", "),
        "Tempo": answers.pace.label,
        "Musíme zažít": answers.wish || "—",
        "Známka z kvízu": quizGrade().text,
      }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);
    sendBtn.textContent = "Odesláno ✓";
    status.textContent = "Doručeno! Pan inženýr už to ví 📬";
    launchConfetti();
  } catch (err) {
    sendBtn.disabled = false;
    sendBtn.textContent = "Zkusit znovu 📨";
    status.textContent = "Hmm, odeslání se nepovedlo. Zkus to prosím znovu za chvilku.";
  }
});

// ---------- Konfety ----------
function launchConfetti() {
  const canvas = document.getElementById("confetti");
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  ctx.scale(dpr, dpr);
  const colors = ["#1f8a4c", "#ffffff", "#d2373c", "#f4c542"];
  const pieces = Array.from({ length: 160 }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 120,
    y: innerHeight * 0.35,
    vx: (Math.random() - 0.5) * 14,
    vy: -Math.random() * 14 - 4,
    size: 6 + Math.random() * 6,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));
  const start = performance.now();
  function frame(now) {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    pieces.forEach((p) => {
      p.vy += 0.35;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = "rgba(0,0,0,0.15)";
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.strokeRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    });
    if (now - start < 4500) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  }
  requestAnimationFrame(frame);
}

// ---------- Pozadí: prolínání fotek z Itálie ----------
const SLIDE_MS = 7000;   // jak dlouho je každá fotka vidět
const FADE_MS = 2000;    // délka prolnutí (musí sedět s transition v style.css)
const slides = document.querySelectorAll(".bg-slide");
const placeEl = document.getElementById("place");
const order = PHOTOS.map((_, i) => i).sort(() => Math.random() - 0.5);
let slideIdx = 0;
let layer = 0;

function preload(photo) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = img.onerror = resolve;
    img.src = photo.src;
  });
}

async function nextSlide() {
  const photo = PHOTOS[order[slideIdx % order.length]];
  await preload(photo);
  const el = slides[layer];
  const old = slides[1 - layer];

  // Nová fotka: připravit neviditelně, pak ji nechat plynule vyjet NAD starou
  el.style.transition = "none";
  el.classList.remove("visible", "zoom");
  el.style.backgroundImage = `url("${photo.src}")`;
  void el.offsetWidth;
  el.style.transition = "";
  el.style.zIndex = 2;
  old.style.zIndex = 1;
  el.classList.add("visible", "zoom");

  // Stará fotka zůstane pod ní (a dál se přibližuje), dokud ji nová úplně nepřekryje
  setTimeout(() => {
    old.style.transition = "none";
    old.classList.remove("visible", "zoom");
  }, FADE_MS + 100);
  placeEl.style.opacity = 0;
  setTimeout(() => { placeEl.textContent = photo.place; placeEl.style.opacity = 1; }, 600);
  layer = 1 - layer;
  slideIdx++;
  // přednačíst další fotku na pozadí
  preload(PHOTOS[order[slideIdx % order.length]]);
  setTimeout(nextSlide, SLIDE_MS);
}
nextSlide();

// Seznam autorů fotek
const creditsList = document.getElementById("credits-list");
const credits = [
  ...PHOTOS,
  ...PLACES.filter((p) => p.credit).map((p) => ({ place: p.name, ...p.credit })),
];
credits.forEach((p) => {
  const li = document.createElement("li");
  li.innerHTML = `${p.place}: <a href="${p.page}" target="_blank" rel="noopener">${p.by}</a>, ${p.lic}`;
  creditsList.appendChild(li);
});
const creditsBox = document.getElementById("credits");
document.getElementById("credits-toggle").addEventListener("click", () => {
  creditsBox.hidden = !creditsBox.hidden;
});

// Když se změní velikost okna, vrátíme "Ne" do viditelné oblasti
window.addEventListener("resize", () => {
  if (!noBtn.classList.contains("running")) return;
  const r = noBtn.getBoundingClientRect();
  noBtn.style.left = Math.min(r.left, window.innerWidth - r.width - EDGE) + "px";
  noBtn.style.top = Math.min(r.top, window.innerHeight - r.height - EDGE) + "px";
});
