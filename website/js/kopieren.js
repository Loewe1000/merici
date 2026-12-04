/* Merici · Kopierknopf für Befehle (schul-it/). Reines JavaScript, nichts wird gespeichert oder gesendet. */
(() => {
  "use strict";
  if (!navigator.clipboard) return;
  document.querySelectorAll(".it-code").forEach((block) => {
    const code = block.querySelector("pre");
    if (!code) return;
    const knopf = document.createElement("button");
    knopf.type = "button";
    knopf.className = "it-kopieren";
    knopf.textContent = "Kopieren";
    knopf.setAttribute("aria-label", "Befehl kopieren");
    let zeit = 0;
    knopf.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code.innerText.replace(/\n$/, ""));
        knopf.textContent = "Kopiert";
      } catch {
        knopf.textContent = "Ging nicht";
      }
      clearTimeout(zeit);
      zeit = setTimeout(() => { knopf.textContent = "Kopieren"; }, 1800);
    });
    block.classList.add("it-code--knopf");
    block.append(knopf);
  });
})();
