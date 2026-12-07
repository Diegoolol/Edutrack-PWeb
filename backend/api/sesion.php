<?php
// GET backend/api/sesion.php
// Indica si hay una sesión iniciada y quién es el usuario.
// Todas las páginas del frontend lo llaman al cargar.
require __DIR__ . "/../config/funciones.php";

if (!isset($_SESSION["usuario_id"])) {
    responder(["activa" => false]);
}

responder([
    "activa"  => true,
    "usuario" => [
        "id"       => (int)$_SESSION["usuario_id"],
        "username" => $_SESSION["username"],
        "nombre"   => $_SESSION["nombre"],
        "rol"      => $_SESSION["rol"]
    ]
]);
