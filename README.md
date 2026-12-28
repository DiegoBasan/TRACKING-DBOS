# TRACKING-DBOS · Órbita v4

App web instalable (PWA) para ver y mover el día. Respaldo de la versión anterior: rama `respaldo/v3.24.1`.

- **Hoy**: el día como órbita de 24 h (lo que tiene hora, rutinas y la hora actual), qué sigue, atrasadas, tareas y rutinas.
- **Plan**: un solo zoom de tiempo: 3 días · Semana (todas las tareas de cada día) · Mes · Full · Lista.
- **Ritmo**: rutinas y propósitos. **Cajón**: post-its, notas rápidas, cumpleaños y vacaciones.
- **Captura (+)**: escribe "Dentista mañana 5pm @elia !!" y entiende fecha, hora, destino y alarma. También busca.
- **Repaso** de atrasadas una por una, **Enfoque** con temporizador y **Deshacer** al terminar, mover o borrar.
- **Firebase Firestore** (proyecto `diagram-diapp`, colección `tracking-dbos`) en tiempo real y con caché sin internet; notificaciones push.

## Gestos y teclado
Celular: toca el aro = hecha · desliza la fila → hecha, ← mañana · mantén presionada = menú · desliza la pantalla = cambia de día/semana/mes · pellizca = acerca o aleja el tiempo · en Mes, toca un día para ensancharlo y otra vez para abrirlo.
Compu: `N` nueva · `/` buscar o crear · `1`–`5` zoom · `← →` moverse · `T` hoy · `H P R C` secciones · clic derecho = menú · mantener y arrastrar = mover de día · bordes de una barra = extender.

## Rendimiento (no romper)
- `render()` no toca la página si el HTML es idéntico; los avisos de datos usan `pide()`, que junta varios en un cuadro.
- En el celular nada es `sticky`: la barra (con los días de la semana) es `fixed` y de alto fijo.
- `backdrop-filter` solo en lo que flota (barra, dock, tira, hojas). Las tarjetas usan brillo y transparencia.
- Al abrir se pinta lo guardado en `tracker-antes-*` y luego llega Firestore.

## Archivos
| Archivo | Qué tiene |
|---|---|
| `index.html` | Solo el esqueleto. Al publicar cambios, sube `?v=` aquí, `CACHE` en `sw.js` y `VERSION` en `arranque.js` |
| `estilos.css` | Todo el diseño. Los colores salen de fichas: `data-theme` (claro/oscuro), `data-luz` (color), `data-fondo` (bruma/plano), `data-dens` (tamaño) |
| `nucleo.js` | Íconos, categorías, fechas, Firebase, estado, guardado, notas, post-its, tema |
| `vistas.js` | Marco, Hoy, Plan, Lista, Cajón y los clics de la app |
| `gestos.js` | Mantener presionado, deslizar, pellizcar, arrastrar, teclado |
| `hojas.js` | Captura, detalle, formulario, repaso, enfoque, regalos, ajustes |
| `captura.js` | Entiende texto en español (función pura; prueba: `node pruebas/captura.test.mjs`) |
| `rutinas.js` `propositos.js` `cumples.js` `elia.js` `categorias.js` | Módulos |
| `arranque.js` | Ventana flotante, atajos y datos en vivo |

## 1. GitHub Pages
Settings → Pages → *Deploy from a branch* → `main` / `(root)` → Save.

## 2. Firestore
Ya usa la config de `diagram-diapp`. Estructura:

```
tracking-dbos/app                      { vapidKey }
tracking-dbos/app/actividades/{id}     { id, titulo, inicio, fin, responsable, estado, tipo, notas,
                                         etapas: [{ id, titulo, fecha, completada, completadaEn }] }
tracking-dbos/app/propositos/{id}      { id, titulo, plazo: corto|mediano, meta, descripcion, notas, icono, color, activo,
                                         hitos: [{ id, titulo, fecha, hecho, hechoEn, pct? }] }
tracking-dbos/app/cumples/{id}         { id, nombre, fecha: 'MM-DD', anio, grupo, nota, creado }
tracking-dbos/app/dispositivos/{id}    { token, resumen, horaResumen, recordatorios, … }
tracking-dbos/app/enviados/{key}       registro para no repetir avisos
```

Si las reglas de Firestore estaban en *modo prueba* y ya vencieron, en Firestore → Reglas agrega:

```
match /tracking-dbos/{doc=**} {
  allow read, write: if true;
}
```

## 3. Notificaciones (una sola vez)

**a) Clave VAPID** — Firebase Console → ⚙︎ Configuración del proyecto → **Cloud Messaging** →
*Configuración web* → *Certificados de push web* → **Generar par de claves**. Copia la clave.

**b) Cuenta de servicio** — Configuración del proyecto → **Cuentas de servicio** →
**Generar nueva clave privada** (descarga un `.json`).

**c) Secreto en GitHub** — en este repo: Settings → Secrets and variables → Actions →
**New repository secret** → nombre `FIREBASE_SERVICE_ACCOUNT`, valor: el contenido completo del `.json`.

**d) En el iPhone** — abre la app en Safari → Compartir → **Agregar a pantalla de inicio** →
ábrela desde el ícono → ⚙︎ Ajustes → **Activar notificaciones** (la clave VAPID ya está en el código).

**e) Probar** — pestaña **Actions** → *Notificaciones* → **Run workflow** → modo `prueba`.

### Qué avisa
- **Resumen diario** a la hora que elijas (activas, entregas de hoy, atrasadas).
- **Recordatorios**: actividades que empiezan o se entregan hoy, avances con meta hoy y, a partir de las 18:00, entregas de mañana.
- Zona horaria: `America/Chihuahua`. Nada se repite el mismo día.

> GitHub pausa los cron de repos públicos tras 60 días sin commits; si dejan de llegar, reactívalo en Actions.

## Widget de iPhone (Scriptable)
1. Instala **Scriptable** (App Store) → **+** → pega el contenido de [`widget/tracker-widget.js`](widget/tracker-widget.js) → nómbralo `Tracker`.
2. Ejecútalo una vez dentro de Scriptable para ver la vista previa.
3. En la pantalla de inicio: mantén presionado → **+** → Scriptable → tamaño **mediano** → edita el widget → Script: `Tracker`.

**Versión calendario:** [`widget/tracker-widget-calendario.js`](widget/tracker-widget-calendario.js) — mismo estilo que la app (celdas redondeadas y barras de colores). Funciona en tamaño **mediano** y **grande**. *Parameter* del widget (separado por comas): vacío = 3 semanas desde la actual, fondo transparente para Liquid Glass · `1`…`6` = semanas · `mes` = mes completo · `oscuro` / `claro` = fondo sólido · `titulo` = encabezado en el mediano. Ej.: `2,oscuro`.

Lee Firestore directo (API REST, solo lectura) y usa las mismas categorías de [`categorias.js`](categorias.js).
Si no hay internet muestra lo último guardado. Tocarlo abre la app.

## Notion → Tracker (tareas de trabajo en "HOY")
Cada 15 min, GitHub Actions trae del **Task Tracker** de JOHN DEERE AUTOMATION las tareas con `STATUS = HOY`
y las pone en el calendario como **Trabajo** (azul) con una marca **N**. Si ya no están en HOY, se quitan.
Si la marcas **Completada** en la app, en Notion pasa a **Done**. Cada tarea aparece en su **Fecha** del Task Tracker (sin fecha → hoy).

Configuración (una vez):
1. https://www.notion.so/profile/integrations → **New integration** (interna) → copia el *Internal Integration Secret*.
2. En Notion abre **Task Tracker** → `•••` → **Connections** → agrega tu integración.
3. GitHub → Settings → Secrets and variables → Actions → secreto **`NOTION_TOKEN`** con ese valor.
4. Actions → *Sincronizar Notion* → **Run workflow** para probar.

## Rutinas
Pestaña **Rutinas**: hábitos diarios, por días de la semana, periódicos (cada N días/semanas/meses) y mensuales.
- Cada rutina tiene su ícono, color y forma de check; un check por horario (ej. Dientes: 5:00, 12:30–16, 20–23).
- Gráfica tipo contribuciones de GitHub: más brillante = más rutinas completas ese día. Toca un día para revisarlo o marcar atrasadas.
- **Activa / en pausa** por temporada (Workout, Cocinar…).
- **DE**: muestra todo en alemán (también las notificaciones).
- Notificaciones: aviso al iniciar cada horario si no está marcado (Ajustes → Rutinas).

Firestore: `tracking-dbos/app/rutinas/{id}` y `tracking-dbos/app/rutinasLog/{YYYY-MM-DD}`.

## Cola "Entrada" (Notion → tracker)
Claude (u otra persona) agrega filas a la base **Entrada** de Notion con `Estado = Nueva`; el Worker las procesa cada 5 min
y deja la fila en **Importada** o **Error** con el detalle en **Resultado**. Nunca borra nada.
El **ID origen** de las tareas sale de *Agenda combinada* (`P…` = personal, `T…` = trabajo de Notion); el de los post-its, de *Ver post-its*.
En *Agenda combinada*, las **Notas** de cada tarea traen su lista de avances numerada (`1. ✓ …`, `2. ○ …`).

| Acción | Título | Fecha | Otros | Aplica a |
|---|---|---|---|---|
| Crear | texto de la tarea | día o rango; con hora = itinerario | Para, Tipo | nueva |
| Mover | — | día nuevo (conserva duración; con hora también la pone) | ID origen | P |
| Cambiar fechas | — | rango inicio → fin (con hora = horas de inicio y fin) | ID origen | P |
| Hora | — | día con hora (con fin = hora de término) | ID origen | P |
| Quitar hora | — | — | ID origen | P |
| Completar / Reabrir / Renombrar | (título nuevo al renombrar) | — | ID origen | P sin avances |
| Agregar avance | nombre del avance | meta (vacío = fin de la tarea) | ID origen | P y T |
| Marcar avance | nombre o número (`#3`) | día en que se hizo (vacío = hoy) | ID origen | P y T |
| Desmarcar avance | nombre o número | — | ID origen | P y T |
| Mover avance | nombre o número | meta nueva | ID origen | P y T |
| Crear post-it | texto (Notas = más líneas) | — | Tipo = color (amarillo, verde, azul, rosa, naranja) | — |
| Editar post-it | texto nuevo (vacío = no cambia) | — | ID origen del post-it, Tipo = color | — |
| Ver post-its | (cualquiera) | — | lista en Resultado: `id · color · texto` | — |

Las tareas de **trabajo** se cambian directo en el Task Tracker de Notion (si su Fecha tiene hora, el tracker la muestra);
por la Entrada solo se manejan sus **avances**. Las de **Elia** solo se crean.

Prueba sin internet: `node worker/test/entrada.test.mjs`

## App de Windows (`windows/`)

`Tracker.exe` es un solo archivo portátil (C# + WebView2, .NET Framework 4.8 que ya trae Windows). Abre esta misma página, así que los cambios de la web le llegan solos; el exe solo se vuelve a compilar si cambia `windows/`.

- **Flotantes sin barra**, las que quieras: post-its, Mi día, Enfoque y captura rápida. `escritorio.js` las abre con `window.open('about:blank', clave)` y `Tracker.cs` las convierte en ventanas sin marco. Comparten los datos de la principal, no abren otra conexión a Firebase.
- Atajos globales: `Ctrl+Alt+N` post-it, `Ctrl+Alt+T` tarea, `Ctrl+Alt+D` Mi día, `Ctrl+Alt+H` esconder o mostrar.
- Para agregar otra flotante: una función como `flotaDia()` en `escritorio.js` (`html`, `monta`, `pinta`). No hace falta tocar el exe.
- `.github/workflows/windows.yml` compila, prueba con mouse y teclado reales y datos inventados (`windows/prueba.mjs`), y publica el exe en Releases. Al cambiar el exe, sube `<Version>` en `Tracker.csproj`.

## Estilos

`data-estilo` = `corp` (por defecto: plano, sólido, `--rk` controla qué tan redondas son las esquinas) o `vidrio`. Se cambia en Ajustes → Estilo.
