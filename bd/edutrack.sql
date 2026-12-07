-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 02-12-2026 a las 00:24:47
-- Versión del servidor: 10.4.32-MariaDB
-- Versión de PHP: 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `edutrack`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `alumnos`
--

CREATE TABLE `alumnos` (
  `id` int(11) NOT NULL,
  `num_control` varchar(20) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `carrera` varchar(100) NOT NULL DEFAULT 'Ing. en Sistemas Computacionales'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `alumnos`
--

INSERT INTO `alumnos` (`id`, `num_control`, `nombre`, `carrera`) VALUES
(6, '23530244', 'Javier Osvaldo Difo Adames', 'Ing. en Sistemas Computacionales'),
(7, '23530254', 'Luis Osvaldo Garcia Zamudio', 'Ingeniera en sistemas computacionales'),
(8, '23530229', 'Carlos Abraham Canche Sabido', 'Ing. En sistemas computacionales'),
(9, '23530353', 'Omar Velazquez Sanches', 'Ingeniera en sistemas computacionales'),
(10, '23530251', 'Luis Felipe Gamas Lopez', 'Ingeniera en sistemas computacionales'),
(11, '23530261', 'Kristhian Raul Gonzales Hernandez', 'Ingeniera en sistemas computacionales'),
(12, '23530221', 'Katia Angeles Lopez', 'Ingeniera en sistemas computacionales'),
(13, '23530283', 'Ryan Lopez Gonzalez', 'Ingeniera en sistemas computacionales'),
(14, '23530270', 'Diego Bernardo Herrera Garcia', 'Ing. En sistemas computacionales');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `asistencias`
--

CREATE TABLE `asistencias` (
  `id` int(11) NOT NULL,
  `alumno_id` int(11) NOT NULL,
  `fecha` date NOT NULL,
  `estado` enum('asistencia','falta','retardo','justificada') NOT NULL,
  `clase_id` int(11) DEFAULT NULL,
  `comentario` varchar(255) DEFAULT '',
  `ciclo_escolar` varchar(20) NOT NULL DEFAULT '2026-2'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `asistencias`
--

INSERT INTO `asistencias` (`id`, `alumno_id`, `fecha`, `estado`, `clase_id`, `comentario`, `ciclo_escolar`) VALUES
(2, 6, '2026-11-29', 'asistencia', 2, 'Registro por QR/PIN', '2026-2'),
(6, 6, '2026-11-28', 'asistencia', 2, '', '2026-2'),
(10, 6, '2026-11-21', 'asistencia', 2, '', '2026-2'),
(13, 6, '2026-11-30', 'asistencia', 2, 'Registro por QR/PIN', '2026-2'),
(17, 6, '2026-11-30', 'asistencia', 4, 'Registro por QR/PIN', '2026-2'),
(18, 6, '2026-11-30', 'asistencia', 5, 'Registro por QR/PIN', '2026-2'),
(19, 7, '2026-11-30', 'asistencia', 6, 'Registro por QR/PIN', '2026-2'),
(22, 6, '2026-11-30', 'falta', 6, 'Falta automática (sin registro QR/PIN)', '2026-2'),
(23, 6, '2026-12-01', 'asistencia', 7, 'Registro por QR/PIN', '2026-2'),
(24, 7, '2026-12-01', 'asistencia', 7, 'Registro por QR/PIN', '2026-2'),
(25, 7, '2026-12-02', 'asistencia', 7, 'Registro por QR/PIN', '2026-2'),
(26, 6, '2026-12-02', 'falta', 7, 'Falta automática (sin registro QR/PIN)', '2026-2'),
(27, 7, '2026-12-01', 'asistencia', 9, 'Registro por QR/PIN', '2026-2'),
(28, 8, '2026-12-01', 'asistencia', 9, 'Registro por QR/PIN', '2026-2'),
(29, 13, '2026-12-01', 'asistencia', 9, 'Registro por QR/PIN', '2026-2'),
(30, 9, '2026-12-01', 'falta', 9, 'Falta automática (sin registro QR/PIN)', '2026-2'),
(31, 11, '2026-12-01', 'falta', 9, 'Falta automática (sin registro QR/PIN)', '2026-2'),
(32, 12, '2026-12-01', 'falta', 9, 'Falta automática (sin registro QR/PIN)', '2026-2');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `clases`
--

CREATE TABLE `clases` (
  `id` int(11) NOT NULL,
  `nombre_materia` varchar(100) NOT NULL,
  `grupo` varchar(20) NOT NULL,
  `horario` varchar(100) NOT NULL,
  `maestro_id` int(11) NOT NULL,
  `ciclo_escolar` varchar(20) NOT NULL DEFAULT '2026-2',
  `codigo_clase` varchar(10) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `clases`
--

INSERT INTO `clases` (`id`, `nombre_materia`, `grupo`, `horario`, `maestro_id`, `ciclo_escolar`, `codigo_clase`) VALUES
(2, 'Programacion web', '2', 'Martes y Jueves 6-8', 1, '2026-2', '201C68'),
(7, 'Programacion web-os', 'c5', 'Sabados y Domingo 9-10AM', 1, '2026-2', '54F863'),
(8, 'Redes computacionales', '6c', 'lun a vier 14:00-15:00', 6, '2026-2', 'B30A51'),
(9, 'Programacion web-os g', 'C5', 'Sabados y Domingo 9-10PM', 1, '2026-2', '733C79');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `clase_alumnos`
--

CREATE TABLE `clase_alumnos` (
  `id` int(11) NOT NULL,
  `clase_id` int(11) NOT NULL,
  `alumno_id` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `clase_alumnos`
--

INSERT INTO `clase_alumnos` (`id`, `clase_id`, `alumno_id`) VALUES
(3, 2, 6),
(16, 2, 7),
(17, 7, 6),
(18, 7, 7),
(19, 8, 7),
(22, 9, 7),
(20, 9, 8),
(21, 9, 9),
(23, 9, 11),
(24, 9, 12),
(25, 9, 13);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `sesiones_asistencia`
--

CREATE TABLE `sesiones_asistencia` (
  `id` int(11) NOT NULL,
  `clase_id` int(11) NOT NULL,
  `fecha` date NOT NULL,
  `pin` varchar(6) NOT NULL,
  `expira_en` datetime NOT NULL,
  `activa` tinyint(1) NOT NULL DEFAULT 1,
  `creada_en` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `sesiones_asistencia`
--

INSERT INTO `sesiones_asistencia` (`id`, `clase_id`, `fecha`, `pin`, `expira_en`, `activa`, `creada_en`) VALUES
(1, 2, '2026-11-30', '520028', '2026-11-30 00:31:37', 0, '2026-11-30 05:21:37'),
(2, 2, '2026-11-30', '741183', '2026-11-30 07:52:19', 0, '2026-11-30 12:47:19'),
(3, 2, '2026-11-30', '819741', '2026-11-30 07:52:35', 0, '2026-11-30 12:47:35'),
(4, 2, '2026-11-30', '970445', '2026-11-30 07:53:51', 0, '2026-11-30 12:48:51'),
(5, 2, '2026-11-29', '138438', '2026-11-30 07:54:20', 0, '2026-11-30 12:49:20'),
(11, 7, '2026-12-01', '217229', '2026-11-30 18:05:50', 0, '2026-11-30 23:00:50'),
(12, 7, '2026-12-01', '490758', '2026-11-30 18:17:15', 0, '2026-11-30 23:12:15'),
(13, 7, '2026-12-01', '784971', '2026-11-30 18:22:49', 1, '2026-11-30 23:17:49'),
(14, 7, '2026-12-02', '163304', '2026-11-30 18:24:12', 0, '2026-11-30 23:19:12'),
(15, 9, '2026-12-01', '703084', '2026-11-30 18:44:56', 0, '2026-11-30 23:39:56'),
(16, 9, '2026-12-01', '535834', '2026-11-30 18:50:31', 0, '2026-11-30 23:45:31'),
(17, 9, '2026-12-01', '267412', '2026-12-01 17:42:00', 0, '2026-12-01 22:39:00');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `usuarios`
--

CREATE TABLE `usuarios` (
  `id` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `nombre_completo` varchar(100) NOT NULL,
  `rol` enum('maestro','alumno','admin') NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `usuarios`
--

INSERT INTO `usuarios` (`id`, `username`, `password`, `nombre_completo`, `rol`) VALUES
(1, 'jesus.balan', '1234', 'Ing. Jesús Jomeni Balán Mendoza', 'maestro'),
(2, 'admin', 'admin123', 'Administrador EdúTrack', 'admin'),
(4, '23530244', '23530244', 'Javier Osvaldo Difo Adames', 'alumno'),
(5, '23530254', 'luis', 'Luis Osvaldo Garcia Zamudio', 'alumno'),
(6, 'Longoria.fernando', 'soyputo', 'Ing. Fernando Longoria Lira', 'maestro'),
(7, '23530229', '23530229', 'Carlos Abraham Canche Sabido', 'alumno'),
(8, '23530353', '23530353', 'Omar Velazquez Sanches', 'alumno'),
(9, '23530251', '23530251', 'Luis Felipe Gamas Lopez', 'alumno'),
(10, '23530261', '23530261', 'Kristhian Raul Gonzales Hernandez', 'alumno'),
(11, '23530221', '23530221', 'Katia Angeles Lopez', 'alumno'),
(12, '23530283', '23530283', 'Ryan Lopez Gonzalez', 'alumno'),
(13, '23530270', '23530270', 'Diego Bernardo Herrera Garcia', 'alumno');

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `alumnos`
--
ALTER TABLE `alumnos`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `num_control` (`num_control`);

--
-- Indices de la tabla `asistencias`
--
ALTER TABLE `asistencias`
  ADD PRIMARY KEY (`id`),
  ADD KEY `alumno_id` (`alumno_id`);

--
-- Indices de la tabla `clases`
--
ALTER TABLE `clases`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `codigo_clase` (`codigo_clase`),
  ADD KEY `maestro_id` (`maestro_id`);

--
-- Indices de la tabla `clase_alumnos`
--
ALTER TABLE `clase_alumnos`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unico_alumno_clase` (`clase_id`,`alumno_id`),
  ADD KEY `alumno_id` (`alumno_id`);

--
-- Indices de la tabla `sesiones_asistencia`
--
ALTER TABLE `sesiones_asistencia`
  ADD PRIMARY KEY (`id`),
  ADD KEY `clase_id` (`clase_id`);

--
-- Indices de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `alumnos`
--
ALTER TABLE `alumnos`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT de la tabla `asistencias`
--
ALTER TABLE `asistencias`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=33;

--
-- AUTO_INCREMENT de la tabla `clases`
--
ALTER TABLE `clases`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT de la tabla `clase_alumnos`
--
ALTER TABLE `clase_alumnos`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=26;

--
-- AUTO_INCREMENT de la tabla `sesiones_asistencia`
--
ALTER TABLE `sesiones_asistencia`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=18;

--
-- AUTO_INCREMENT de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `asistencias`
--
ALTER TABLE `asistencias`
  ADD CONSTRAINT `asistencias_ibfk_1` FOREIGN KEY (`alumno_id`) REFERENCES `alumnos` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `clases`
--
ALTER TABLE `clases`
  ADD CONSTRAINT `clases_ibfk_1` FOREIGN KEY (`maestro_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `clase_alumnos`
--
ALTER TABLE `clase_alumnos`
  ADD CONSTRAINT `clase_alumnos_ibfk_1` FOREIGN KEY (`clase_id`) REFERENCES `clases` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `clase_alumnos_ibfk_2` FOREIGN KEY (`alumno_id`) REFERENCES `alumnos` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `sesiones_asistencia`
--
ALTER TABLE `sesiones_asistencia`
  ADD CONSTRAINT `sesiones_asistencia_ibfk_1` FOREIGN KEY (`clase_id`) REFERENCES `clases` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
