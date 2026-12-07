<?php
// POST backend/api/login.php   (username, password, rol)
// Valida las credenciales y crea la sesión.
require __DIR__ . "/../config/funciones.php";

if (!es_post()) {
    responder_error("Método no permitido.", 405);
}

$username = trim($_POST["username"] ?? "");
$password = trim($_POST["password"] ?? "");
$rol      = trim($_POST["rol"] ?? "");

$stmt = $conn->prepare("SELECT id, nombre_completo, rol FROM usuarios WHERE username = ? AND password = ? AND rol = ?");
$stmt->bind_param("sss", $username, $password, $rol);
$stmt->execute();
$usuario = $stmt->get_result()->fetch_assoc();

if (!$usuario) {
    responder_error("Usuario, contraseña o rol incorrectos.");
}

$_SESSION["usuario_id"] = $usuario["id"];
$_SESSION["username"]   = $username;
$_SESSION["nombre"]     = $usuario["nombre_completo"];
$_SESSION["rol"]        = $usuario["rol"];

// El frontend decide a qué página ir según el rol
responder_exito("Bienvenido, " . $usuario["nombre_completo"], ["rol" => $usuario["rol"]]);
