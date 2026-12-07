<?php
// backend/api/clases.php   (rol maestro o admin)
//
// GET  ?ciclo=2026-2   → clases del ciclo con sus alumnos inscritos
// POST accion=...      → crear_clase, asignar_alumno, quitar_alumno, eliminar_clase
require __DIR__ . "/../config/funciones.php";
requerir_rol("maestro", "admin");

$usuario_id = (int)$_SESSION["usuario_id"];
$rol        = $_SESSION["rol"];

// ============================================================
// ACCIONES (POST)
// ============================================================
if (es_post()) {

    // 1. Crear nueva clase con ciclo escolar y código único
    if (accion() === "crear_clase") {
        $materia     = trim($_POST["nombre_materia"] ?? "");
        $grupo       = trim($_POST["grupo"] ?? "");
        $horario     = trim($_POST["horario"] ?? "");
        $ciclo_nuevo = ciclo_valido($_POST["ciclo_escolar"] ?? CICLO_DEFAULT);
        // El admin puede crear la clase a nombre de otro maestro
        $maestro_id  = ($rol === "admin" && !empty($_POST["maestro_id"])) ? (int)$_POST["maestro_id"] : $usuario_id;

        if ($materia === "" || $grupo === "" || $horario === "") {
            responder_error("Completa materia, grupo y horario.");
        }

        // Código único de 6 caracteres (ej. A7K9P2)
        $codigo_clase = strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));

        $stmt = $conn->prepare("INSERT INTO clases (nombre_materia, grupo, horario, maestro_id, ciclo_escolar, codigo_clase) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->bind_param("sssiss", $materia, $grupo, $horario, $maestro_id, $ciclo_nuevo, $codigo_clase);
        $stmt->execute();
        responder_exito("Clase agregada al ciclo $ciclo_nuevo · Código de clase: $codigo_clase");
    }

    // 2. Asignar alumno a una clase
    if (accion() === "asignar_alumno") {
        $clase_id  = (int)($_POST["clase_id"] ?? 0);
        $alumno_id = (int)($_POST["alumno_id"] ?? 0);
        $stmt = $conn->prepare("INSERT IGNORE INTO clase_alumnos (clase_id, alumno_id) VALUES (?, ?)");
        $stmt->bind_param("ii", $clase_id, $alumno_id);
        $stmt->execute();
        responder_exito("Alumno asignado a la clase.");
    }

    // 3. Quitar alumno de una clase
    if (accion() === "quitar_alumno") {
        $clase_id  = (int)($_POST["clase_id"] ?? 0);
        $alumno_id = (int)($_POST["alumno_id"] ?? 0);
        $stmt = $conn->prepare("DELETE FROM clase_alumnos WHERE clase_id = ? AND alumno_id = ?");
        $stmt->bind_param("ii", $clase_id, $alumno_id);
        $stmt->execute();
        responder_exito("Alumno retirado de la clase.");
    }

    // 4. Eliminar clase
    if (accion() === "eliminar_clase") {
        $clase_id = (int)($_POST["clase_id"] ?? 0);
        $stmt = $conn->prepare("DELETE FROM clases WHERE id = ?");
        $stmt->bind_param("i", $clase_id);
        $stmt->execute();
        responder_exito("Clase eliminada.");
    }

    responder_error("Acción no válida.");
}

// ============================================================
// CONSULTA (GET)
// ============================================================
$ciclo = ciclo_valido($_GET["ciclo"] ?? CICLO_DEFAULT);

// El admin ve todas las clases; el maestro solo las suyas
if ($rol === "admin") {
    $stmt = $conn->prepare("
        SELECT c.*, u.nombre_completo AS nombre_maestro
        FROM clases c
        JOIN usuarios u ON c.maestro_id = u.id
        WHERE c.ciclo_escolar = ?
        ORDER BY c.id DESC
    ");
    $stmt->bind_param("s", $ciclo);
} else {
    $stmt = $conn->prepare("
        SELECT c.*, u.nombre_completo AS nombre_maestro
        FROM clases c
        JOIN usuarios u ON c.maestro_id = u.id
        WHERE c.maestro_id = ? AND c.ciclo_escolar = ?
        ORDER BY c.id DESC
    ");
    $stmt->bind_param("is", $usuario_id, $ciclo);
}
$stmt->execute();
$clases = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);

// Alumnos inscritos en cada clase
$stmt_ins = $conn->prepare("
    SELECT a.id, a.num_control, a.nombre
    FROM alumnos a
    JOIN clase_alumnos ca ON a.id = ca.alumno_id
    WHERE ca.clase_id = ?
    ORDER BY a.nombre ASC
");
foreach ($clases as &$clase) {
    $cid = (int)$clase["id"];
    $stmt_ins->bind_param("i", $cid);
    $stmt_ins->execute();
    $clase["inscritos"] = $stmt_ins->get_result()->fetch_all(MYSQLI_ASSOC);
}
unset($clase);

$todos_alumnos = $conn->query("SELECT id, num_control, nombre FROM alumnos ORDER BY nombre ASC")->fetch_all(MYSQLI_ASSOC);
$maestros      = $conn->query("SELECT id, nombre_completo FROM usuarios WHERE rol = 'maestro' ORDER BY nombre_completo ASC")->fetch_all(MYSQLI_ASSOC);

responder([
    "rol"      => $rol,
    "ciclo"    => $ciclo,
    "ciclos"   => CICLOS,
    "clases"   => $clases,
    "alumnos"  => $todos_alumnos,
    "maestros" => $rol === "admin" ? $maestros : []
]);
