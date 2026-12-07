// =====================================================================
// alumno.js — Portal del alumno
// Datos: backend/api/alumno.php
// URL:   alumno.html?ciclo=2026-2   ó   alumno.html?pin=123456 (desde el QR)
// =====================================================================

let ciclo = parametro("ciclo", "2026-2");

async function cargar() {
  const datos = await apiGet("alumno.php", { ciclo: ciclo });
  ciclo = datos.ciclo;

  document.getElementById("ciclo").innerHTML = opcionesCiclo(datos.ciclos, datos.ciclo);
  document.querySelectorAll(".texto-ciclo").forEach(el => el.textContent = datos.ciclo);
  document.getElementById("nav-principal").href = "index.html?ciclo=" + encodeURIComponent(datos.ciclo);
  document.getElementById("nav-alumno").href = "alumno.html?ciclo=" + encodeURIComponent(datos.ciclo);

  // Perfil
  document.getElementById("perfil-nombre").textContent = datos.perfil.nombre;
  document.getElementById("perfil-control").textContent = datos.perfil.num_control;
  document.getElementById("perfil-carrera").textContent = datos.perfil.carrera;

  // Resumen
  pintarResumen(datos.resumen);

  // Materias
  const mat = document.getElementById("contenido-materias");
  if (datos.materias.length === 0) {
    mat.innerHTML = `<p>No tienes materias inscritas en el ciclo <strong>${esc(datos.ciclo)}</strong>.</p>`;
  } else {
    mat.innerHTML = `
      <table class="tabla" style="font-size: 0.9rem;">
        <thead><tr><th>Materia</th><th>Grupo</th><th>Horario</th><th>Maestro</th></tr></thead>
        <tbody>
          ${datos.materias.map(m => `
            <tr>
              <td class="fuerte">${esc(m.nombre_materia)}</td>
              <td>${esc(m.grupo)}</td>
              <td>${esc(m.horario)}</td>
              <td>${esc(m.maestro)}</td>
            </tr>`).join("")}
        </tbody>
      </table>`;
  }

  // Historial
  const hist = document.getElementById("contenido-historial");
  if (datos.historial.length === 0) {
    hist.innerHTML = "<p>Todavía no tienes registros de asistencia en este ciclo.</p>";
  } else {
    hist.innerHTML = `
      <table class="tabla">
        <thead><tr><th>Fecha</th><th>Materia</th><th>Estado</th><th>Comentario</th></tr></thead>
        <tbody>
          ${datos.historial.map(h => `
            <tr>
              <td>${esc(h.fecha)}</td>
              <td>${esc(h.nombre_materia ?? "General")}</td>
              <td class="estado">${esc(textoEstado(h.estado))}</td>
              <td class="suave">${esc(h.comentario || "—")}</td>
            </tr>`).join("")}
        </tbody>
      </table>`;
  }
}

// Después de cada acción
async function alTerminarFormulario(respuesta, form) {
  if (form.dataset.api === "cuenta.php") return;

  // Al unirse a una clase se cambia al ciclo de esa clase
  if (respuesta.ciclo) {
    ciclo = respuesta.ciclo;
    cambiarParametro("ciclo", ciclo);
  }
  // Ya se usó el PIN que venía en la URL
  cambiarParametro("pin", null);
  await cargar();
}

// ---------------------------------------------------------------------
// Lector de QR (librería html5-qrcode)
// ---------------------------------------------------------------------
let escaner = null;
let activo = false;

const btnQr = document.getElementById("btn-escanear-qr");
const contenedorQr = document.getElementById("lector-qr");
const errorCamara = document.getElementById("error-camara");
const inputFotoQr = document.getElementById("input-foto-qr");

function mostrarErrorCamara(msg) {
  errorCamara.textContent = msg;
  errorCamara.style.display = "block";
}

// Del texto del QR saca el PIN y envía el formulario
function procesarTextoQR(texto) {
  const matchUrl = texto.match(/pin=(\d{6})/);
  const matchPin = texto.match(/^\d{6}$/);
  const pin = matchUrl ? matchUrl[1] : (matchPin ? matchPin[0] : null);

  if (pin) {
    document.getElementById("input-pin").value = pin;
    // requestSubmit() dispara el evento "submit" (form.submit() no lo haría)
    document.getElementById("form-pin").requestSubmit();
    return true;
  }
  mostrarErrorCamara("El QR leído no contiene un PIN válido de EdúTrack.");
  return false;
}

// Modo 1: cámara en vivo (requiere HTTPS)
btnQr.addEventListener("click", function () {
  errorCamara.style.display = "none";

  if (typeof Html5Qrcode === "undefined") {
    mostrarErrorCamara("No se cargó la librería del escáner. Verifica tu conexión a internet.");
    return;
  }
  if (!window.isSecureContext) {
    mostrarErrorCamara("La cámara en vivo requiere HTTPS (enlace de VS Code/ngrok). En Wi-Fi local usa 'Tomar foto al QR' o escribe el PIN.");
    return;
  }

  if (activo && escaner) {
    escaner.stop().then(() => {
      activo = false;
      contenedorQr.style.display = "none";
      btnQr.textContent = "Escanear QR en vivo";
    });
    return;
  }

  contenedorQr.style.display = "block";
  btnQr.textContent = "Cerrar cámara";
  escaner = new Html5Qrcode("lector-qr");

  escaner.start(
    { facingMode: "environment" },
    { fps: 10, qrbox: { width: 200, height: 200 } },
    function (texto) {
      escaner.stop().then(() => {
        activo = false;
        contenedorQr.style.display = "none";
        btnQr.textContent = "Escanear QR en vivo";
        procesarTextoQR(texto);
      });
    }
  ).then(() => {
    activo = true;
  }).catch((err) => {
    contenedorQr.style.display = "none";
    btnQr.textContent = "Escanear QR en vivo";
    mostrarErrorCamara("Error al abrir la cámara: " + err + ". Prueba con 'Tomar foto al QR'.");
  });
});

// Modo 2: tomar foto al QR (funciona en HTTP y HTTPS)
inputFotoQr.addEventListener("change", function (e) {
  errorCamara.style.display = "none";
  const archivo = e.target.files[0];
  if (!archivo) return;

  if (typeof Html5Qrcode === "undefined") {
    mostrarErrorCamara("No se cargó la librería del escáner. Verifica tu conexión a internet.");
    return;
  }

  const escanerFoto = new Html5Qrcode("lector-qr-foto");
  escanerFoto.scanFile(archivo, false)
    .then(texto => procesarTextoQR(texto))
    .catch(() => mostrarErrorCamara("No se detectó un código QR claro en la foto. Acércate un poco más e intenta de nuevo."));
  e.target.value = "";
});

// ---------------------------------------------------------------------
async function iniciar() {
  const usuario = await verificarSesion("alumno");
  document.getElementById("nombre-usuario").textContent = usuario.nombre;

  // Si llegó desde el QR (alumno.html?pin=123456) se precarga el PIN
  const pinUrl = parametro("pin");
  if (pinUrl) document.getElementById("input-pin").value = pinUrl;

  await cargar();
}

iniciar();
