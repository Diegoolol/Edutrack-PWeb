<?php
// POST backend/api/logout.php
// Cierra la sesión del usuario.
require __DIR__ . "/../config/funciones.php";

session_destroy();
responder_exito("Sesión cerrada.");
