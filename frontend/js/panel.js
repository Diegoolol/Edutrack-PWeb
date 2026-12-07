// =====================================================================
// panel.js — Pase de lista manual
// Datos: backend/api/asistencias.php
// URL:   panel.html?clase_id=9&fecha=2026-12-01
// =====================================================================

const claseId = parseInt(parametro("clase_id", "0"), 10) || 0;
let fecha = parametro("fecha", hoy());
if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) fecha = hoy();

// Arma una URL de esta página conservando la clase
function urlPanel(f) {
  return "panel.html?fecha=" + encodeURIComponent(f) + (claseId > 0 ? "&clase_id=" + claseId : "");
}

async function cargar() {
  const datos = await apiGet("asistencias.php", { clase_id: claseId, fecha: fecha });

  document.getElementById("titulo-fecha").textContent = datos.fecha;
  document.getElementById("titulo-clase").textContent = datos.titulo_clase;

  // --- Tabla de alumnos con su estado del día ---
  const contenido = document.getElementById("contenido-lista");
  if (datos.alumnos.length === 0) {
    contenido.innerHTML = '<p style="color: var(--texto-suave);">No hay alumnos inscritos en esta clase.</p>';
  } else {
    const opciones = [
      ["", "-- Seleccione --"], ["asistencia", "Asistencia"], ["falta", "Falta"],
      ["retardo", "Retardo"], ["justificada", "Falta justificada"]
    ];
    const filas = datos.alumnos.map(al => `
      <tr class="fila-alumno">
        <td>${esc(al.num_control)}</td>
        <td style="font-weight: 500;">${esc(al.nombre)}</td>
        <td>
          <select name="estado[${al.id}]" class="select-estado">
            ${opciones.map(([v, t]) => `<option value="${v}" ${al.estado === v ? "selected" : ""}>${t}</option>`).join("")}
          </select>
        </td>
        <td>
          <input type="text" name="comentario[${al.id}]" value="${esc(al.comentario)}" placeholder="Opcional...">
        </td>
      </tr>`).join("");

    contenido.innerHTML = `
      <table class="tabla">
        <thead><tr><th>Control</th><th>Alumno</th><th>Estado</th><th>Comentario</th></tr></thead>
        <tbody id="tabla-alumnos">${filas}</tbody>
      </table>
      <button type="submit" class="btn btn-primario" style="margin-top: 16px;">Guardar asistencias</button>`;
  }

  // --- Historial ---
  const hist = document.getElementById("contenido-historial");
  if (datos.historial.length === 0) {
    hist.innerHTML = '<p style="color: var(--texto-suave);">Aún no hay registros en el historial.</p>';
  } else {
    hist.innerHTML = `
      <table class="tabla" style="font-size: 0.86rem;">
        <thead><tr><th>Fecha</th><th>Alumno</th><th>Estado</th><th>Comentario</th><th></th></tr></thead>
        <tbody>
          ${datos.historial.map(h => `
            <tr>
              <td>${esc(h.fecha)}</td>
              <td>${esc(h.num_control + " - " + h.nombre)}</td>
              <td class="estado">${esc(textoEstado(h.estado))}</td>
              <td class="suave">${esc(h.comentario || "—")}</td>
              <td><a href="${urlPanel(h.fecha)}" style="color: var(--primario); font-weight: 600; font-size: 0.8rem;">Editar</a></td>
            </tr>`).join("")}
        </tbody>
      </table>`;
  }

  // Al volver a dibujar la tabla, el buscador sigue filtrando
  filtrarAlumnos();
  actualizarResumen();
}

// Cuenta los estados seleccionados y actualiza la barra lateral
function actualizarResumen() {
  const r = { asistencias: 0, faltas: 0, retardos: 0, justificadas: 0 };
  document.querySelectorAll(".select-estado").forEach(sel => {
    if (sel.value === "asistencia") r.asistencias++;
    else if (sel.value === "falta") r.faltas++;
    else if (sel.value === "retardo") r.retardos++;
    else if (sel.value === "justificada") r.justificadas++;
  });
  const total = r.asistencias + r.faltas + r.retardos + r.justificadas;
  r.porcentaje = total > 0 ? Math.round(((r.asistencias + r.retardos + r.justificadas) / total) * 100) : 0;
  pintarResumen(r);
}

// Buscador de alumnos en tiempo real
function filtrarAlumnos() {
  const texto = document.getElementById("buscador-alumnos").value.toLowerCase();
  document.querySelectorAll(".fila-alumno").forEach(fila => {
    fila.style.display = fila.textContent.toLowerCase().includes(texto) ? "" : "none";
  });
}

// "Marcar todos presentes": pone Asistencia a los alumnos visibles sin estado
function marcarTodosPresentes() {
  document.querySelectorAll(".fila-alumno").forEach(fila => {
    const sel = fila.querySelector(".select-estado");
    if (fila.style.display !== "none" && sel.value === "") sel.value = "asistencia";
  });
  actualizarResumen();
}

// Después de guardar se recarga la lista
async function alTerminarFormulario() {
  await cargar();
}

async function iniciar() {
  const usuario = await verificarSesion("maestro", "admin");
  document.getElementById("nombre-usuario").textContent = usuario.nombre;
  document.getElementById("rol-usuario").textContent = usuario.rol;
  if (usuario.rol === "admin") {
    document.querySelectorAll(".solo-admin").forEach(el => el.classList.remove("oculto"));
  }

  // Valores fijos de la página
  document.getElementById("fecha").value = fecha;
  document.getElementById("form-fecha").value = fecha;
  document.getElementById("form-clase-id").value = claseId;
  document.getElementById("btn-hoy").href = urlPanel(hoy());

  const inputClase = document.getElementById("input-clase-id");
  if (claseId > 0) {
    inputClase.value = claseId;
    document.getElementById("nav-panel").href = "panel.html?clase_id=" + claseId;
    const btnQr = document.getElementById("btn-pase-qr");
    btnQr.href = "pase_qr.html?clase_id=" + claseId + "&fecha=" + encodeURIComponent(fecha);
    btnQr.classList.remove("oculto");
  } else {
    inputClase.remove();   // sin clase: no se manda clase_id vacío en la URL
  }

  // Eventos
  document.getElementById("buscador-alumnos").addEventListener("input", filtrarAlumnos);
  document.getElementById("btn-todos-presentes").addEventListener("click", marcarTodosPresentes);
  document.getElementById("form-lista").addEventListener("change", e => {
    if (e.target.classList.contains("select-estado")) actualizarResumen();
  });

  await cargar();
}

iniciar();
