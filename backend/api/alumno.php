<?php
// backend/api/alumno.php   (solo rol alumno)
//
// GET  ?ciclo=2026-2      → perfil, materias, resumen e historial del ciclo
// POST accion=registrar_pin  (pin)          → registra asistencia con PIN / QR
// POST accion=unirse_clase   (codigo_clase) → se inscribe a una clase con su código
require __DIR__ . "/../config/funciones.php";
requerir_rol("alumno");

$num_control = $_SESSION["username"] ?? "";

// Perfil del alumno
$stmt = $conn->prepare("SELECT id, num_control, nombre, carrera FROM alumnos WHERE num_control = ? LIMIT 1");
$stmt->bind_param("s", $num_control);
$stmt->execute();
$alumno    = $stmt->get_result()->fetch_assoc();
$alumno_id = $alumno ? (int)$alumno["id"] : 0;

// ============================================================
// ACCIONES (POST)
// ============================================================
if (es_post()) {

    // 1. Unirse a una clase mediante su código
    if (accion() === "unirse_clase") {
        $codigo = strtoupper(trim($_POST["codigo_clase"] ?? ""));
        if ($codigo === "") {
            responder_error("Escribe un código de clase válido.");
        }

        $stmt = $conn->prepare("SELECT id, nombre_materia, grupo, ciclo_escolar FROM clases WHERE UPPER(codigo_clase) = ? LIMIT 1");
        $stmt->bind_param("s", $codigo);
        $stmt->execute();
        $clase = $stmt->get_result()->fetch_assoc();

        if (!$clase) {
            responder_error("No se encontró ninguna clase con el código '$codigo'.");
        }

        $cid = (int)$clase["id"];
        $stmt = $conn->prepare("SELECT 1 FROM clase_alumnos WHERE clase_id = ? AND alumno_id = ? LIMIT 1");
        $stmt->bind_param("ii", $cid, $alumno_id);
        $stmt->execute();
        if ($stmt->get_result()->fetch_assoc()) {
            responder_error("Ya estás inscrito en " . $clase["nombre_materia"] . ".");
        }

        $stmt = $conn->prepare("INSERT INTO clase_alumnos (clase_id, alumno_id) VALUES (?, ?)");
        $stmt->bind_param("ii", $cid, $alumno_id);
        $stmt->execute();

        // "ciclo" sirve para que la página cambie al ciclo de esa clase
        responder_exito(
            "Te uniste a " . $clase["nombre_materia"] . " (Grupo " . $clase["grupo"] . " · Ciclo " . $clase["ciclo_escolar"] . ").",
            ["ciclo" => $clase["ciclo_escolar"]]
        );
    }

    // 2. Registrar asistencia con PIN / QR
    if (accion() === "registrar_pin") {
        $pin = trim($_POST["pin"] ?? "");

        $stmt = $conn->prepare("
            SELECT s.clase_id, s.fecha, c.nombre_materia, c.ciclo_escolar
            FROM sesiones_asistencia s
            JOIN clases c ON s.clase_id = c.id
            WHERE s.pin = ? AND s.activa = 1 AND s.expira_en >= NOW()
            LIMIT 1
        ");
        $stmt->bind_param("s", $pin);
        $stmt->execute();
        $ses = $stmt->get_result()->fetch_assoc();

        if (!$ses) {
            responder_error("PIN inválido o el tiempo de registro ya expiró.");
        }

        $cid   = (int)$ses["clase_id"];
        $fecha = $ses["fecha"];
        $ciclo = $ses["ciclo_escolar"];

        // El alumno debe estar inscrito en esa clase
        $stmt = $conn->prepare("SELECT 1 FROM clase_alumnos WHERE clase_id = ? AND alumno_id = ? LIMIT 1");
        $stmt->bind_param("ii", $cid, $alumno_id);
        $stmt->execute();
        if (!$stmt->get_result()->fetch_assoc()) {
            responder_error("No estás inscrito en la clase correspondiente a este PIN.");
        }

        // Si ya tiene registro ese día se actualiza; si no, se inserta
        $stmt = $conn->prepare("SELECT id FROM asistencias WHERE alumno_id = ? AND clase_id = ? AND fecha = ? LIMIT 1");
        $stmt->bind_param("iis", $alumno_id, $cid, $fecha);
        $stmt->execute();
        $ya = $stmt->get_result()->fetch_assoc();

        if ($ya) {
            $stmt = $conn->prepare("UPDATE asistencias SET estado = 'asistencia', comentario = 'Registro por QR/PIN' WHERE id = ?");
            $stmt->bind_param("i", $ya["id"]);
        } else {
            $stmt = $conn->prepare("INSERT INTO asistencias (alumno_id, fecha, estado, comentario, clase_id, ciclo_escolar) VALUES (?, ?, 'asistencia', 'Registro por QR/PIN', ?, ?)");
            $stmt->bind_param("isis", $alumno_id, $fecha, $cid, $ciclo);
        }
        $stmt->execute();

        responder_exito("¡Asistencia registrada en " . $ses["nombre_materia"] . " (" . $fecha . ")!");
    }

    responder_error("Acción no válida.");
}

// ============================================================
// CONSULTA (GET)
// ============================================================
$ciclo = ciclo_valido($_GET["ciclo"] ?? CICLO_DEFAULT);

// Materias inscritas en el ciclo
$stmt = $conn->prepare("
    SELECT c.nombre_materia, c.grupo, c.horario, u.nombre_completo AS maestro
    FROM clase_alumnos ca
    JOIN clases c ON ca.clase_id = c.id
    JOIN usuarios u ON c.maestro_id = u.id
    WHERE ca.alumno_id = ? AND c.ciclo_escolar = ?
    ORDER BY c.nombre_materia ASC
");
$stmt->bind_param("is", $alumno_id, $ciclo);
$stmt->execute();
$materias = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);

// Historial del ciclo
$stmt = $conn->prepare("
    SELECT a.fecha, a.estado, a.comentario, c.nombre_materia
    FROM asistencias a
    LEFT JOIN clases c ON a.clase_id = c.id
    WHERE a.alumno_id = ? AND a.ciclo_escolar = ?
    ORDER BY a.fecha DESC, a.id DESC
");
$stmt->bind_param("is", $alumno_id, $ciclo);
$stmt->execute();
$historial = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);

responder([
    "ciclo"  => $ciclo,
    "ciclos" => CICLOS,
    "perfil" => [
        "nombre"      => $alumno["nombre"] ?? $_SESSION["nombre"],
        "num_control" => $alumno["num_control"] ?? $num_control,
        "carrera"     => $alumno["carrera"] ?? "No asignada"
    ],
    "materias"  => $materias,
    "resumen"   => calcular_resumen($conn, $ciclo, $alumno_id),
    "historial" => $historial
]);
