// The hero's interactive demo: a chessboard that plays itself while two players
// banter, plus a working copy of the extension's Voice card. Everything is
// simulated; no microphone is used.
(() => {
  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const timers = { board: null, widget: [] };

  // ---------- board ----------
  // Italian Game after 1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O
  const FEN = "r1bqk2r/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1";
  const FILES = "abcdefgh";
  const OPPONENT = "knight_owl";
  // Each beat plays one move (castling moves two pieces) and one line of chat.
  const SCRIPT = [
    { moves: ["e8g8", "h8f8"], who: "them", line: "Castling. Safe at last." },
    { moves: ["c1g5"], who: "you", line: "Not for long. Hi, bishop." },
    { moves: ["h7h6"], who: "them", line: "h6. Go away." },
    { moves: ["g5h4"], who: "you", line: "Backing off… for now." },
    { moves: ["c8g4"], who: "them", line: "Pinning your knight. How's that feel?" },
    { moves: ["b1d2"], who: "you", line: "Rude." },
  ];
  const BEAT_MS = 2600;

  const board = $("board");
  const bubbles = $("bubbles");
  const squares = {};
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = FILES[c] + (8 - r);
      const el = document.createElement("div");
      el.className = (r + c) % 2 ? "d" : "l";
      if (c === 0) el.insertAdjacentHTML("beforeend", `<span class="co rank">${8 - r}</span>`);
      if (r === 7) el.insertAdjacentHTML("beforeend", `<span class="co file">${FILES[c]}</span>`);
      squares[sq] = el;
      board.append(el);
    }
  }

  let pieces = [];
  const toRC = (sq) => ({ c: FILES.indexOf(sq[0]), r: 8 - +sq[1] });
  const place = (p) => { p.el.style.transform = `translate(${p.c * 100}%, ${p.r * 100}%)`; };
  const highlight = (sqs) => {
    Object.values(squares).forEach((el) => el.classList.remove("hi"));
    sqs.forEach((sq) => squares[sq].classList.add("hi"));
  };

  function setUpPosition() {
    pieces.forEach((p) => p.el.remove());
    pieces = [];
    FEN.split("/").forEach((row, r) => {
      let c = 0;
      for (const ch of row) {
        if (/\d/.test(ch)) { c += +ch; continue; }
        const el = document.createElement("div");
        el.className = "pc";
        el.innerHTML = `<img src="assets/pieces/${ch === ch.toUpperCase() ? "w" : "b"}${ch.toUpperCase()}.svg" alt="" draggable="false">`;
        const p = { r, c: c++, el };
        place(p);
        board.append(el);
        pieces.push(p);
      }
    });
    highlight(["g1", "f1"]);
  }

  let opponentTalking = false;
  function say(who, line) {
    opponentTalking = who === "them";
    const name = who === "them" ? OPPONENT : "you";
    bubbles.innerHTML = `<div class="bub ${who}"><span class="bub-av">${name[0]}</span><span>${line}</span><span class="bub-wave"><i></i><i></i><i></i><i></i></span></div>`;
    setSpeaking(opponentTalking);
  }

  let beat = 0;
  function playBeat() {
    if (beat === SCRIPT.length) {
      beat = 0;
      setUpPosition();
      bubbles.innerHTML = "";
      opponentTalking = false;
      setSpeaking(false);
      timers.board = setTimeout(playBeat, 1400);
      return;
    }
    const { moves, who, line } = SCRIPT[beat++];
    const lit = [];
    for (const mv of moves) {
      const from = toRC(mv.slice(0, 2)), to = toRC(mv.slice(2));
      const p = pieces.find((x) => x.r === from.r && x.c === from.c);
      p.r = to.r; p.c = to.c;
      place(p);
      lit.push(mv.slice(0, 2), mv.slice(2));
    }
    highlight(lit.slice(0, 2)); // for castling, light up the king's move like lichess does
    say(who, line);
    timers.board = setTimeout(playBeat, BEAT_MS);
  }

  // Only animate while the hero is on screen.
  function startBoard() { if (!timers.board) timers.board = setTimeout(playBeat, 700); }
  function stopBoard() { clearTimeout(timers.board); timers.board = null; }

  // ---------- hero grid ----------
  // Sizes the hairline grid to the board's squares and offsets it so its lines
  // run along the board's edges.
  const gridBg = $("heroBg");
  function layoutGrid() {
    const b = board.getBoundingClientRect(), g = gridBg.getBoundingClientRect();
    const cell = b.width / 8;
    gridBg.style.setProperty("--cell", `${cell}px`);
    gridBg.style.setProperty("--ox", `${(b.left - g.left) % cell}px`);
    gridBg.style.setProperty("--oy", `${(b.top - g.top) % cell}px`);
  }
  layoutGrid();
  // Re-run when the board resizes or moves (window resize, web fonts reflowing the copy).
  const ro = new ResizeObserver(layoutGrid);
  ro.observe(board);
  ro.observe(gridBg);
  document.fonts?.ready.then(layoutGrid);

  // ---------- widget ----------
  const svg = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const MIC = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>';
  const HEAD = '<path d="M4 16v-4a8 8 0 0 1 16 0v4"/><rect x="3" y="14" width="4" height="7" rx="1.5"/><rect x="17" y="14" width="4" height="7" rx="1.5"/>';
  const SLASH = '<path d="M3 3l18 18"/>';
  const ICON = { mic: svg(MIC), micOff: svg(MIC + SLASH), head: svg(HEAD), headOff: svg(HEAD + SLASH) };

  const card = $("w");
  const bars = [...$("wMeter").children];
  let s = { status: "idle", muted: false, deafened: false, collapsed: false };

  const later = (fn, ms) => timers.widget.push(setTimeout(fn, ms));
  const clearTimers = () => { timers.widget.forEach(clearTimeout); timers.widget = []; };

  function render() {
    const inCall = s.status !== "idle";
    const connected = s.status === "connected";
    card.classList.toggle("collapsed", s.collapsed);
    $("wDot").className = `w-dot ${connected ? "on" : inCall ? "wait" : ""}`;
    $("wTitle").textContent = s.collapsed && connected ? OPPONENT : "Voice";
    $("wChev").setAttribute("aria-label", s.collapsed ? "Expand" : "Collapse");
    $("wIdle").hidden = inCall;
    $("wActive").hidden = !inCall;

    $("wName").textContent = connected ? OPPONENT : `Waiting for ${OPPONENT}`;
    $("wStatus").textContent = connected ? "Connected" : "Lichess · #Xq7Lm2Pa";
    $("wAv").textContent = connected ? OPPONENT[0] : "…";

    $("wMute").setAttribute("aria-pressed", String(s.muted));
    $("wMute").innerHTML = `${s.muted ? ICON.micOff : ICON.mic}<span>${s.muted ? "Unmute" : "Mute"}</span>`;
    $("wDeaf").setAttribute("aria-pressed", String(s.deafened));
    $("wDeaf").innerHTML = `${s.deafened ? ICON.headOff : ICON.head}<span>${s.deafened ? "Undeafen" : "Deafen"}</span>`;
    $("wHeadMute").hidden = !inCall;
    $("wHeadMute").setAttribute("aria-pressed", String(s.muted));
    $("wHeadMute").setAttribute("aria-label", s.muted ? "Unmute" : "Mute");
    $("wHeadMute").innerHTML = s.muted ? ICON.micOff : ICON.mic;
    $("wMeterRow").classList.toggle("muted", s.muted);
    $("wMeterLabel").textContent = s.muted ? "Muted" : "";
    if (s.muted || !inCall) setMeter(0);
  }

  function setMeter(n) { bars.forEach((b, i) => b.classList.toggle("lit", i < n)); }
  // The speaking ring follows the opponent's chat bubbles on the board.
  function setSpeaking(on) { card.classList.toggle("speaking", on && s.status === "connected" && !s.deafened); }

  function micLoop() {
    if (s.status === "idle") return;
    if (!s.muted && !reduced) setMeter(Math.random() < .35 ? 0 : 1 + Math.floor(Math.random() * 4));
    later(micLoop, 140);
  }

  function join() {
    $("hint").classList.add("gone");
    clearTimers();
    s.status = "waiting";
    render();
    if (reduced) setMeter(3); else micLoop();
    later(() => { s.status = "connected"; render(); setSpeaking(opponentTalking); }, 1600);
  }
  function leave() {
    clearTimers();
    s = { ...s, status: "idle", muted: false, deafened: false };
    setSpeaking(false);
    render();
  }

  $("wJoin").addEventListener("click", join);
  $("wLeave").addEventListener("click", leave);
  const toggleMute = () => { s.muted = !s.muted; render(); };
  $("wMute").addEventListener("click", toggleMute);
  $("wHeadMute").addEventListener("click", (e) => { e.stopPropagation(); toggleMute(); });
  $("wDeaf").addEventListener("click", () => { s.deafened = !s.deafened; render(); setSpeaking(opponentTalking); });
  $("wChev").addEventListener("click", () => { s.collapsed = !s.collapsed; render(); });

  render();
  setUpPosition();
  if (reduced) {
    say("them", "Pinning your knight. How's that feel?");
  } else if ("IntersectionObserver" in window) {
    let inView = false;
    const sync = () => (inView && !document.hidden ? startBoard() : stopBoard());
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }).observe(board);
    document.addEventListener("visibilitychange", sync);
  } else {
    startBoard();
  }
})();
