# FTask Web

Aplicación para organizar proyectos, concentrarse con Pomodoros y ver a qué se dedica el tiempo. Es el frontend de [FTask-API](https://github.com/JimmyERC/FTask-API), hecho con Angular 22, signals y sin Zone.js.

La idea nace de [pomodorotimer.online](https://pomodorotimer.online/): un cronómetro a pantalla completa que da gusto mirar. FTask le añade lo que falta alrededor: a qué tarea va cada sesión, cuánto queda y a qué hora se termina.

## Qué se puede hacer

| Sección              | Qué ofrece                                                                                                                                                                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Enfoque**          | Cronómetro a pantalla completa con escenas animadas, sonido y avisos de escritorio. Cada Pomodoro suma en su tarea. Las tareas se eligen, ordenan y completan sin salir de la página. Sin tarea también funciona, pero avisa de que esa sesión no se guarda. |
| **Proyectos**        | Proyectos con tareas estimadas en Pomodoros, que se ordenan arrastrando. La estimación del proyecto es la suma de sus tareas, e indica la hora de fin contando los descansos.                                                                                |
| **Tareas sueltas**   | Tareas con Pomodoros que no necesitan un proyecto. Aquí y en los proyectos, las terminadas se pueden limpiar sin que cambien las métricas.                                                                                                                   |
| **Plantillas**       | Tareas que se repiten, guardadas para añadirlas de una vez a un proyecto o como tareas sueltas.                                                                                                                                                              |
| **Semana**           | Tareas esenciales, generales y no esenciales que se ordenan arrastrando. El domingo a medianoche lo hecho sale de la lista y lo pendiente sigue.                                                                                                             |
| **Metas del año**    | «65 cosas que quiero hacer en 2027», por secciones que se arrastran entre columnas. Lo que se repite cada año se copia solo, y los años terminados quedan de solo lectura.                                                                                   |
| **Métricas**         | Tiempo de enfoque por día o mes, Pomodoros por proyecto, tareas por estado, metas del año y el tiempo que falta.                                                                                                                                             |
| **Perfil y ajustes** | Foto, nombre, zona horaria, contraseña y duración de cada fase.                                                                                                                                                                                              |

Una tarea de la semana o una meta se puede convertir en tarea o en proyecto: sigue en su lista y se marca sola al completarlo.

## Tecnología

- **Angular 22** sin Zone.js: signals, `httpResource`, Signal Forms, `@defer` y transiciones de vista.
- **Spartan UI**, el equivalente a shadcn/ui en Angular, sobre **Tailwind CSS 4** y Angular CDK.
- **Gráficos propios** en HTML y CSS, con teclado, tabla de datos y colores comprobados para daltonismo.
- **Vitest** para los tests.

## Cómo ejecutarlo

Hace falta Node 24 o superior y [FTask-API](https://github.com/JimmyERC/FTask-API) en marcha en `http://localhost:8080`.

```bash
npm install
npm start
```

La aplicación queda en `http://localhost:4200`. Para usar otra API:

```bash
FTASK_API_URL=https://p01--ftask-api--zphkxgfgsvx5.code.run npm start
```

| Comando           | Qué hace                             |
| ----------------- | ------------------------------------ |
| `npm start`       | Servidor de desarrollo               |
| `npm run build`   | Compilación de producción en `dist/` |
| `npm test`        | Tests en modo observador             |
| `npm run test:ci` | Tests una sola vez                   |
| `npm run format`  | Formatea el código                   |

## Arquitectura

La organización es por funcionalidad:

```text
src/app
├── lib/          Infraestructura sin negocio: HTTP, fechas, formularios, almacenamiento
├── components/   Piezas de interfaz compartidas
│   └── ui/       Componentes de Spartan UI
├── features/     Una carpeta por funcionalidad, con sus tipos, API, estado y páginas
│   ├── auth/     Registro, verificación, acceso con contraseña o código, sesión
│   ├── focus/    Cronómetro, escenas, avisos y ajustes de Pomodoro
│   ├── goals/    Metas del año
│   ├── landing/  Portada pública
│   ├── metrics/  Métricas y gráficos
│   ├── plans/    Lo que comparten semana y metas: la fila y la conversión
│   ├── profile/  Perfil
│   ├── projects/ Proyectos y tareas
│   └── week/     Tareas de la semana
└── pages/        Página no encontrada
```

### Decisiones que conviene conocer

- **El cronómetro se guía por el reloj, no por los ticks.** Guarda la hora de fin, así que acierta aunque el navegador congele la pestaña, y un Web Worker avisa a tiempo en segundo plano. Sigue al recargar y es el mismo en todas las pestañas.
- **Un Pomodoro no se pierde por la red.** Cada sesión se guarda en el navegador antes de enviarse y se reintenta al volver la conexión. Las que se cortan antes del primer minuto no se registran.
- **El ciclo hasta el descanso largo lo decide la API.** La web lo pide al empezar cada Pomodoro y solo lo muestra. Si una pausa supera el límite que indica la API, el Pomodoro se descarta: su tiempo queda como interrumpido y empieza uno nuevo.
- **Una sola renovación de sesión a la vez.** La API rota el refresh token y cierra todas las sesiones si uno se reutiliza, así que las pestañas se turnan con Web Locks.
- **Los tokens viven en `localStorage`.** Es lo que permite el contrato actual de la API. La CSP, que solo admite scripts propios, reduce el riesgo de que otro código los lea.
- **Mismo origen siempre.** El navegador llama a `/api` y el servidor (el de desarrollo, Render o nginx) lo reenvía. No hace falta CORS.

## Diseño

La paleta combina naranja intenso `#FF6700` y casi negro `#070D0D`, con blanco y grises fríos entre los dos; el tema oscuro pasa el casi negro al fondo. Todo el texto usa Montserrat. Hay tema claro y oscuro, y las animaciones respetan la preferencia de movimiento reducido del sistema. El logo (`components/logo.ts`) toma sus colores de las variables `--logo-*` de `styles.css`; el icono de la pestaña (`public/favicon.svg`) lleva su propia copia, porque el navegador lo carga aparte.

## Despliegue

La web se publica en Render como **Static Site**:

| Campo             | Valor                     |
| ----------------- | ------------------------- |
| Build Command     | `npm ci && npm run build` |
| Publish Directory | `dist/FTask-Web/browser`  |
| `NODE_VERSION`    | `24.24.0`                 |

En **Redirects/Rewrites**, en este orden y ambas de tipo _Rewrite_:

| Source   | Destination                                           |
| -------- | ----------------------------------------------------- |
| `/api/*` | `https://p01--ftask-api--zphkxgfgsvx5.code.run/api/*` |
| `/*`     | `/index.html`                                         |

En **Headers**, las cabeceras de `nginx/security-headers.conf` para la ruta `/*`.

La API está en Northflank, que no la duerme, pero tarda unos 3 minutos en arrancar tras un reinicio. Si pasan 10 minutos sin peticiones, la web comprueba con un `GET` que responda antes de enviar la siguiente y, solo si está arrancando, lo avisa.

### Con Docker

La imagen compila con Node y sirve con nginx, que además reenvía `/api`:

```bash
docker build -t ftask-web .
```

```bash
docker run --rm -p 8088:80 -e FTASK_API_URL=https://p01--ftask-api--zphkxgfgsvx5.code.run ftask-web
```

`FTASK_API_URL` es el origen de la API, sin ruta. Por defecto apunta a la de producción.
