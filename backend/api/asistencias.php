<?php
// backend/api/asistencias.php   (rol maestro o admin) — usado por el Pase de lista manual
//
// GET  ?clase_id=2&fecha=2026-12-01 → alumnos con su estado de ese día + historial
// POST accion=guardar_asistencia    → guarda estado[alumno_id] y comentario[alumno_id]
require __DIR__ . "/../config/funciones.php";
requerir_rol("maestro", "admin");

$clase_id = (int)($_GET["clase_id"] ?? ($_POST["clase_id"] ?? 0));
$fecha    = fecha_valida($_GET["fecha"] ?? ($_POST["fecha"] ?? null));

// ============================================================
// ACCIÓN (POST): guardar o actualizar el pase de lista
// ============================================================
if (es_post()) {
    if (accion() !== "guardar_asistencia") {
        responder_error("Acción no válida.");
    }

    $estados     = $_POST["estado"] ?? [];
    $comentarios = $_POST["comentario"] ?? [];
    $clase_valor = ($clase_id > 0) ? $clase_id : null;
    $guardados   = 0;

    // Ciclo escolar de la clase (por defecto 2026-2)
    $ciclo_clase = CICLO_DEFAULT;
    if ($clase_valor !== null) {
        $stmt_c = $conn->prepare("SELECT ciclo_escolar FROM clases WHERE id = ? LIMIT 1");
        $stmt_c->bind_param("i", $clase_valor);
        $stmt_c->execute();
        $res_c = $stmt_c->get_result()->fetch_assoc();
        if ($res_c) {
            $ciclo_clase = $res_c["ciclo_escolar"];
        }
    }

    foreach ($estados as $alumno_id => $estado) {
        $aid    = (int)$alumno_id;
        $estado = trim($estado);
        $coment = trim($comentarios[$alumno_id] ?? "");

        // "-- Seleccione --" no guarda nada para ese alumno
        if ($estado === "") {
            continue;
        }

        // ¿Ya existe registro para este alumno en esta fecha y clase?
        if ($clase_valor !== null) {
            $stmt_ex = $conn->prepare("SELECT id FROM asistencias WHERE alumno_id = ? AND fecha = ? AND clase_id = ? LIMIT 1");
            $stmt_ex->bind_param("isi", $aid, $fecha, $clase_valor);
        } else {
            $stmt_ex = $conn->prepare("SELECT id FROM asistencias WHERE alumno_id = ? AND fecha = ? AND clase_id IS NULL LIMIT 1");
            $stmt_ex->bind_param("is", $aid, $fecha);
        }
        $stmt_ex->execute();
        $existe = $stmt_ex->get_result()->fetch_assoc();

        if ($existe) {
            $stmt_upd = $conn->prepare("UPDATE asistencias SET estado = ?, comentario = ?, ciclo_escolar = ? WHERE id = ?");
            $stmt_upd->bind_param("sssi", $estado, $coment, $ciclo_clase, $existe["id"]);
            $stmt_upd->execute();
        } else {
            $stmt_ins = $conn->prepare("INSERT INTO asistencias (alumno_id, fecha, estado, comentario, clase_id, ciclo_escolar) VALUES (?, ?, ?, ?, ?, ?)");
            $stmt_ins->bind_param("isssis", $aid, $fecha, $estado, $coment, $clase_valor, $ciclo_clase);
            $stmt_ins->execute();
        }
        $guardados++;
    }

    if ($guardados === 0) {
        responder_error("No seleccionaste ningún estado de asistencia para guardar.");
    }
    responder_exito("Se guardaron $guardados registro(s) para el día $fecha (Ciclo $ciclo_clase).");
}

// ============================================================
// CONSULTA (GET)
// ============================================================

// Datos de la clase y sus alumnos (o todos los alumnos si no hay clase)
$titulo_clase = "Todos los alumnos";
if ($clase_id > 0) {
    $stmt = $conn->prepare("SELECT nombre_materia, grupo, horario, ciclo_escolar FROM clases WHERE id = ?");
    $stmt->bind_param("i", $clase_id);
    $stmt->execute();
    $info = $stmt->get_result()->fetch_assoc();
    if ($info) {
        $titulo_clase = $info["nombre_materia"] . " · Grupo " . $info["grupo"] . " (" . $info["horario"] . ") · Ciclo " . $info["ciclo_escolar"];
    }

    $stmt = $conn->prepare("
        SELECT a.id, a.num_control, a.nombre FROM alumnos a
        JOIN clase_alumnos ca ON a.id = ca.alumno_id
        WHERE ca.clase_id = ?
        ORDER BY a.nombre ASC
    ");
    $stmt->bind_param("i", $clase_id);
    $stmt->execute();
    $alumnos = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
} else {
    $alumnos = $conn->query("SELECT id, num_control, nombre FROM alumnos ORDER BY nombre ASC")->fetch_all(MYSQLI_ASSOC);
}

// Registros ya guardados para la fecha seleccionada
if ($clase_id > 0) {
    $stmt = $conn->prepare("SELECT alumno_id, estado, comentario FROM asistencias WHERE fecha = ? AND clase_id = ?");
    $stmt->bind_param("si", $fecha, $clase_id);
} else {
    $stmt = $conn->prepare("SELECT alumno_id, estado, comentario FROM asistencias WHERE fecha = ? AND clase_id IS NULL");
    $stmt->bind_param("s", $fecha);
}
$stmt->execute();
$registros = [];
foreach ($stmt->get_result()->fetch_all(MYSQLI_ASSOC) as $rf) {
    $registros[$rf["alumno_id"]] = $rf;
}

// A cada alumno se le agrega su estado y comentario de ese día
foreach ($alumnos as &$al) {
    $al["estado"]     = $registros[$al["id"]]["estado"] ?? "";
    $al["comentario"] = $registros[$al["id"]]["comentario"] ?? "";
}
unset($al);

// Historial reciente (últimos 50 registros)
if ($clase_id > 0) {
    $stmt = $conn->prepare("
        SELECT a.fecha, a.estado, a.comentario, al.num_control, al.nombre
        FROM asistencias a
        JOIN alumnos al ON a.alumno_id = al.id
        WHERE a.clase_id = ?
        ORDER BY a.fecha DESC, a.id DESC
        LIMIT 50
    ");
    $stmt->bind_param("i", $clase_id);
    $stmt->execute();
    $historial = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
} else {
    $historial = $conn->query("
        SELECT a.fecha, a.estado, a.comentario, al.num_control, al.nombre
        FROM asistencias a
        JOIN alumnos al ON a.alumno_id = al.id
        ORDER BY a.fecha DESC, a.id DESC
        LIMIT 50
    ")->fetch_all(MYSQLI_ASSOC);
}

responder([
    "clase_id"     => $clase_id,
    "fecha"        => $fecha,
    "titulo_clase" => $titulo_clase,
    "alumnos"      => $alumnos,
    "historial"    => $historial
]);
