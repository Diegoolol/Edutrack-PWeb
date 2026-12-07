<?php
// ============================================================
// Conexión a la base de datos MySQL / MariaDB
// Cambia estos datos si tu servidor usa otro usuario o clave.
// ============================================================
$servidor   = "127.0.0.1";
$usuario    = "root";
$password   = "";
$base_datos = "edutrack";

try {
    $conn = new mysqli($servidor, $usuario, $password, $base_datos);
    $conn->set_charset("utf8mb4");
} catch (mysqli_sql_exception $e) {
    // La API siempre responde JSON, incluso si falla la conexión
    http_response_code(500);
    header("Content-Type: application/json; charset=utf-8");
    echo json_encode([
        "ok"      => false,
        "tipo"    => "error",
        "mensaje" => "Error de conexión a la base de datos: " . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
