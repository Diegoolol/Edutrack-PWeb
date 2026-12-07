<?php
// backend/api/admin.php   (solo rol admin)
//
// GET  ?ciclo=2026-2   → listas de maestros y alumnos con sus totales del ciclo
// POST accion=...      → crear_maestro, crear_alumno, reset_maestro, reset_alumno,
//                        eliminar_maestro, eliminar_alumno, limpiar_ciclo
require __DIR__ . "/../config/funciones.php";
requerir_rol("admin");

// ============================================================
// ACCIONES (POST)
// ============================================================
if (es_post()) {

    // 1. Registrar nuevo maestro
    if (accion() === "crear_maestro") {
        $nombre = trim($_POST["nombre_completo"] ?? "");
        $user   = trim($_POST["username"] ?? "");
        $pass   = trim($_POST["password"] ?? "");

        if ($nombre === "" || $user === "" || $pass === "") {
            responder_error("Completa todos los campos.");
        }

        $chk = $conn->prepare("SELECT id FROM usuarios WHERE username = ? LIMIT 1");
        $chk->bind_param("s", $user);
        $chk->execute();
        if ($chk->get_result()->fetch_assoc()) {
            responder_error("El nombre de usuario '$user' ya está registrado.");
        }

        $stmt = $conn->prepare("INSERT INTO usuarios (username, password, rol, nombre_completo) VALUES (?, ?, 'maestro', ?)");
        $stmt->bind_param("sss", $user, $pass, $nombre);
        $stmt->execute();
        responder_exito("Maestro '$nombre' registrado correctamente.");
    }

    // 2. Registrar nuevo alumno (crea registro en alumnos + cuenta en usuarios)
    if (accion() === "crear_alumno") {
        $num_control = trim($_POST["num_control"] ?? "");
        $nombre      = trim($_POST["nombre"] ?? "");
        $carrera     = trim($_POST["carrera"] ?? "");

        if ($num_control === "" || $nombre === "" || !in_array($carrera, CARRERAS)) {
            responder_error("Completa todos los campos y selecciona una carrera válida.");
        }

        $chk = $conn->prepare("SELECT id FROM alumnos WHERE num_control = ? LIMIT 1");
        $chk->bind_param("s", $num_control);
        $chk->execute();
        if ($chk->get_result()->fetch_assoc()) {
            responder_error("El número de control '$num_control' ya existe.");
        }

        $stmt_a = $conn->prepare("INSERT INTO alumnos (num_control, nombre, carrera) VALUES (?, ?, ?)");
        $stmt_a->bind_param("sss", $num_control, $nombre, $carrera);
        $stmt_a->execute();

        $stmt_u = $conn->prepare("INSERT INTO usuarios (username, password, rol, nombre_completo) VALUES (?, ?, 'alumno', ?)");
        $stmt_u->bind_param("sss", $num_control, $num_control, $nombre);
        $stmt_u->execute();

        responder_exito("Alumno '$nombre' creado. Usuario y contraseña inicial: $num_control.");
    }

    // 3. Restablecer contraseña de maestro (a '1234')
    if (accion() === "reset_maestro") {
        $id_m = (int)($_POST["id_maestro"] ?? 0);
        $stmt = $conn->prepare("UPDATE usuarios SET password = '1234' WHERE id = ? AND rol = 'maestro'");
        $stmt->bind_param("i", $id_m);
        $stmt->execute();
        responder_exito("Contraseña del maestro restablecida a '1234'.");
    }

    // 4. Restablecer contraseña de alumno (a su número de control)
    if (accion() === "reset_alumno") {
        $nc = trim($_POST["num_control"] ?? "");
        $stmt = $conn->prepare("UPDATE usuarios SET password = ? WHERE username = ? AND rol = 'alumno'");
        $stmt->bind_param("ss", $nc, $nc);
        $stmt->execute();
        responder_exito("Contraseña del alumno ($nc) restablecida a su número de control.");
    }

    // 5. Eliminar maestro
    if (accion() === "eliminar_maestro") {
        $id_m = (int)($_POST["id_maestro"] ?? 0);
        $stmt = $conn->prepare("DELETE FROM usuarios WHERE id = ? AND rol = 'maestro'");
        $stmt->bind_param("i", $id_m);
        $stmt->execute();
        responder_exito("Maestro eliminado correctamente.");
    }

    // 6. Eliminar alumno con todo su historial
    if (accion() === "eliminar_alumno") {
        $id_a = (int)($_POST["id_alumno"] ?? 0);
        $nc   = trim($_POST["num_control"] ?? "");

        $stmt = $conn->prepare("DELETE FROM asistencias WHERE alumno_id = ?");
        $stmt->bind_param("i", $id_a);
        $stmt->execute();

        $stmt = $conn->prepare("DELETE FROM clase_alumnos WHERE alumno_id = ?");
        $stmt->bind_param("i", $id_a);
        $stmt->execute();

        $stmt = $conn->prepare("DELETE FROM alumnos WHERE id = ?");
        $stmt->bind_param("i", $id_a);
        $stmt->execute();

        $stmt = $conn->prepare("DELETE FROM usuarios WHERE username = ? AND rol = 'alumno'");
        $stmt->bind_param("s", $nc);
        $stmt->execute();

        responder_exito("Alumno ($nc) y sus registros fueron eliminados.");
    }

    // 7. Limpiar historial de un ciclo escolar (mantenimiento de la BD)
    if (accion() === "limpiar_ciclo") {
        $ciclo_borrar   = $_POST["ciclo_borrar"] ?? "";
        $incluir_clases = isset($_POST["incluir_clases"]);

        if (!in_array($ciclo_borrar, CICLOS)) {
            responder_error("Ciclo escolar no válido.");
        }

        // 7.1 Asistencias del ciclo
        $stmt = $conn->prepare("DELETE FROM asistencias WHERE ciclo_escolar = ?");
        $stmt->bind_param("s", $ciclo_borrar);
        $stmt->execute();
        $borradas_a = $stmt->affected_rows;

        // 7.2 Sesiones QR de las clases de ese ciclo
        $stmt = $conn->prepare("
            DELETE s FROM sesiones_asistencia s
            JOIN clases c ON s.clase_id = c.id
            WHERE c.ciclo_escolar = ?
        ");
        $stmt->bind_param("s", $ciclo_borrar);
        $stmt->execute();
        $borradas_s = $stmt->affected_rows;

        $texto_extra = "";
        if ($incluir_clases) {
            // 7.3 Inscripciones de alumnos en clases de ese ciclo
            $stmt = $conn->prepare("
                DELETE ca FROM clase_alumnos ca
                JOIN clases c ON ca.clase_id = c.id
                WHERE c.ciclo_escolar = ?
            ");
            $stmt->bind_param("s", $ciclo_borrar);
            $stmt->execute();

            // 7.4 Clases de ese ciclo
            $stmt = $conn->prepare("DELETE FROM clases WHERE ciclo_escolar = ?");
            $stmt->bind_param("s", $ciclo_borrar);
            $stmt->execute();
            $texto_extra = " y " . $stmt->affected_rows . " clase(s)";
        }

        responder_exito("Limpieza del ciclo $ciclo_borrar completada: se eliminaron $borradas_a asistencia(s), $borradas_s sesión(es) QR$texto_extra.");
    }

    responder_error("Acción no válida.");
}

// ============================================================
// CONSULTA (GET)
// ============================================================
$ciclo = ciclo_valido($_GET["ciclo"] ?? CICLO_DEFAULT);

$stmt = $conn->prepare("
    SELECT u.id, u.username, u.nombre_completo,
           (SELECT COUNT(*) FROM clases c WHERE c.maestro_id = u.id AND c.ciclo_escolar = ?) AS total_clases
    FROM usuarios u
    WHERE u.rol = 'maestro'
    ORDER BY u.nombre_completo ASC
");
$stmt->bind_param("s", $ciclo);
$stmt->execute();
$maestros = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);

$stmt = $conn->prepare("
    SELECT a.id, a.num_control, a.nombre, a.carrera,
           (SELECT COUNT(*) FROM asistencias asi WHERE asi.alumno_id = a.id AND asi.ciclo_escolar = ?) AS total_registros
    FROM alumnos a
    ORDER BY a.nombre ASC
");
$stmt->bind_param("s", $ciclo);
$stmt->execute();
$alumnos = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);

responder([
    "ciclo"    => $ciclo,
    "ciclos"   => CICLOS,
    "carreras" => CARRERAS,
    "maestros" => $maestros,
    "alumnos"  => $alumnos
]);
