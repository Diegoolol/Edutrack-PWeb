// =====================================================================
// index.js — Página principal
// La página es pública. Siempre muestra slider, pasos y calendario.
// Si hay sesión, agrega los enlaces del rol, las cifras (admin/maestro), los accesos rápidos
// y el resumen de asistencias del ciclo.
// =====================================================================

const ciclo = parametro("ciclo", "2026-2");

// Enlaces del menú según el rol
const MENU_POR_ROL = {
  admin:   [["admin.html?seccion=maestros", "Maestros"], ["admin.html?seccion=alumnos", "Alumnos"]],
  maestro: [["clases.html", "Mis Clases"], ["panel.html", "Pase de lista"]],
  alumno:  [["alumno.html", "Mi Perfil y Materias"]]
};

const TEXTO_BOTON_PANEL = {
  admin:   "Ir al Panel Admin",
  maestro: "Ir a Mis Clases",
  alumno:  "Ir a Mi Perfil"
};

// Botones del slider según el rol: [enlace, texto]
const CTA_POR_ROL = {
  invitado: { 1: ["login.html", "Iniciar sesión"],         2: ["#ayuda", "Ver ayuda"] },
  admin:    { 1: ["clases.html", "Ver clases"],            2: ["admin.html?seccion=alumnos", "Ver alumnos"] },
  maestro:  { 1: ["clases.html", "Ir a Mis Clases"],       2: ["panel.html", "Ver pase de lista"] },
  alumno:   { 1: ["alumno.html", "Registrar asistencia"],  2: ["alumno.html", "Ver mi resumen"] }
};

// ---------------------------------------------------------------------
// Partes públicas
// ---------------------------------------------------------------------

// Íconos de las tarjetas de cifras
const ICONOS = {
  alumnos:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.3c2.1.7 3.5 2.7 3.5 5.7"/></svg>',
  maestros: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 8l10-4 10 4-10 4z"/><path d="M6 10v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>',
  clases:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/></svg>',
  registros:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.5 10h7M8.5 14h7M8.5 18h4"/></svg>',
  porcentaje:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>'
};

// Qué tarjetas ve cada rol: [dato del JSON, texto, ícono, color del ícono]
const CIFRAS_POR_ROL = {
  admin: [
    ["alumnos",    "Alumnos registrados",               "alumnos",    ""],
    ["maestros",   "Maestros",                          "maestros",   ""],
    ["clases",     "Clases en el ciclo {ciclo}",        "clases",     "ambar-suave"],
    ["porcentaje", "Asistencia general del ciclo",      "porcentaje", "verde-suave"]
  ],
  maestro: [
    ["clases",     "Mis clases en el ciclo {ciclo}",    "clases",     "ambar-suave"],
    ["alumnos",    "Alumnos en mis clases",             "alumnos",    ""],
    ["registros",  "Registros de asistencia",           "registros",  ""],
    ["porcentaje", "Asistencia en mis clases",          "porcentaje", "verde-suave"]
  ]
};

// Cifras de la página principal (backend/api/estadisticas.php).
// Solo admin y maestro; el backend decide qué datos puede ver cada uno.
async function cargarCifras(rol) {
  const config = CIFRAS_POR_ROL[rol];
  if (!config) return;   // alumnos: no se muestra

  const datos = await apiGet("estadisticas.php", { ciclo: ciclo });
  if (datos.ok === false) return;

  const seccion = document.getElementById("cifras");
  seccion.innerHTML = config.map(([clave, texto, icono, color]) => `
    <div class="tarjeta cifra">
      <div class="cifra-icono ${color}">${ICONOS[icono]}</div>
      <div>
        <span class="dato ${clave === "porcentaje" ? "verde" : ""}" data-valor="${datos[clave]}"
              data-sufijo="${clave === "porcentaje" ? "%" : ""}">0</span>
        <small>${esc(texto.replace("{ciclo}", datos.ciclo))}</small>
      </div>
    </div>`).join("");
  seccion.classList.remove("oculto");
  seccion.querySelectorAll("[data-valor]").forEach(el => contar(el, Number(el.dataset.valor)));
}

// Animación de conteo: 0 → valor final
function contar(elemento, valorFinal) {
  const sufijo = elemento.dataset.sufijo || "";
  const sinAnimacion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (sinAnimacion || valorFinal === 0) {
    elemento.textContent = valorFinal + sufijo;
    return;
  }
  const duracion = 900;
  const inicio = performance.now();
  function paso(ahora) {
    const avance = Math.min((ahora - inicio) / duracion, 1);
    const suavizado = 1 - Math.pow(1 - avance, 3);   // empieza rápido y frena al final
    elemento.textContent = Math.round(valorFinal * suavizado) + sufijo;
    if (avance < 1) requestAnimationFrame(paso);
  }
  requestAnimationFrame(paso);
}

// Atenúa las fechas del calendario que ya pasaron
function marcarFechasPasadas() {
  const hoyTexto = hoy();
  document.querySelectorAll(".calendario li[data-fecha]").forEach(li => {
    li.classList.toggle("pasado", li.dataset.fecha < hoyTexto);
  });
}

// Cambia los botones principales del slider según el rol
function ajustarSlider(rol) {
  const cta = CTA_POR_ROL[rol] || CTA_POR_ROL.invitado;
  [1, 2].forEach(n => {
    const boton = document.getElementById("cta-" + n);
    boton.href = cta[n][0];
    boton.textContent = cta[n][1];
  });
}

// ---------------------------------------------------------------------
// Accesos rápidos según el rol
// ---------------------------------------------------------------------

function filaAcceso(href, titulo, detalle = "") {
  return `
    <a href="${href}" class="acceso">
      <span>${esc(titulo)}${detalle ? `<small>${esc(detalle)}</small>` : ""}</span>
      <span class="flecha" aria-hidden="true">›</span>
    </a>`;
}

async function cargarAccesos(usuario) {
  const titulo = document.getElementById("titulo-accesos");
  const caja = document.getElementById("contenido-accesos");
  let html = "";

  if (usuario.rol === "alumno") {
    titulo.textContent = "Registrar asistencia";
    // Mismo formulario que en alumno.html: se envía a backend/api/alumno.php
    html = `
      <p style="margin-bottom: 10px;">Escribe el PIN de 6 dígitos que proyectó tu maestro.</p>
      <form data-api="alumno.php" style="margin-bottom: 12px;">
        <input type="hidden" name="accion" value="registrar_pin">
        <input type="text" name="pin" class="control input-pin" maxlength="6" inputmode="numeric"
               pattern="\\d{6}" title="6 dígitos" placeholder="Ej. 482910" required>
        <button type="submit" class="btn btn-primario btn-bloque">Confirmar asistencia</button>
      </form>
      <div class="accesos">
        ${filaAcceso("alumno.html", "Escanear QR", "Abre la cámara desde tu portal")}
        ${filaAcceso("alumno.html", "Mis materias e historial")}
      </div>`;

  } else if (usuario.rol === "maestro") {
    titulo.textContent = "Mis clases de este ciclo";
    const datos = await apiGet("clases.php", { ciclo: ciclo });
    const filas = datos.clases.slice(0, 5).map(c =>
      filaAcceso("panel.html?clase_id=" + c.id, c.nombre_materia, "Grupo " + c.grupo + " · " + c.horario)
    ).join("");
    html = `
      <div class="accesos">
        ${filas || '<p style="margin-bottom: 4px;">Aún no tienes clases en este ciclo.</p>'}
        ${filaAcceso("clases.html", "Ver todas mis clases", "Crear clase, asignar alumnos")}
      </div>`;

  } else if (usuario.rol === "admin") {
    html = `
      <div class="accesos">
        ${filaAcceso("admin.html?seccion=maestros", "Maestros", "Registrar, restablecer claves")}
        ${filaAcceso("admin.html?seccion=alumnos", "Alumnos", "Altas por número de control")}
        ${filaAcceso("clases.html", "Clases", "Todas las clases del ciclo")}
        ${filaAcceso("panel.html", "Pase de lista general")}
      </div>`;
  }

  caja.innerHTML = html;
  document.getElementById("tarjeta-accesos").classList.remove("oculto");
}

// Después de registrar el PIN se actualiza el resumen
async function alTerminarFormulario() {
  await cargarResumen();
}

// ---------------------------------------------------------------------
// Partes con sesión
// ---------------------------------------------------------------------

async function cargarResumen() {
  const datos = await apiGet("resumen.php", { ciclo: ciclo });
  document.getElementById("titulo-resumen").textContent = datos.titulo;
  document.getElementById("select-ciclo").innerHTML = opcionesCiclo(datos.ciclos, datos.ciclo);
  pintarResumen(datos.resumen);
  document.getElementById("tarjeta-resumen").classList.remove("oculto");
}

async function iniciar() {
  iniciarSlider("slider");
  marcarFechasPasadas();

  const sesion = await apiGet("sesion.php");
  if (!sesion.activa) {
    ajustarSlider("invitado");
    return;   // invitado: la página ya está lista
  }
  const usuario = sesion.usuario;
  ajustarSlider(usuario.rol);

  // 1. Menú: se insertan los enlaces del rol después de "Principal"
  const primerLi = document.querySelector("#menu-lista li");
  const enlaces = MENU_POR_ROL[usuario.rol] || [];
  enlaces.slice().reverse().forEach(([href, texto]) => {
    primerLi.insertAdjacentHTML("afterend", `<li><a href="${href}">${texto}</a></li>`);
  });

  // 2. Botón de sesión → "Cerrar sesión"
  const btn = document.getElementById("btn-sesion");
  btn.textContent = "Cerrar sesión";
  btn.className = "btn btn-borde";
  btn.setAttribute("data-cerrar-sesion", "");

  // 3. Tarjeta "Sesión activa"
  document.getElementById("acceso-invitado").classList.add("oculto");
  document.getElementById("acceso-usuario").classList.remove("oculto");
  document.getElementById("usuario-nombre").textContent = usuario.nombre;
  document.getElementById("usuario-rol").textContent = usuario.rol;
  const irPanel = document.getElementById("btn-ir-panel");
  irPanel.href = PAGINA_POR_ROL[usuario.rol];
  irPanel.textContent = TEXTO_BOTON_PANEL[usuario.rol];

  // 4. Cifras (admin / maestro), resumen del ciclo y accesos rápidos
  await Promise.all([cargarCifras(usuario.rol), cargarResumen(), cargarAccesos(usuario)]);
}

iniciar();
