<?php
// POST backend/api/cuenta.php   (accion=cambiar_pass, pass_actual, pass_nueva, pass_conf)
// Cambio de contraseña para cualquier usuario con sesión.
// Los alumnos además necesitan 1 mayúscula y 1 número.
require __DIR__ . "/../config/funciones.php";
requerir_rol();

if (!es_post() || accion() !== "cambiar_pass") {
    responder_error("Acción no válida.");
}

$usuario_id  = (int)$_SESSION["usuario_id"];
$pass_actual = trim($_POST["pass_actual"] ?? "");
$pass_nueva  = trim($_POST["pass_nueva"] ?? "");
$pass_conf   = trim($_POST["pass_conf"] ?? "");

if ($pass_nueva !== $pass_conf) {
    responder_error("La nueva contraseña y su confirmación no coinciden.");
}
if (strlen($pass_nueva) < 4) {
    responder_error("La nueva contraseña debe tener al menos 4 caracteres.");
}
if ($_SESSION["rol"] === "alumno" && (!preg_match('/[A-Z]/', $pass_nueva) || !preg_match('/[0-9]/', $pass_nueva))) {
    responder_error("La nueva contraseña debe incluir al menos una letra mayúscula y un número.");
}

$stmt = $conn->prepare("SELECT password FROM usuarios WHERE id = ?");
$stmt->bind_param("i", $usuario_id);
$stmt->execute();
$actual_bd = $stmt->get_result()->fetch_assoc()["password"] ?? "";

if ($pass_actual !== $actual_bd) {
    responder_error("Tu contraseña actual es incorrecta.");
}

$stmt_upd = $conn->prepare("UPDATE usuarios SET password = ? WHERE id = ?");
$stmt_upd->bind_param("si", $pass_nueva, $usuario_id);
$stmt_upd->execute();

responder_exito("Contraseña actualizada correctamente.");
