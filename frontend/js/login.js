// =====================================================================
// login.js — Pantalla de inicio de sesión
// =====================================================================

const form      = document.getElementById("form-login");
const msgError  = document.getElementById("mensaje-error");
const passInput = document.getElementById("password");
const togglePass = document.getElementById("toggle-pass");

// Mostrar / ocultar contraseña
togglePass.addEventListener("click", function () {
  const oculto = passInput.type === "password";
  passInput.type = oculto ? "text" : "password";
  this.setAttribute("aria-label", oculto ? "Ocultar contraseña" : "Mostrar contraseña");
});

// Enviar usuario, contraseña y rol al backend
form.addEventListener("submit", async function (e) {
  e.preventDefault();
  msgError.style.display = "none";

  const boton = form.querySelector("[type=submit]");
  boton.disabled = true;

  const respuesta = await apiPost("login.php", new FormData(form));
  boton.disabled = false;

  if (!respuesta.ok) {
    msgError.textContent = respuesta.mensaje;
    msgError.style.display = "block";
    return;
  }

  // Si venía de otra página (por ejemplo al escanear un QR), regresa ahí.
  // Solo se aceptan páginas .html de esta misma carpeta.
  const volver = parametro("volver");
  if (/^[a-z_]+\.html(\?.*)?$/.test(volver)) {
    location.href = volver;
  } else {
    location.href = PAGINA_POR_ROL[respuesta.rol] || "index.html";
  }
});
