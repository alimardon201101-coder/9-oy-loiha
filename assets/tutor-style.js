(() => {
  "use strict";
  const key = "ns_tutor_style";
  const styles = [
    ["normal","◉","Normal","Oddiy, professional ustoz"],
    ["kind","♥","Mehribon","Sabrli va dalda beruvchi"],
    ["strict","⚡","Jahldor","Qat’iy va talabchan"],
    ["sarcastic","✦","Kinoyali","Yengil hazil va kinoya"]
  ];
  let selected = "normal";
  try { const saved = localStorage.getItem(key); if (styles.some(s => s[0] === saved)) selected = saved; } catch (_) {}
  window.NSTutorStyle = { get: () => selected };
  const section = document.createElement("section");
  section.className = "ns-tutor-styles";
  section.setAttribute("aria-label", "AI ustoz uslubi");
  const title = document.createElement("h2");
  title.textContent = "AI ustoz uslubi";
  const grid = document.createElement("div");
  grid.className = "ns-tutor-style-grid";
  section.append(title, grid);
  const dialog = document.createElement("dialog");
  dialog.className = "ns-style-dialog";
  dialog.setAttribute("aria-labelledby", "ns-style-dialog-title");
  dialog.innerHTML = '<h2 id="ns-style-dialog-title">Jahldor rejim</h2><p>Bu rejimda ustoz qat’iy va talabchan gapiradi. Haqorat va o‘quvchiga qarata so‘kinish ishlatilmaydi. Davom etasizmi?</p><div class="ns-style-actions"><button type="button" data-cancel>Bekor qilish</button><button type="button" data-confirm>Roziman</button></div>';
  document.body.append(dialog);
  const buttons = new Map();
  function refresh() {
    for (const [id, button] of buttons) button.setAttribute("aria-pressed", String(id === selected));
  }
  function choose(id) {
    selected = id;
    try { localStorage.setItem(key, id); } catch (_) {}
    refresh();
  }
  for (const [id, icon, label, description] of styles) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ns-style-choice";
    const glyph = document.createElement("span");
    glyph.className = "ns-style-icon";
    glyph.textContent = icon;
    glyph.setAttribute("aria-hidden", "true");
    const text = document.createElement("span");
    const name = document.createElement("strong"); name.textContent = label;
    const desc = document.createElement("small"); desc.textContent = description;
    text.append(name, desc); b.append(glyph, text);
    b.addEventListener("click", () => {
      if (id === "strict" && selected !== "strict") { dialog.showModal(); return; }
      choose(id);
    });
    buttons.set(id, b); grid.append(b);
  }
  dialog.querySelector("[data-cancel]").onclick = () => dialog.close();
  dialog.querySelector("[data-confirm]").onclick = () => { choose("strict"); dialog.close(); };
  document.querySelector("#sidebar-chrome nav").before(section);
  refresh();
})();
