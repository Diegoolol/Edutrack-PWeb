// =====================================================================
// pase_qr.js — Pase de lista rápido con QR / PIN
// Datos: backend/api/pase_qr.php
// URL:   pase_qr.html?clase_id=9&fecha=2026-12-01
// =====================================================================

const claseId = parseInt(parametro("clase_id", "0"), 10) || 0;
const fecha   = parametro("fecha", hoy());

let sesionId = null;
let segundos = 0;
let timerReloj = null;
let timerPresentes = null;

// El QR lleva a la página del alumno con el PIN: .../frontend/alumno.html?pin=123456
function urlParaQR(pin) {
  return new URL("alumno.html?pin=" + pin, location.href).href;
}

async function cargar() {
  // Detener los temporizadores anteriores (por si se recarga)
  clearInterval(timerReloj);
  clearInterval(timerPresentes);

  const datos = await apiGet("pase_qr.php", { clase_id: claseId, fecha: fecha });
  if (datos.ok === false) {
    // La clase no existe
    location.href = "clases.html";
    return;
  }

  document.getElementById("titulo-clase").textContent =
    datos.clase.nombre_materia + " (Grupo " + datos.clase.grupo + ")";
  document.getElementById("texto-fecha").textContent = datos.fecha;

  const vistaActiva = document.getElementById("vista-activa");
  const vistaInicio = document.getElementById("vista-inicio");

  if (datos.sesion) {
    sesionId = datos.sesion.id;
    segundos = datos.sesion.segundos;

    document.getElementById("pin").textContent = datos.sesion.pin;
    document.getElementById("input-sesion-id").value = sesionId;
    document.getElementById("img-qr").src =
      "https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=" + encodeURIComponent(urlParaQR(datos.sesion.pin));

    vistaInicio.classList.add("oculto");
    vistaActiva.classList.remove("oculto");

    actualizarReloj();
    consultarPresentes();
    timerReloj = setInterval(actualizarReloj, 1000);
    timerPresentes = setInterval(consultarPresentes, 3000);
  } else {
    sesionId = null;
    vistaActiva.classList.add("oculto");
    vistaInicio.classList.remove("oculto");
  }
}

function actualizarReloj() {
  const m = String(Math.floor(segundos / 60)).padStart(2, "0");
  const s = String(segundos % 60).padStart(2, "0");
  document.getElementById("reloj").textContent = m + ":" + s;
  if (segundos > 0) segundos--;
}

// Pregunta al backend quién ya se registró (cada 3 segundos)
async function consultarPresentes() {
  if (!sesionId) return;
  const data = await apiGet("pase_qr.php", { sesion_id: sesionId });
  if (data.ok === false) return;

  segundos = data.segundos;
  document.getElementById("cont-presentes").textContent = data.presentes.length;
  document.getElementById("cont-total").textContent = data.total;

  const ul = document.getElementById("lista-presentes");
  if (data.presentes.length === 0) {
    ul.innerHTML = '<li style="color: var(--texto-suave);">Esperando registros...</li>';
  } else {
    ul.innerHTML = data.presentes.map(al =>
      `<li style="padding: 6px 0; border-bottom: 1px solid var(--borde);"><strong>${esc(al.num_control)}</strong> · ${esc(al.nombre)}</li>`
    ).join("");
  }
}

// Después de iniciar o cerrar el pase de lista, se vuelve a cargar
async function alTerminarFormulario() {
  await cargar();
}

async function iniciar() {
  if (claseId <= 0) {
    location.href = "clases.html";
    return;
  }
  await verificarSesion("maestro", "admin");

  // Valores fijos para los formularios y enlaces
  document.querySelectorAll(".input-clase").forEach(i => i.value = claseId);
  document.querySelectorAll(".input-fecha").forEach(i => i.value = fecha);
  const query = "?clase_id=" + claseId + "&fecha=" + encodeURIComponent(fecha);
  document.getElementById("nav-manual").href = "panel.html" + query;
  document.getElementById("nav-qr").href = "pase_qr.html" + query;

  await cargar();
}

iniciar();
