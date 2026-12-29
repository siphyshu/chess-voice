// Page behaviour outside the hero: static boards, the how-it-works
// illustrations, the share block and scroll-in motion.
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canObserve = "IntersectionObserver" in window;

  // ---------- static boards ----------
  // Same Italian Game position as the hero. data-board="b" shows it from black's side.
  const FEN = "r1bqk2r/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1";
  const at = [];
  FEN.split("/").forEach((row) => { for (const ch of row) /\d/.test(ch) ? at.push(...Array(+ch).fill("")) : at.push(ch); });
  document.querySelectorAll("[data-board]").forEach((el) => {
    const flip = el.dataset.board === "b";
    let html = "";
    for (let i = 0; i < 64; i++) {
      const idx = flip ? 63 - i : i, ch = at[idx];
      const r = Math.floor(idx / 8), c = idx % 8;
      const img = ch ? `<img src="assets/pieces/${ch === ch.toUpperCase() ? "w" : "b"}${ch.toUpperCase()}.svg" alt="" draggable="false">` : "";
      html += `<div class="${(r + c) % 2 ? "d" : "l"}">${img}</div>`;
    }
    el.innerHTML = html;
  });

  // ---------- how it works ----------
  // Every illustration uses the same card; its data-step picks the state.
  const tpl = document.getElementById("stepCard");
  document.querySelectorAll("[data-card]").forEach((slot) => slot.replaceWith(tpl.content.cloneNode(true)));

  // ---------- share ----------
  // The opponent is usually mid-game, so send them straight to the store listing.
  const STORE = "https://chromewebstore.google.com/detail/chess-voice/jnidnodiapcflodgkdbjaipldjjadnga";
  const SITE = "https://chess-voice.siphyshu.me/";
  const MESSAGE = `Want to voice chat while we play? Install Chess Voice (free, no account): ${STORE}`;
  const status = document.getElementById("shareStatus");
  document.getElementById("shareX").href = `https://x.com/intent/post?text=${encodeURIComponent(`Voice chat with your opponent while you play on lichess and chess.com: ${SITE}`)}`;
  async function copy(text, button, done) {
    const label = button.textContent;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = done;
      status.textContent = done;
    } catch {
      status.textContent = `Couldn't copy. The link is ${STORE}`;
    }
    setTimeout(() => { button.textContent = label; status.textContent = ""; }, 1800);
  }
  const copyLink = document.getElementById("copyLink");
  const copyMsg = document.getElementById("copyMsg");
  copyLink.addEventListener("click", () => copy(STORE, copyLink, "Copied ✓"));
  copyMsg.addEventListener("click", () => copy(MESSAGE, copyMsg, "Message copied ✓"));

  // ---------- scroll-in motion ----------
  // Content is visible by default; it is only hidden for the fade once JS is
  // running and motion is allowed.
  const items = document.querySelectorAll(".reveal");
  if (reduced || !canObserve) return;
  document.documentElement.classList.add("motion");
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      io.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  items.forEach((el) => io.observe(el));
})();
