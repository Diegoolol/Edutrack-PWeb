# EdúTrack · Control de asistencias escolares

Sistema web para registrar y consultar asistencias, separado en **frontend**, **backend** y **base de datos**.

## Estructura del proyecto

```
ProgramacionWeb/
├── index.html              → redirige a frontend/index.html
│
├── frontend/               ← LO QUE VE EL USUARIO (HTML, CSS, JS)
│   ├── index.html          Página principal (slider, cifras, cómo funciona, noticias,
│   │                       accesos rápidos por rol, calendario, resumen)
│   ├── login.html          Inicio de sesión
│   ├── admin.html          Panel del administrador (maestros, alumnos, mantenimiento)
│   ├── clases.html         Mis Clases (maestro) / Gestión de Clases (admin)
│   ├── panel.html          Pase de lista manual
│   ├── pase_qr.html        Pase de lista rápido con QR / PIN
│   ├── alumno.html         Portal del alumno
│   ├── css/                styles.css, style-login.css
│   ├── js/
│   │   ├── comun.js        Funciones compartidas (fetch a la API, sesión, mensajes)
│   │   ├── slider.js       Carrusel de la página principal
│   │   ├── index.js, login.js, admin.js, clases.js,
│   │   ├── panel.js, pase_qr.js, alumno.js   (un JS por página)
│   │   └── html5-qrcode.min.js   Librería para leer códigos QR
│   ├── img/logo.png
│   ├── manifest.json, sw.js      (app instalable / PWA)
│
├── backend/                ← LÓGICA Y ACCESO A DATOS (PHP)
│   ├── config/
│   │   ├── conexion.php    Datos de conexión a MySQL
│   │   └── funciones.php   Sesión, respuestas JSON, permisos por rol, utilidades
│   └── api/                Cada archivo responde SOLO JSON (nunca HTML)
│       ├── sesion.php      ¿Hay sesión? ¿quién es el usuario?
│       ├── login.php       Iniciar sesión
│       ├── logout.php      Cerrar sesión
│       ├── cuenta.php      Cambiar contraseña
│       ├── resumen.php     Resumen de asistencias (página principal)
│       ├── estadisticas.php Cifras de la página principal (admin: todo · maestro: sus clases)
│       ├── admin.php       Maestros, alumnos y limpieza por ciclo
│       ├── clases.php      Clases e inscripciones
│       ├── asistencias.php Pase de lista manual
│       ├── pase_qr.php     Sesiones QR / PIN
│       └── alumno.php      Datos del alumno, registrar PIN, unirse a clase
│
└── bd/
    └── edutrack.sql        Estructura y datos de la base de datos
```

## Cómo funciona (flujo frontend ↔ backend)

```
 Navegador                          Servidor
 ─────────                          ────────
 admin.html  (solo estructura)
     │
     │  admin.js: fetch("../backend/api/admin.php?ciclo=2026-2")
     ├────────────────────────────────►  admin.php
     │                                    ├─ revisa sesión y rol (funciones.php)
     │                                    ├─ consulta MySQL (conexion.php)
     │   { "maestros": [...], ... }       └─ responde JSON
     ◄────────────────────────────────┤
     │
 admin.js arma la tabla con esos datos
```

1. Las páginas `.html` solo tienen la **estructura** (encabezado, menú, tarjetas vacías).
2. El JavaScript de cada página pide los datos con `fetch()` a un archivo de `backend/api/`.
3. El PHP valida la sesión, consulta la base de datos y responde **JSON**.
4. El JavaScript recibe el JSON y llena tablas, contadores y listas.

### Formularios

- **Formularios que guardan datos** llevan el atributo `data-api`, por ejemplo
  `<form data-api="clases.php">`. `comun.js` los envía con `fetch` (sin recargar la página),
  muestra el mensaje de la API y vuelve a cargar los datos.
  Con `data-confirmar="¿Seguro?"` se pide confirmación antes de enviar.
- **Filtros** (ciclo escolar, fecha) son formularios `GET` normales: recargan la página
  con `?ciclo=` o `?fecha=` en la URL y el JS lee ese parámetro.

### Formato de las respuestas JSON

- Consultas (GET): devuelven los datos directamente, por ejemplo `{ "ciclo": "2026-2", "clases": [...] }`.
- Acciones (POST): `{ "ok": true, "tipo": "exito", "mensaje": "Clase eliminada." }`
  o `{ "ok": false, "tipo": "error", "mensaje": "..." }`.
- Códigos HTTP: `401` sin sesión (el frontend manda al login), `403` rol sin permiso,
  `400` dato inválido, `500` error del servidor.

## Instalación (XAMPP)

1. Copia la carpeta `ProgramacionWeb` dentro de `C:\xampp\htdocs\`.
2. Inicia **Apache** y **MySQL** desde el panel de XAMPP.
3. En phpMyAdmin crea la base `edutrack` e importa `bd/edutrack.sql`.
4. Si tu MySQL tiene otro usuario o contraseña, cámbialos en `backend/config/conexion.php`.
5. Abre `http://localhost/ProgramacionWeb/`.

> Importante: el frontend debe abrirse **desde el servidor** (`http://localhost/...`),
> no con doble clic en el `.html`, porque el `fetch()` necesita llegar a los PHP.

### Usuarios de prueba (incluidos en `edutrack.sql`)

| Rol     | Usuario       | Contraseña |
|---------|---------------|------------|
| Admin   | `admin`       | `admin123` |
| Maestro | `jesus.balan` | `1234`     |
| Alumno  | `23530244`    | `23530244` |

## Endpoints de la API

| Archivo           | Rol            | GET (consulta)                                   | POST `accion=`                                                                 |
|-------------------|----------------|--------------------------------------------------|--------------------------------------------------------------------------------|
| `sesion.php`      | cualquiera     | estado de la sesión                              | —                                                                              |
| `login.php`       | cualquiera     | —                                                | (username, password, rol)                                                      |
| `logout.php`      | cualquiera     | —                                                | (sin acción)                                                                   |
| `cuenta.php`      | con sesión     | —                                                | `cambiar_pass`                                                                 |
| `resumen.php`     | con sesión     | `?ciclo=` (alumno: suyo · maestro: sus clases · admin: todo) | —                                                                              |
| `estadisticas.php`| admin, maestro | `?ciclo=` admin: totales del sistema · maestro: solo sus clases | —                                               |
| `admin.php`       | admin          | `?ciclo=` maestros, alumnos, carreras            | `crear_maestro`, `crear_alumno`, `reset_maestro`, `reset_alumno`, `eliminar_maestro`, `eliminar_alumno`, `limpiar_ciclo` |
| `clases.php`      | maestro, admin | `?ciclo=` clases con inscritos                   | `crear_clase`, `asignar_alumno`, `quitar_alumno`, `eliminar_clase`             |
| `asistencias.php` | maestro, admin | `?clase_id=&fecha=` lista del día + historial    | `guardar_asistencia`                                                           |
| `pase_qr.php`     | maestro, admin | `?clase_id=&fecha=` sesión activa · `?sesion_id=` presentes en vivo | `iniciar`, `cerrar`                                  |
| `alumno.php`      | alumno         | `?ciclo=` perfil, materias, resumen, historial   | `registrar_pin`, `unirse_clase`                                                |

## Personalizar la página principal

- **Slider:** cada diapositiva es un `<article class="slide">` dentro de `#slider` en `index.html`.
  Para agregar otra, copia uno; los puntos se crean solos. El atributo `data-acento`
  (`""`, `"verde"` o `"ambar"`) define el color de la franja superior. El tiempo de cambio está en `iniciarSlider("slider")` (6000 ms por defecto).
- **Calendario escolar:** las fechas de `index.html` son de ejemplo. Cambia el texto y el atributo
  `data-fecha="AAAA-MM-DD"`; las fechas que ya pasaron se ven atenuadas automáticamente.

## Pendientes recomendados

- **Contraseñas cifradas:** hoy se guardan en texto plano. Lo correcto es guardarlas con
  `password_hash()` y validarlas con `password_verify()` en `login.php` y `cuenta.php`
  (hay que actualizar también las contraseñas existentes en la base de datos).
