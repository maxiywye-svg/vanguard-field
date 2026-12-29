# Vanguard Field — FPS Táctico Militar 3D

**Desarrollado por MaxiDev**

**Versión actual:** `v8.1.1`  
**Jugar en web:** https://juego-de-guerra.vercel.app

## Descripción

Vanguard Field es un shooter táctico en primera persona (FPS) en 3D construido con Three.js, WebGL, Web Audio API, Rust/WebAssembly y Cloudflare Workers (Durable Objects SQLite). Está diseñado para ofrecer una experiencia fluida tanto en celulares (incluyendo gama baja) como en PC, con soporte para partidas offline contra bots tácticos y multijugador online en tiempo real.

### Características principales
- **Modos de juego:** Combate por Equipos (TDM al mejor de 5 rondas), Todos contra Todos (FFA) y Multijugador Online PvP.
- **11 mapas tácticos 3D diurnos:** Polvo, Estación Polar, Refinería, Templo, Metro, Puerto, Oasis, Búnker, Mercado, Estadio y Volcán.
- **Arsenal, Cajas de Skins y personalización:** 9 armas tácticas con miras 3D, selector de 2 armas al inicio, **Caja de Skins con ruleta** y sistema de rarezas (**15 Comunes, 8 Raras, 2 Épicas**), granadas con mecánico de "cooking" (fragmentación, humo y Molotov) y controles táctiles/PC configurables (ADS+FIRE, eje invertido, 3 niveles de autoapuntado).
- **Sistema de cuentas y social 100% Cloudflare:** Registro rápido a pantalla completa con usuario único y contraseña (límite de 2 cuentas), panel de Seguridad con **verificación de correo de recuperación**, cambio de contraseña y códigos de recuperación, lista de amigos, solicitudes, invitaciones a salas, modo espectador y chat en partida.
- **Arquitectura optimizada:** Física y servidor autoritativo compilados en Rust/WASM, conexiones seguras HTTPS/WSS y recursos cargados de forma modular.

---

## Novedades de la versión v8.1.1

### 1. Eliminación de tirones y optimización profunda de audio y renderizado
- **Disparos de bots sin congelamientos (100× menos carga):** los packs de audio de 100 capas ahora se precalientan de forma escalonada fuera de combate y los disparos de los bots reproducen los mismos buffers pre-horneados usando un único `AudioBufferSourceNode` con límite de voces simultáneas, eliminando los tirones de 250–600 ms y la saturación del hilo de audio en tiroteos intensos.
- **Pasos de bots y golpes con buffers pre-generados:** `playBotStep` y `playBump` ahora usan buffers pre-horneados de 1 solo nodo con throttling inteligente.
- **Sin `backdrop-filter: blur` sobre WebGL y textura de caja 20× más ligera:** se eliminó el blur GPU costoso en pantallas superpuestas, se redujo el banner de la caja de skins de `686 KB` a `33 KB` y se suavizó la cadencia de actualización de sombras en `GraphicsManager`.

### 2. Estética 100% militar con colores fuertes y más íconos SVG (cero neón)
- **Adiós neón y estética futurista:** se eliminaron todos los brillos cian/púrpura neón del menú, cuentas, seguridad, caja de skins, rarezas y página de verificación de correo.
- **Paleta militar fuerte y de alto contraste:** verde oliva táctico, latón/oro comandante, carmesí de combate, caqui desierto y placas de acero mate (incluyendo medallas de rareza: Común en verde oliva, Rara en carmesí y Épica en oro).
- **Más gráficos SVG tácticos:** nuevos emblemas e íconos SVG militares en el menú principal, caja de suministros, botón de jugar con retícula, skins, ajustes, pantalla completa y verificación de correo.

---

## Novedades de la versión v8.1

### 1. Verificación de correo de recuperación con diseño profesional (HTML, CSS y JS)
- Al agregar un correo de recuperación desde el panel de **Seguridad**, se envía un **correo de verificación real** para confirmar que el correo pertenece al jugador.
- Tanto la plantilla del correo como la página oficial de confirmación (`/auth/verify-email`) están construidas con **HTML, CSS y JavaScript** con estética táctica oscura y el **logo oficial de Vanguard Field**.
- Desde **Seguridad** puedes verificar al instante el estado con el botón **Ya verifiqué mi correo**.

### 2. Caja de Skins con Ruleta, Rarezas y Colección en Armería
- **Caja de Skins en el menú principal:** en el lateral izquierdo del menú aparece la nueva **Caja de Skins** con arte 3D dedicado y botón **ENTRAR** debajo.
- **Apertura animada por ruleta (600 monedas):** al comprar una caja por **600 monedas**, gira una ruleta horizontal mostrando las skins hasta frenar en la skin ganadora y entregártela al instante (con opción de equiparla ahí mismo).
- **25 skins clasificadas por rareza:**
  - **15 Comunes:** `Desierto`, `Bosque`, `Tigre`, `Ártico`, `Cobalto`, `Acero`, `Hielo`, `Grafito`, `Oliva`, `Terracota`, `Pizarra`, `Cobre`, `Zafiro`, `Esmeralda`, `Obsidiana`.
  - **8 Raras:** `Oro`, `Carbón`, `Carmesí`, `Neón`, `Fuego`, `Tóxico`, `Amatista`, `Cromo`.
  - **2 Épicas:** `Dragón`, `Galaxia`.
- **Menú de Skins solo para equipar:** se eliminó la compra directa en el menú de Skins; ahora muestra únicamente las skins que ya posees listas para equipar, indicando su rareza.

### 3. Nueva economía basada en victorias y dificultad
- **Bajas de bots sin recompensa directa:** eliminar bots ya no otorga monedas durante la partida; para ganar monedas debes **ganar la partida**.
- **Recompensa por victoria según dificultad** (cada nivel inferior otorga un 50% menos):
  - **Extremo:** `150` monedas por victoria.
  - **Peligro (Difícil):** `75` monedas por victoria.
  - **Normal:** `38` monedas por victoria.
  - **Fácil:** `19` monedas por victoria.

### 4. Audio realista unificado, iluminación mejorada e IA de bots más inteligente
- **Disparos unificados:** todos los bots ahora utilizan exactamente el **mismo sonido de disparo multicapa** que el jugador (con atenuación realista por distancia).
- **Nuevos efectos sonoros ambientales y físicos:**
  - **Pasos 3D de bots** sincronizados con su zancada.
  - **Golpes al chocar contra paredes u obstáculos.**
  - **Sonido natural exterior** (brisa y aves procedurales acordes al bioma de cada mapa).
- **Iluminación diurna mejorada:** mayor exposición tonal, luz ambiental más viva y neblina optimizada para mejor lectura de siluetas en los 11 mapas.
- **IA de bots mejorada:** reacción inmediata al recibir daño por los flancos o espalda (giro táctico hacia el atacante), menor tiempo de respuesta, salto/deslizamiento evasivo en dificultades altas y mejor coordinación.

---

## Novedades de la versión v8.0

### 1. Nuevo flujo de cuentas a pantalla completa (rápido, sin fricción y 100% Cloudflare)
- **Pantalla completa dedicada con botón de salida:** al entrar a **Crear Cuenta** o **Iniciar Sesión**, se despliega una vista completa limpia, moderna y colorida con botón **SALIR** visible en todo momento.
- **Solo 2 campos (Usuario único + Contraseña):** se eliminó la confusión entre "operador" y "nombre". Cada jugador elige **un solo nombre de usuario único** (ningún otro jugador puede ocuparlo) y una contraseña guardada de forma segura con **PBKDF2-SHA256** en Cloudflare Durable Objects SQLite.
- **Límite de 2 cuentas:** el sistema limita la creación a un máximo de **2 cuentas** por dispositivo y conexión (validado tanto en cliente como en servidor).
- **Sesión persistente automática:** la sesión firmada (`HMAC-SHA256`) se mantiene activa al recargar el juego para entrar directo a jugar sin volver a escribir la contraseña.

### 2. Nuevo menú de Cuenta mejor distribuido + botón de Seguridad
- **Distribución limpia sin saturación:** la pestaña Cuenta muestra un resumen compacto con tu usuario único, acciones rápidas y cuentas guardadas.
- **Botón compacto "Seguridad":** abre un panel dedicado donde el jugador puede:
  - Añadir o actualizar su **correo electrónico de recuperación**.
  - **Restablecer o cambiar su contraseña**.
  - Generar **6 códigos de recuperación de un solo uso** (almacenados como hashes SHA-256 en Cloudflare) para recuperar acceso desde la pantalla de inicio de sesión si olvida su contraseña.

### 3. Interfaz frontal más colorida
- Se renovó el menú principal y el flujo de acceso con degradados tácticos vibrantes (ámbar, esmeralda, cian y coral), manteniendo máxima legibilidad en móvil y PC.

---

## Novedades de la versión v7.5

### 1. Reconstrucción completa de 4 mapas tácticos (3 carriles + tensión CQB)
Se eliminaron las estructuras viejas y los modelos dispersos de la versión anterior y se reconstruyeron desde cero los 4 mapas con arquitectura coherente, suelos diferenciados por zona, perímetros cerrados herméticos (11 m de altura sin huecos de escape) y distribución táctica de cobertura para combate tenso por frente y flancos:
- **Refinería (`de_fabrica`):** casa de calderas central con 4 accesos y pilar rompe-líneas, zona de tanques en Site B (tanques horizontales, jaulas de propano, IBCs), muelle de carga elevado con rampas y almacén en Site A, y protecciones de spawn con 3 salidas.
- **Puerto (`de_puerto`):** canal central cercado con barreras de seguridad (sin caídas al agua) cruzado por 4 puentes tácticos con cobertura, laberinto de contenedores en Site A, aduana portuaria con 4 puertas en Site B, y bitas/defensas alineadas al borde del muelle.
- **Metro (`de_neblina`):** estación abierta diurna con dos vagones escalonados sobre las vías centrales, cruce medio, vestíbulos de acceso con molinetes y tótems de pago, andén comercial en Site A y boletería en Site B.
- **Búnker (`de_bunker`):** complejo militar blindado a cielo abierto con núcleo central de mando, controles con marcos blindados y barreras de púas, ala de servidores en Site B y plataforma de silo de misil con pasarela elevada en Site A.

### 2. Iluminación diurna en los 11 mapas
Se actualizaron todos los temas atmosféricos en `GraphicsManager` (`dusk`, `metro`, `bunker`, `neon`, `volcano` además de `desert`, `arctic`, `jungle`, `noon`) para que **todos los mapas** cuenten con cielos diurnos claros, niebla atmosférica legible y luz solar direccional nítida.

### 3. Optimización de modelos 3D y navegación sincronizada
- **Caché de prototipos VRAM:** los modelos 3D de obstáculos (`src/obstacles/`) se instancian una sola vez por tipo y se clonan compartiendo geometrías, materiales y texturas procedurales.
- **Optimización móvil:** desactivación de `bumpMap` y `castShadow` en dispositivos táctiles/gama baja, matrices estáticas (`matrixAutoUpdate = false`), registro en el minimapa/radar y superficies bajas caminables.
- **Compatibilidad Online:** límites jugables (`±58.2 m`) y spawns sincronizados con el servidor autoritativo Rust (`vf-mp-core`).

### 4. Partículas de impacto de bala por superficie (polvo, escombros y chispas)
Se incorporaron dos nuevos sistemas instanciados pooled en `VFXManager`:
- **Nubes direccionales de polvo:** al impactar en paredes, concreto, arena, madera o metal, salta una ráfaga de polvo orientada según la normal real en espacio mundo de la superficie golpeada.
- **Escombros y astillas con física:** fragmentos rotatorios con gravedad y rebote teñidos según el material (polvo de concreto, chispas doradas en metal, astillas en madera y arena).

### 5. Seguridad reforzada en Cloudflare Workers y Anti-Cheat con baneo online automático
- **Detección autoritativa en Rust/WASM (`vf-mp-core`):** techos verticales calibrados por mapa (`6.5 m – 8.5 m`) y validación física anti-fly (vuelo, levitación/air-hover sostenido, súper-salto, noclip bajo el suelo), anti-teletransporte, anti-speedhack, límites de mapa y spoofing de combate/armas (sin falsos positivos en saltos legítimos).
- **Baneo persistente en Cloudflare Durable Objects (`vanguard-field-mp`):** nuevo opcode `OP_BANNED (0x8D)`, cierre `4003`, registro global SQLite por hash SHA-256 de IP y `cid` de cuenta/dispositivo, y endpoint `GET /ban-status`.
- **Endurecimiento perimetral:** validación estricta de `Origin` con parser URL anti-CSWSH (bloquea `@evil.com` y orígenes no autorizados), lista blanca de métodos HTTP (`GET/HEAD/OPTIONS`), rate-limit en borde para proteger la cuota Free Tier, aislamiento de salas internas y cabeceras `HSTS`, `CSP`, `X-Frame-Options: DENY` y `nosniff`.
- **Cartel de baneo y bloqueo en cliente:** al detectarse una infracción aparece un modal de alerta **BANEADO DEL MODO ONLINE** con el motivo y tiempo restante, y se bloquea el acceso a partidas públicas, salas privadas y modo espectador (manteniendo disponible el modo offline contra bots).

### 6. Optimización del juego, mapas y migración social completa a Cloudflare (`v7.6`)
- **Batch-merging de obstáculos 3D en mapas rediseñados:** los obstáculos 3D de Refinería, Puerto, Metro y Búnker ahora se fusionan estáticamente por material y superficie al cargarse, reduciendo las llamadas de dibujo (`draw calls`) de ~350–500 a ~15–25 (~90% menos) y acelerando el raycast de disparos.
- **Carga perezosa de materiales y texturas adaptativas en los 11 mapas:** `createMilitaryMap` genera únicamente las texturas que usa el mapa activo (en lugar de las 73 texturas globales al inicio), utiliza resolución 128px en dispositivos táctiles/gama baja (~75% menos VRAM), agrega `boundingBox` en mallas fusionadas, desactiva sombras en props diminutos, y pausa el renderizado al cambiar de pestaña.
- **Migración completa de Cloud Firestore → Cloudflare Durable Objects SQLite:** se eliminó por completo la dependencia del SDK `firebase-firestore.js` (~350 KB menos de descarga). Perfiles, nombres únicos, códigos de amigo `VF-XXXXXX`, solicitudes, lista de amigos, invitaciones a sala y presencia en vivo ahora corren 100% en Cloudflare SQLite mediante endpoints autenticados (`/social/*`) firmados con HMAC-SHA256.
- **Viabilidad Free Tier y verificación real de correo:** escritura SQLite agrupada (8 s en combate), caché negativo en borde de 30 s, caché JWKS de 1 hora y verificación obligatoria de correo real al crear cuenta o iniciar sesión.

---

## Novedades de la versión v7.4

### 1. Rediseño de 4 mapas con nuevos obstáculos 3D
Se integraron 36 nuevos módulos tácticos 3D con colisiones sincronizadas y optimización para móviles en cuatro mapas:
- **Refinería (`de_fabrica`):** tanques horizontales de combustible, jaulas de propano, generadores, transformadores eléctricos, racks de almacén, compresores y andamios.
- **Puerto (`de_puerto`):** contenedores, bolardos de amarre, defensas de muelle, cajas de carga, transpaletas y barricadas de neumáticos.
- **Metro (`de_neblina`):** molinetes de estación, kioscos de boletos, bancos de concreto, expendedoras, papeleras y barreras viales.
- **Búnker (`de_bunker`):** compuertas blindadas, racks de servidores, archiveros metálicos, radares, radios de campo, unidades HVAC y sacos de arena.

### 2. Nuevos sonidos procedurales de armas (100 capas)
Se añadieron 3 nuevos motores de audio procedural Web Audio API (compartiendo un único contexto de audio para máximo rendimiento):
- **Rifle principal** (100 capas con cola de eco dinámica).
- **Subfusil 9mm** (100 capas optimizado para ráfagas rápidas).
- **Escopeta 12G** (100 capas con acción de bomba integrada).

### 3. Sala de espera y controles de anfitrión en Multijugador Online
- **Sala de espera sincronizada:** al invitar amigos a una sala privada, los invitados ven la pantalla *"Esperando a que el anfitrión inicie la partida"*. Cuando el anfitrión inicia, todos entran juntos al combate.
- **Asignación de equipos:** el anfitrión puede mover jugadores entre **Equipo A** y **Equipo B**.
- **Prohibición de armas:** el anfitrión puede prohibir armas específicas para la sala (validado en cliente y servidor autoritativo Rust).
- **Expulsión de jugadores:** el anfitrión puede expulsar jugadores tanto desde la sala de espera como durante la partida.

### 4. Pausa online y indicador de espectadores
- **Lista de jugadores en pausa:** al pausar una partida online, aparece un panel lateral con todos los jugadores activos en la sala, su equipo, quién es el anfitrión y el botón de expulsar (si eres anfitrión).
- **Indicador SVG de espectadores:** cuando alguien está espectando la partida, se muestra un ícono SVG de un ojo en la parte superior del HUD con el contador de espectadores.

### 5. Auditoría de seguridad y HTTPS/WSS estricto
- **Cloudflare Workers y Rust/WASM:** protección anti-CSWSH (validación de `Origin`), límite de conexiones por IP por sala, desconexión automática ante abuso de paquetes, bloqueo de suplantación de arma y replay de impactos.
- **HTTPS / WSS obligatorio:** redirección `301` de `http://` a `https://`, bloqueo de `ws://` sin cifrado, cabecera `Strict-Transport-Security` (HSTS) y `upgrade-insecure-requests`.
- **Firebase Firestore:** reglas endurecidas contra usurpación de nombres/códigos de amigo, suplantación de remitente en solicitudes/invitaciones y timestamps falsificados.
