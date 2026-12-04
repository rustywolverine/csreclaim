(() => {
  "use strict";
  const reader = "https://confess.catechize.ing/bible/";
  let pending;
  const normalize = ref => ref.replace(/[–—]/g, "-").replace(/\s*-\s*/g, "-").replace(/,\s*/g, ", ").trim();
  function load() {
    if (!pending) pending = fetch("/BSB.json?v=1", {credentials:"same-origin"}).then(response => {
      if (!response.ok) throw new Error("Scripture unavailable");
      return response.json();
    }).catch(error => { pending = null; throw error; });
    return pending;
  }
  const links = [...document.querySelectorAll("a[data-scripture]")];
  if (!links.length) return;
  const dialog = document.createElement("dialog");
  dialog.className = "scripture-dialog";
  dialog.setAttribute("aria-labelledby","scripture-title");
  dialog.innerHTML = '<div class="scripture-dialog-top"><h2 id="scripture-title"></h2><button type="button" class="scripture-close" aria-label="Close Scripture">×</button></div><p class="scripture-version">Berean Standard Bible (BSB)</p><div class="scripture-content" aria-live="polite"></div><a class="scripture-full" target="_blank" rel="noopener noreferrer">Read in the Bible reader ↗</a>';
  document.body.append(dialog);
  const heading = dialog.querySelector("h2"), body = dialog.querySelector(".scripture-content"), full = dialog.querySelector(".scripture-full");
  const close = dialog.querySelector(".scripture-close");
  let active = null, serial = 0;
  function fill(node, rows) {
    node.replaceChildren();
    for (const row of rows) {
      const p = document.createElement("p"), sup = document.createElement("sup");
      sup.textContent = row.verse;
      p.append(sup, document.createTextNode(" " + row.text));
      node.append(p);
    }
  }
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", e => { if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  }});
  dialog.addEventListener("close", () => { serial++; if (active) active.focus({preventScroll:true}); active = null; });
  const preview = document.createElement("div");
  preview.className = "scripture-preview";
  preview.hidden = true;
  preview.setAttribute("aria-hidden","true");
  document.body.append(preview);
  let hovered = null, timer;
  function hide() { clearTimeout(timer); hovered = null; preview.hidden = true; }
  function place(link) {
    const r = link.getBoundingClientRect(), w = preview.offsetWidth, h = preview.offsetHeight;
    preview.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + "px";
    preview.style.top = Math.max(8, r.bottom + h + 12 <= innerHeight ? r.bottom + 8 : r.top - h - 8) + "px";
  }
  for (const a of links) {
    a.setAttribute("aria-haspopup","dialog");
    a.addEventListener("click", async e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || typeof dialog.showModal !== "function") return;
      e.preventDefault();
      hide();
      active = a;
      const token = ++serial, ref = normalize(a.dataset.scripture);
      heading.textContent = ref;
      full.href = a.href || reader;
      body.textContent = "Loading Scripture…";
      if (!dialog.open) dialog.showModal();
      close.focus();
      try {
        const rows = (await load()).passages[ref];
        if (token !== serial) return;
        if (!Array.isArray(rows) || !rows.length) throw new Error("Passage unavailable");
        fill(body, rows);
      } catch {
        if (token === serial) body.textContent = "The preview is unavailable. Use the Bible reader link below to read this passage.";
      }
    });
    a.addEventListener("pointerenter", e => {
      if (e.pointerType !== "mouse" || !matchMedia("(hover: hover)").matches || dialog.open) return;
      hide(); hovered = a;
      timer = setTimeout(async () => {
        try {
          const ref = normalize(a.dataset.scripture), rows = (await load()).passages[ref];
          if (hovered !== a || dialog.open || !rows?.length) return;
          const label = document.createElement("strong"), content = document.createElement("div");
          label.textContent = ref + " (BSB)";
          fill(content, rows);
          preview.replaceChildren(label, content);
          preview.hidden = false;
          place(a);
        } catch { hide(); }
      }, 250);
    });
    a.addEventListener("pointerleave", hide);
  }
  window.addEventListener("scroll", hide, {passive:true});
  window.addEventListener("resize", hide, {passive:true});
})();
