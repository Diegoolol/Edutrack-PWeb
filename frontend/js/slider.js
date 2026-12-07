// =====================================================================
// slider.js — Carrusel de la página principal
// - Avanza solo cada 6 segundos (se pausa con el mouse encima o al enfocar)
// - Flechas, puntos, teclado (← →) y deslizar con el dedo en el celular
// - Si el usuario prefiere "menos movimiento", no avanza solo
// =====================================================================

function iniciarSlider(id, intervaloMs = 6000) {
  const slider = document.getElementById(id);
  if (!slider) return;

  const pista   = slider.querySelector(".slider-pista");
  const slides  = slider.querySelectorAll(".slide");
  const puntos  = slider.querySelector(".slider-puntos");
  const total   = slides.length;
  let actual    = 0;
  let temporizador = null;

  // Crear un punto por cada diapositiva
  slides.forEach((_, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "slider-punto";
    b.setAttribute("aria-label", "Ir a la diapositiva " + (i + 1));
    b.addEventListener("click", () => { irA(i); reiniciar(); });
    puntos.appendChild(b);
  });

  function irA(indice) {
    actual = (indice + total) % total;      // da la vuelta al llegar al final
    pista.style.transform = "translateX(-" + (actual * 100) + "%)";
    // Color de acento de la diapositiva (franja superior y punto activo)
    slider.dataset.acento = slides[actual].dataset.acento || "";

    slides.forEach((s, i) => {
      s.setAttribute("aria-hidden", i !== actual);
      // Los enlaces de las diapositivas ocultas no reciben el foco con Tab
      s.querySelectorAll("a, button").forEach(el => el.tabIndex = i === actual ? 0 : -1);
    });
    puntos.querySelectorAll(".slider-punto").forEach((p, i) => {
      p.classList.toggle("activo", i === actual);
      p.setAttribute("aria-current", i === actual);
    });
  }

  const siguiente = () => irA(actual + 1);
  const anterior  = () => irA(actual - 1);

  // Avance automático
  const menosMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function reproducir() {
    if (menosMovimiento || temporizador) return;
    temporizador = setInterval(siguiente, intervaloMs);
  }
  function pausar() {
    clearInterval(temporizador);
    temporizador = null;
  }
  function reiniciar() { pausar(); reproducir(); }

  slider.querySelector(".siguiente").addEventListener("click", () => { siguiente(); reiniciar(); });
  slider.querySelector(".anterior").addEventListener("click", () => { anterior(); reiniciar(); });

  slider.addEventListener("mouseenter", pausar);
  slider.addEventListener("mouseleave", reproducir);
  slider.addEventListener("focusin", pausar);
  slider.addEventListener("focusout", reproducir);

  // Teclado
  slider.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") { siguiente(); reiniciar(); }
    if (e.key === "ArrowLeft")  { anterior();  reiniciar(); }
  });

  // Deslizar con el dedo
  let inicioX = null;
  slider.addEventListener("touchstart", e => { inicioX = e.touches[0].clientX; pausar(); }, { passive: true });
  slider.addEventListener("touchend", e => {
    if (inicioX === null) return;
    const dx = e.changedTouches[0].clientX - inicioX;
    if (Math.abs(dx) > 40) (dx < 0 ? siguiente : anterior)();
    inicioX = null;
    reproducir();
  });

  // No avanzar mientras la pestaña está oculta
  document.addEventListener("visibilitychange", () => document.hidden ? pausar() : reproducir());

  irA(0);
  reproducir();
}
