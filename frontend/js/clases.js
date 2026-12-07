// =====================================================================
// clases.js — Mis Clases (maestro) / Gestión de Clases (admin)
// Datos: backend/api/clases.php
// =====================================================================

const ciclo = parametro("ciclo", "2026-2");

async function cargar() {
  const datos = await apiGet("clases.php", { ciclo: ciclo });

  document.getElementById("ciclo").innerHTML = opcionesCiclo(datos.ciclos, datos.ciclo, "");
  document.getElementById("nav-clases").href = "clases.html?ciclo=" + encodeURIComponent(datos.ciclo);

  // Selector de ciclo del formulario "Agregar nueva clase"
  const selNueva = document.getElementById("ciclo-nueva-clase");
  selNueva.innerHTML = opcionesCiclo(datos.ciclos, datos.ciclo);

  // Maestros (solo admin)
  if (datos.rol === "admin") {
    const selMaestro = document.getElementById("select-maestro");
    selMaestro.innerHTML = '<option value="">Asignar a maestro...</option>' +
      datos.maestros.map(m => `<option value="${m.id}">${esc(m.nombre_completo)}</option>`).join("");
  }

  const lista = document.getElementById("lista-clases");
  if (datos.clases.length === 0) {
    lista.innerHTML = `
      <div class="tarjeta">
        <p>No hay clases registradas en el ciclo <strong>${esc(datos.ciclo)}</strong>. Agrega una desde el panel derecho.</p>
      </div>`;
    return;
  }

  // Opciones con todos los alumnos (para "Asignar")
  const opcionesAlumnos = datos.alumnos.map(a =>
    `<option value="${a.id}">${esc(a.num_control + " - " + a.nombre)}</option>`).join("");

  lista.innerHTML = datos.clases.map(c => tarjetaClase(c, opcionesAlumnos)).join("");
}

function tarjetaClase(clase, opcionesAlumnos) {
  const inscritos = clase.inscritos.length > 0
    ? `<ul style="margin-bottom: 12px;">
        ${clase.inscritos.map(al => `
          <li>
            <span>${esc(al.num_control + " · " + al.nombre)}</span>
            <form data-api="clases.php">
              <input type="hidden" name="accion" value="quitar_alumno">
              <input type="hidden" name="clase_id" value="${clase.id}">
              <input type="hidden" name="alumno_id" value="${al.id}">
              <button type="submit" class="btn-link">Quitar</button>
            </form>
          </li>`).join("")}
       </ul>`
    : `<p style="font-size: 0.85rem; color: var(--texto-suave); margin-bottom: 10px;">Sin alumnos asignados todavía.</p>`;

  return `
    <article class="tarjeta">
      <div style="display: flex; justify-content: space-between; align-items: start; gap: 12px; flex-wrap: wrap;">
        <div>
          <time>Ciclo ${esc(clase.ciclo_escolar)} · Grupo ${esc(clase.grupo)} · ${esc(clase.horario)}</time>
          <h2>${esc(clase.nombre_materia)}</h2>
          <p style="font-size: 0.85rem; color: var(--texto-suave);">Maestro: ${esc(clase.nombre_maestro)}</p>
          <p style="font-size: 0.85rem; margin-top: 6px;">
            <strong>Código de clase:</strong>
            <span class="codigo-clase">${esc(clase.codigo_clase || "N/A")}</span>
          </p>
        </div>
        <div style="display: flex; gap: 8px;">
          <a href="panel.html?clase_id=${clase.id}" class="btn btn-primario">Pasar lista</a>
          <form data-api="clases.php" data-confirmar="¿Eliminar esta clase?">
            <input type="hidden" name="accion" value="eliminar_clase">
            <input type="hidden" name="clase_id" value="${clase.id}">
            <button type="submit" class="btn btn-borde btn-peligro">Eliminar</button>
          </form>
        </div>
      </div>

      <div class="inscritos">
        <p style="font-weight: 600; font-size: 0.85rem; margin-bottom: 8px;">
          Alumnos inscritos (${clase.inscritos.length}):
        </p>
        ${inscritos}
        <form data-api="clases.php" style="display: flex; gap: 8px; flex-wrap: wrap;">
          <input type="hidden" name="accion" value="asignar_alumno">
          <input type="hidden" name="clase_id" value="${clase.id}">
          <select name="alumno_id" class="control-chico" style="flex: 1; padding: 8px;" required>
            <option value="">Selecciona un alumno para asignar...</option>
            ${opcionesAlumnos}
          </select>
          <button type="submit" class="btn btn-borde">Asignar</button>
        </form>
      </div>
    </article>`;
}

// Después de cada acción se recargan las clases
async function alTerminarFormulario(respuesta, form) {
  // El cambio de contraseña no modifica la lista de clases
  if (form.dataset.api === "cuenta.php") return;
  await cargar();
}

async function iniciar() {
  const usuario = await verificarSesion("maestro", "admin");
  document.getElementById("nombre-usuario").textContent = usuario.nombre;
  document.getElementById("rol-usuario").textContent = usuario.rol;

  if (usuario.rol === "admin") {
    document.getElementById("titulo").textContent = "Gestión de Clases";
    document.querySelectorAll(".solo-admin").forEach(el => el.classList.remove("oculto"));
    const selMaestro = document.getElementById("select-maestro");
    selMaestro.disabled = false;
    selMaestro.required = true;
  }

  await cargar();
}

iniciar();
