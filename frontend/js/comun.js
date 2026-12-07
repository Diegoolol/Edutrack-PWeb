// =====================================================================
// comun.js — funciones que usan TODAS las páginas del frontend.
// Se carga antes del JS propio de cada página.
//
// Idea general:
//   1. La página HTML ya tiene su estructura (encabezado, menú, tarjetas).
//   2. El JS pide los datos al backend con fetch() y recibe JSON.
//   3. Con esos datos llena tablas, contadores y listas.
// =====================================================================

// Carpeta donde están los archivos PHP de la API (relativa a /frontend)
const API = "../backend/api/";

// Página de inicio de cada rol
const PAGINA_POR_ROL = {
  admin:   "admin.html",
  maestro: "clases.html",
  alumno:  "alumno.html"
};

// ---------------------------------------------------------------------
// Comunicación con el backend
// ---------------------------------------------------------------------

// Pide datos (GET). Ejemplo: apiGet("admin.php", { ciclo: "2026-2" })
async function apiGet(archivo, parametros = {}) {
  const url = API + archivo + "?" + new URLSearchParams(parametros);
  return procesarRespuesta(await fetch(url, { credentials: "same-origin" }));
}

// Envía datos (POST). "datos" puede ser un FormData o un objeto normal.
// Ejemplo: apiPost("clases.php", { accion: "eliminar_clase", clase_id: 4 })
async function apiPost(archivo, datos) {
  let cuerpo = datos;
  if (!(datos instanceof FormData)) {
    cuerpo = new FormData();
    for (const clave in datos) cuerpo.append(clave, datos[clave]);
  }
  const resp = await fetch(API + archivo, { method: "POST", body: cuerpo, credentials: "same-origin" });
  return procesarRespuesta(resp);
}

// Convierte la respuesta en objeto JS. Si la sesión expiró, manda al login.
async function procesarRespuesta(resp) {
  let datos;
  try {
    datos = await resp.json();
  } catch (e) {
    datos = { ok: false, tipo: "error", mensaje: "El servidor no respondió correctamente (" + resp.status + ")." };
  }
  if (resp.status === 401) {
    irAlLogin();
    return detener();
  }
  return datos;
}

// ---------------------------------------------------------------------
// Sesión
// ---------------------------------------------------------------------

// Revisa la sesión. Si no hay, manda al login.
// Si el rol no tiene permiso para esta página, lo manda a su página.
// Devuelve el usuario: { id, username, nombre, rol }
async function verificarSesion(...rolesPermitidos) {
  const datos = await apiGet("sesion.php");
  if (!datos.activa) {
    irAlLogin();
    return detener();
  }
  const usuario = datos.usuario;
  if (rolesPermitidos.length > 0 && !rolesPermitidos.includes(usuario.rol)) {
    location.href = PAGINA_POR_ROL[usuario.rol] || "index.html";
    return detener();
  }
  mostrarPagina();
  return usuario;
}

// Promesa que nunca termina: detiene el resto del código de la página
// mientras el navegador cambia de página (sin mostrar errores en consola)
function detener() {
  return new Promise(() => {});
}

// Lleva al login recordando la página actual (por ejemplo alumno.html?pin=123456)
function irAlLogin() {
  const actual = location.pathname.split("/").pop() + location.search;
  location.href = "login.html?volver=" + encodeURIComponent(actual);
}

// Quita la clase "cargando" del <body> para que se vea la página
function mostrarPagina() {
  document.body.classList.remove("cargando");
}

// Cierra sesión y vuelve a la página principal
async function cerrarSesion() {
  await apiPost("logout.php", {});
  location.href = "index.html";
}

// ---------------------------------------------------------------------
// Mensajes y utilidades de pantalla
// ---------------------------------------------------------------------

// Muestra el mensaje que devuelve la API en el recuadro #mensaje
function mostrarMensaje(texto, tipo = "exito") {
  const caja = document.getElementById("mensaje");
  if (!caja) return alert(texto);
  caja.className = "tarjeta mensaje" + (tipo === "error" ? " error" : "");
  caja.innerHTML = "<strong>" + esc(texto) + "</strong>";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Escapa texto para meterlo en HTML sin riesgo (equivale a htmlspecialchars de PHP)
function esc(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// Lee un parámetro de la URL. Ejemplo: parametro("ciclo")
function parametro(nombre, porDefecto = "") {
  return new URLSearchParams(location.search).get(nombre) || porDefecto;
}

// Cambia un parámetro de la URL sin recargar la página
function cambiarParametro(nombre, valor) {
  const url = new URL(location.href);
  if (valor === null || valor === "") url.searchParams.delete(nombre);
  else url.searchParams.set(nombre, valor);
  history.replaceState(null, "", url);
}

// Fecha de hoy en formato AAAA-MM-DD (hora local)
function hoy() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

// <option> para cada ciclo escolar
function opcionesCiclo(ciclos, seleccionado, prefijo = "Ciclo ") {
  return ciclos.map(c =>
    `<option value="${esc(c)}" ${c === seleccionado ? "selected" : ""}>${esc(prefijo + c)}</option>`
  ).join("");
}

// Texto del estado de asistencia ("justificada" → "Falta justificada")
function textoEstado(estado) {
  return estado === "justificada" ? "Falta justificada" : estado;
}

// Llena los contadores y la barra de porcentaje de una tarjeta de resumen
function pintarResumen(r) {
  const poner = (id, valor) => { const el = document.getElementById(id); if (el) el.textContent = valor; };
  poner("cont-asistencias", r.asistencias);
  poner("cont-faltas", r.faltas);
  poner("cont-retardos", r.retardos);
  poner("cont-justificadas", r.justificadas);
  poner("texto-porcentaje", r.porcentaje + "%");
  const barra = document.getElementById("barra-progreso");
  if (barra) barra.style.width = r.porcentaje + "%";
}

// ---------------------------------------------------------------------
// Formularios que envían datos a la API
// ---------------------------------------------------------------------
// Cualquier <form data-api="archivo.php"> se envía con fetch en lugar de
// recargar la página. Atributos opcionales:
//   data-confirmar="¿Seguro?"  → pide confirmación antes de enviar
// Cada página define la función  alTerminarFormulario(respuesta, form)
// para recargar sus datos después de una acción exitosa.
document.addEventListener("submit", async function (evento) {
  const form = evento.target;
  if (!form.dataset.api) return;          // formularios normales (GET) siguen igual
  evento.preventDefault();

  if (form.dataset.confirmar && !confirm(form.dataset.confirmar)) return;

  const boton = form.querySelector("[type=submit]");
  if (boton) boton.disabled = true;

  try {
    const respuesta = await apiPost(form.dataset.api, new FormData(form));
    mostrarMensaje(respuesta.mensaje, respuesta.tipo);
    if (respuesta.ok) {
      form.reset();
      if (typeof alTerminarFormulario === "function") await alTerminarFormulario(respuesta, form);
    }
  } catch (e) {
    console.error(e);
  } finally {
    if (boton) boton.disabled = false;
  }
});

// Botones "Cerrar sesión" (cualquier elemento con data-cerrar-sesion)
document.addEventListener("click", function (evento) {
  if (evento.target.closest("[data-cerrar-sesion]")) {
    evento.preventDefault();
    cerrarSesion();
  }
});

// Service worker para que funcione como app instalable (PWA)
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(err => console.log("Error al registrar SW:", err));
  });
}
