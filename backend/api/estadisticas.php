<?php
// GET backend/api/estadisticas.php?ciclo=2026-2
// Cifras de la página principal. Cada rol ve solo lo que le corresponde:
//   - admin:   totales de todo el sistema
//   - maestro: solo lo de SUS clases
// Alumnos e invitados no tienen acceso.
require __DIR__ . "/../config/funciones.php";
requerir_rol("admin", "maestro");

$ciclo = ciclo_valido($_GET["ciclo"] ?? CICLO_DEFAULT);

if ($_SESSION["rol"] === "admin") {
    $alumnos  = (int)$conn->query("SELECT COUNT(*) AS t FROM alumnos")->fetch_assoc()["t"];
    $maestros = (int)$conn->query("SELECT COUNT(*) AS t FROM usuarios WHERE rol = 'maestro'")->fetch_assoc()["t"];

    $stmt = $conn->prepare("SELECT COUNT(*) AS t FROM clases WHERE ciclo_escolar = ?");
    $stmt->bind_param("s", $ciclo);
    $stmt->execute();
    $clases = (int)$stmt->get_result()->fetch_assoc()["t"];

    $resumen = calcular_resumen($conn, $ciclo);

    responder([
        "alcance"    => "admin",
        "ciclo"      => $ciclo,
        "alumnos"    => $alumnos,
        "maestros"   => $maestros,
        "clases"     => $clases,
        "porcentaje" => $resumen["porcentaje"]
    ]);
}

// ---------- Maestro: solo sus clases ----------
$maestro_id = (int)$_SESSION["usuario_id"];

// Alumnos distintos inscritos en sus clases del ciclo
$stmt = $conn->prepare("
    SELECT COUNT(DISTINCT ca.alumno_id) AS t
    FROM clase_alumnos ca
    JOIN clases c ON ca.clase_id = c.id
    WHERE c.maestro_id = ? AND c.ciclo_escolar = ?
");
$stmt->bind_param("is", $maestro_id, $ciclo);
$stmt->execute();
$alumnos = (int)$stmt->get_result()->fetch_assoc()["t"];

$stmt = $conn->prepare("SELECT COUNT(*) AS t FROM clases WHERE maestro_id = ? AND ciclo_escolar = ?");
$stmt->bind_param("is", $maestro_id, $ciclo);
$stmt->execute();
$clases = (int)$stmt->get_result()->fetch_assoc()["t"];

$resumen   = calcular_resumen($conn, $ciclo, null, $maestro_id);
$registros = $resumen["asistencias"] + $resumen["faltas"] + $resumen["retardos"] + $resumen["justificadas"];

responder([
    "alcance"    => "maestro",
    "ciclo"      => $ciclo,
    "alumnos"    => $alumnos,
    "clases"     => $clases,
    "registros"  => $registros,
    "porcentaje" => $resumen["porcentaje"]
]);
