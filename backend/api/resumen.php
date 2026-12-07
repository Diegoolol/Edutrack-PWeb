<?php
// GET backend/api/resumen.php?ciclo=2026-2
// Resumen de asistencias que se muestra en la página principal.
// - Alumno: solo sus asistencias.
// - Maestro: solo las de sus clases.
// - Admin: las de todos los alumnos.
require __DIR__ . "/../config/funciones.php";
requerir_rol();

$ciclo = ciclo_valido($_GET["ciclo"] ?? CICLO_DEFAULT);

if ($_SESSION["rol"] === "alumno" && !empty($_SESSION["username"])) {
    $titulo    = "Mi resumen del ciclo";
    $alumno_id = alumno_id_por_control($conn, $_SESSION["username"]);
    $resumen   = calcular_resumen($conn, $ciclo, $alumno_id);
} elseif ($_SESSION["rol"] === "maestro") {
    $titulo  = "Resumen de mis clases";
    $resumen = calcular_resumen($conn, $ciclo, null, (int)$_SESSION["usuario_id"]);
} else {
    $titulo  = "Resumen del ciclo";
    $resumen = calcular_resumen($conn, $ciclo);
}

responder([
    "titulo"  => $titulo,
    "ciclo"   => $ciclo,
    "ciclos"  => CICLOS,
    "resumen" => $resumen
]);
