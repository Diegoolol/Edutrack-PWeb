<?php
// ============================================================
// Funciones comunes que usan todos los archivos de la API.
// Cada archivo de backend/api/ empieza con:
//     require __DIR__ . "/../config/funciones.php";
// ============================================================

session_start();
header("Content-Type: application/json; charset=utf-8");

// Si ocurre un error inesperado, se responde en JSON (y no con HTML de PHP)
set_exception_handler(function ($e) {
    http_response_code(500);
    echo json_encode([
        "ok"      => false,
        "tipo"    => "error",
        "mensaje" => "Error en el servidor: " . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
});

require __DIR__ . "/conexion.php";

// Ciclos escolares que maneja el sistema
const CICLOS        = ['2026-1', '2026-2', '2027-1', '2027-2'];
const CICLO_DEFAULT = '2026-2';

// Carreras disponibles para registrar alumnos
const CARRERAS = [
    "Arquitectura",
    "Contador Público",
    "Ingeniería Civil",
    "Ingeniería Electromecánica",
    "Ingeniería en Administración",
    "Ingeniería en Gestión Empresarial",
    "Ingeniería en Sistemas Computacionales",
    "Ingeniería Ferroviaria",
    "Ingeniería Mecatrónica",
    "Licenciatura en Administración",
    "Licenciatura en Turismo"
];

// ---------- Respuestas JSON ----------

// Envía cualquier arreglo como JSON y termina el script
function responder($datos, $codigo = 200) {
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

// Respuesta de éxito con mensaje (para acciones POST)
function responder_exito($mensaje, $extra = []) {
    responder(array_merge(["ok" => true, "tipo" => "exito", "mensaje" => $mensaje], $extra));
}

// Respuesta de error con mensaje
function responder_error($mensaje, $codigo = 400) {
    responder(["ok" => false, "tipo" => "error", "mensaje" => $mensaje], $codigo);
}

// ---------- Sesión y permisos ----------

// Corta la petición si no hay sesión o si el rol no está permitido.
// Ejemplo: requerir_rol("maestro", "admin");
function requerir_rol(...$roles) {
    if (!isset($_SESSION["usuario_id"])) {
        responder_error("Debes iniciar sesión.", 401);
    }
    if (count($roles) > 0 && !in_array($_SESSION["rol"], $roles)) {
        responder_error("No tienes permiso para realizar esta acción.", 403);
    }
}

// ---------- Utilidades ----------

function es_post() {
    return $_SERVER["REQUEST_METHOD"] === "POST";
}

// Devuelve la acción enviada por POST (campo "accion" del formulario)
function accion() {
    return $_POST["accion"] ?? "";
}

// Si el ciclo no es válido, regresa el ciclo por defecto
function ciclo_valido($ciclo) {
    return in_array($ciclo, CICLOS) ? $ciclo : CICLO_DEFAULT;
}

// Si la fecha no tiene formato AAAA-MM-DD, regresa la fecha de hoy
function fecha_valida($fecha) {
    return preg_match('/^\d{4}-\d{2}-\d{2}$/', $fecha ?? "") ? $fecha : date("Y-m-d");
}

// Cuenta asistencias, faltas, retardos y justificadas de un ciclo.
//   calcular_resumen($conn, $ciclo)                 → de todos los alumnos (admin)
//   calcular_resumen($conn, $ciclo, $alumno_id)     → de un alumno
//   calcular_resumen($conn, $ciclo, null, $maestro) → solo de las clases de un maestro
function calcular_resumen($conn, $ciclo, $alumno_id = null, $maestro_id = null) {
    if ($alumno_id !== null) {
        $stmt = $conn->prepare("
            SELECT estado, COUNT(*) AS total
            FROM asistencias
            WHERE alumno_id = ? AND ciclo_escolar = ?
            GROUP BY estado
        ");
        $stmt->bind_param("is", $alumno_id, $ciclo);
    } elseif ($maestro_id !== null) {
        $stmt = $conn->prepare("
            SELECT a.estado, COUNT(*) AS total
            FROM asistencias a
            JOIN clases c ON a.clase_id = c.id
            WHERE c.maestro_id = ? AND a.ciclo_escolar = ?
            GROUP BY a.estado
        ");
        $stmt->bind_param("is", $maestro_id, $ciclo);
    } else {
        $stmt = $conn->prepare("
            SELECT estado, COUNT(*) AS total
            FROM asistencias
            WHERE ciclo_escolar = ?
            GROUP BY estado
        ");
        $stmt->bind_param("s", $ciclo);
    }
    $stmt->execute();
    $res = $stmt->get_result();

    $r = ["asistencias" => 0, "faltas" => 0, "retardos" => 0, "justificadas" => 0];
    while ($fila = $res->fetch_assoc()) {
        if ($fila["estado"] === "asistencia")      $r["asistencias"]  = (int)$fila["total"];
        elseif ($fila["estado"] === "falta")       $r["faltas"]       = (int)$fila["total"];
        elseif ($fila["estado"] === "retardo")     $r["retardos"]     = (int)$fila["total"];
        elseif ($fila["estado"] === "justificada") $r["justificadas"] = (int)$fila["total"];
    }

    $total = $r["asistencias"] + $r["faltas"] + $r["retardos"] + $r["justificadas"];
    $r["porcentaje"] = $total > 0
        ? (int)round((($r["asistencias"] + $r["retardos"] + $r["justificadas"]) / $total) * 100)
        : 0;
    return $r;
}

// Busca el id de la tabla alumnos a partir del número de control
function alumno_id_por_control($conn, $num_control) {
    $stmt = $conn->prepare("SELECT id FROM alumnos WHERE num_control = ? LIMIT 1");
    $stmt->bind_param("s", $num_control);
    $stmt->execute();
    $fila = $stmt->get_result()->fetch_assoc();
    return $fila ? (int)$fila["id"] : 0;
}
