// =====================================================================
// admin.js — Panel del administrador (maestros, alumnos, mantenimiento)
// Datos: backend/api/admin.php
// =====================================================================

// Sección y ciclo vienen en la URL: admin.html?seccion=alumnos&ciclo=2026-2
const seccion = parametro("seccion") === "alumnos" ? "alumnos" : "maestros";
const ciclo   = parametro("ciclo", "2026-2");

// Pide los datos al backend y dibuja la página
async function cargar() {
  const datos = await apiGet("admin.php", { ciclo: ciclo });

  // Selectores de ciclo (filtro y mantenimiento)
  document.getElementById("ciclo").innerHTML = opcionesCiclo(datos.ciclos, datos.ciclo);
  document.getElementById("select-ciclo-borrar").innerHTML = opcionesCiclo(datos.ciclos, datos.ciclo);

  // Carreras (solo se llenan una vez)
  const selCarrera = document.getElementById("select-carrera");
  if (selCarrera.options.length === 1) {
    selCarrera.insertAdjacentHTML("beforeend",
      datos.carreras.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join(""));
  }

  // Los enlaces del menú conservan el ciclo seleccionado
  document.querySelectorAll("a[data-con-ciclo]").forEach(a => {
    const url = new URL(a.getAttribute("href"), location.href);
    url.searchParams.set("ciclo", datos.ciclo);
    a.href = url.pathname.split("/").pop() + url.search;
  });

  const contenedor = document.getElementById("contenido-tabla");
  contenedor.innerHTML = seccion === "maestros"
    ? tablaMaestros(datos.maestros, datos.ciclo)
    : tablaAlumnos(datos.alumnos, datos.ciclo);
}

function tablaMaestros(maestros, ciclo) {
  if (maestros.length === 0) return "<p>No hay maestros registrados todavía.</p>";

  const filas = maestros.map(m => `
    <tr>
      <td class="fuerte">${esc(m.nombre_completo)}</td>
      <td>${esc(m.username)}</td>
      <td>${m.total_clases}</td>
      <td class="acciones">
        <form data-api="admin.php">
          <input type="hidden" name="accion" value="reset_maestro">
          <input type="hidden" name="id_maestro" value="${m.id}">
          <button type="submit" class="btn btn-borde btn-chico">Reset clave</button>
        </form>
        <form data-api="admin.php" data-confirmar="¿Eliminar al maestro ${esc(m.nombre_completo)}?">
          <input type="hidden" name="accion" value="eliminar_maestro">
          <input type="hidden" name="id_maestro" value="${m.id}">
          <button type="submit" class="btn btn-borde btn-chico btn-peligro">Eliminar</button>
        </form>
      </td>
    </tr>`).join("");

  return `
    <table class="tabla">
      <thead><tr>
        <th>Nombre</th><th>Usuario</th><th>Clases (${esc(ciclo)})</th><th>Acciones</th>
      </tr></thead>
      <tbody>${filas}</tbody>
    </table>`;
}

function tablaAlumnos(alumnos, ciclo) {
  if (alumnos.length === 0) return "<p>No hay alumnos registrados todavía.</p>";

  const filas = alumnos.map(a => `
    <tr>
      <td class="fuerte">${esc(a.num_control)}</td>
      <td>${esc(a.nombre)}</td>
      <td>${esc(a.carrera || "—")}</td>
      <td>${a.total_registros}</td>
      <td class="acciones">
        <form data-api="admin.php">
          <input type="hidden" name="accion" value="reset_alumno">
          <input type="hidden" name="num_control" value="${esc(a.num_control)}">
          <button type="submit" class="btn btn-borde btn-chico">Reset clave</button>
        </form>
        <form data-api="admin.php" data-confirmar="¿Eliminar al alumno ${esc(a.nombre)} y todo su historial?">
          <input type="hidden" name="accion" value="eliminar_alumno">
          <input type="hidden" name="id_alumno" value="${a.id}">
          <input type="hidden" name="num_control" value="${esc(a.num_control)}">
          <button type="submit" class="btn btn-borde btn-chico btn-peligro">Eliminar</button>
        </form>
      </td>
    </tr>`).join("");

  return `
    <table class="tabla">
      <thead><tr>
        <th>No. Control</th><th>Nombre</th><th>Carrera</th><th>Registros (${esc(ciclo)})</th><th>Acciones</th>
      </tr></thead>
      <tbody>${filas}</tbody>
    </table>`;
}

// comun.js llama a esta función después de cada acción exitosa
async function alTerminarFormulario() {
  await cargar();
}

async function iniciar() {
  const usuario = await verificarSesion("admin");
  document.getElementById("nombre-usuario").textContent = usuario.nombre;

  // Mostrar la sección correcta
  document.getElementById("input-seccion").value = seccion;
  document.getElementById("titulo-seccion").textContent =
    seccion === "maestros" ? "Gestión de Maestros" : "Gestión de Alumnos";
  document.getElementById(seccion === "maestros" ? "nav-maestros" : "nav-alumnos").classList.add("activo");
  document.getElementById(seccion === "maestros" ? "tarjeta-maestro" : "tarjeta-alumno").classList.remove("oculto");

  await cargar();
}

iniciar();
