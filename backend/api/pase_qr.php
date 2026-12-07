<?php
// backend/api/pase_qr.php   (rol maestro o admin) — pase de lista rápido con QR / PIN
//
// GET  ?clase_id=2&fecha=2026-12-01 → datos de la clase y sesión QR activa (si hay)
// GET  ?sesion_id=15                → estado en vivo: segundos restantes y alumnos presentes
// POST accion=iniciar               → genera PIN nuevo (clase_id, fecha, minutos)
// POST accion=cerrar                → cierra la sesión y marca falta a los ausentes
require __DIR__ . "/../config/funciones.php";
requerir_rol("maestro", "admin");

// ============================================================
// ESTADO EN VIVO (lo consulta la página cada 3 segundos)
// ============================================================
if (isset($_GET["sesion_id"])) {
    $sid = (int)$_GET["sesion_id"];

    $stmt = $conn->prepare("
        SELECT clase_id, fecha, activa, GREATEST(0, TIMESTAMPDIFF(SECOND, NOW(), expira_en)) AS segundos
        FROM sesiones_asistencia WHERE id = ?
    ");
    $stmt->bind_param("i", $sid);
    $stmt->execute();
    $ses = $stmt->get_result()->fetch_assoc();

    if (!$ses) {
        responder_error("La sesión no existe.", 404);
    }

    $cid = (int)$ses["clase_id"];
    $fec = $ses["fecha"];

    $stmt = $conn->prepare("SELECT COUNT(*) AS t FROM clase_alumnos WHERE clase_id = ?");
    $stmt->bind_param("i", $cid);
    $stmt->execute();
    $total = (int)$stmt->get_result()->fetch_assoc()["t"];

    $stmt = $conn->prepare("
        SELECT al.num_control, al.nombre
        FROM asistencias a
        JOIN alumnos al ON a.alumno_id = al.id
        WHERE a.clase_id = ? AND a.fecha = ? AND a.estado = 'asistencia'
        ORDER BY a.id DESC
    ");
    $stmt->bind_param("is", $cid, $fec);
    $stmt->execute();

    responder([
        "segundos"  => (int)$ses["segundos"],
        "activa"    => (int)$ses["activa"],
        "total"     => $total,
        "presentes" => $stmt->get_result()->fetch_all(MYSQLI_ASSOC)
    ]);
}

// ============================================================
// Datos comunes: clase y fecha
// ============================================================
$clase_id = (int)($_GET["clase_id"] ?? ($_POST["clase_id"] ?? 0));
$fecha    = fecha_valida($_GET["fecha"] ?? ($_POST["fecha"] ?? null));

$stmt = $conn->prepare("SELECT nombre_materia, grupo, horario, ciclo_escolar FROM clases WHERE id = ?");
$stmt->bind_param("i", $clase_id);
$stmt->execute();
$clase = $stmt->get_result()->fetch_assoc();

if (!$clase) {
    responder_error("La clase no existe.", 404);
}
$ciclo_clase = $clase["ciclo_escolar"];

// ============================================================
// ACCIONES (POST)
// ============================================================
if (es_post()) {

    // 1. Iniciar pase de lista: genera PIN y limpia sesiones viejas
    if (accion() === "iniciar") {
        $minutos = (int)($_POST["minutos"] ?? 5);
        if ($minutos < 1 || $minutos > 30) $minutos = 5;

        // Auto-limpieza: sesiones QR expiradas hace más de 7 días
        $conn->query("DELETE FROM sesiones_asistencia WHERE expira_en < DATE_SUB(NOW(), INTERVAL 7 DAY)");

        // Desactivar sesiones previas de esta clase y fecha
        $stmt = $conn->prepare("UPDATE sesiones_asistencia SET activa = 0 WHERE clase_id = ? AND fecha = ?");
        $stmt->bind_param("is", $clase_id, $fecha);
        $stmt->execute();

        // PIN aleatorio de 6 dígitos
        $pin = str_pad((string)random_int(0, 999999), 6, "0", STR_PAD_LEFT);

        $stmt = $conn->prepare("
            INSERT INTO sesiones_asistencia (clase_id, fecha, pin, expira_en, activa)
            VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE), 1)
        ");
        $stmt->bind_param("issi", $clase_id, $fecha, $pin, $minutos);
        $stmt->execute();
        responder_exito("Pase de lista iniciado por $minutos minutos.");
    }

    // 2. Cerrar sesión y marcar FALTA automática a los ausentes
    if (accion() === "cerrar") {
        $sid = (int)($_POST["sesion_id"] ?? 0);
        $stmt = $conn->prepare("UPDATE sesiones_asistencia SET activa = 0 WHERE id = ?");
        $stmt->bind_param("i", $sid);
        $stmt->execute();

        // Falta para los inscritos que no tienen registro ese día en esta clase
        $stmt = $conn->prepare("
            INSERT INTO asistencias (alumno_id, fecha, estado, comentario, clase_id, ciclo_escolar)
            SELECT ca.alumno_id, ?, 'falta', 'Falta automática (sin registro QR/PIN)', ?, ?
            FROM clase_alumnos ca
            WHERE ca.clase_id = ?
              AND NOT EXISTS (
                  SELECT 1 FROM asistencias a
                  WHERE a.alumno_id = ca.alumno_id AND a.clase_id = ? AND a.fecha = ?
              )
        ");
        $stmt->bind_param("sisiis", $fecha, $clase_id, $ciclo_clase, $clase_id, $clase_id, $fecha);
        $stmt->execute();
        $faltas = $stmt->affected_rows;

        responder_exito("Pase de lista cerrado. Se marcaron $faltas falta(s) automática(s) a los ausentes.");
    }

    responder_error("Acción no válida.");
}

// ============================================================
// CONSULTA (GET): ¿hay una sesión activa ahora?
// ============================================================
$stmt = $conn->prepare("
    SELECT id, pin, GREATEST(0, TIMESTAMPDIFF(SECOND, NOW(), expira_en)) AS segundos
    FROM sesiones_asistencia
    WHERE clase_id = ? AND fecha = ? AND activa = 1 AND expira_en >= NOW()
    ORDER BY id DESC LIMIT 1
");
$stmt->bind_param("is", $clase_id, $fecha);
$stmt->execute();
$sesion = $stmt->get_result()->fetch_assoc();

if ($sesion) {
    $sesion["id"]       = (int)$sesion["id"];
    $sesion["segundos"] = (int)$sesion["segundos"];
}

responder([
    "clase_id" => $clase_id,
    "fecha"    => $fecha,
    "clase"    => $clase,
    "sesion"   => $sesion   // null si no hay sesión activa
]);
