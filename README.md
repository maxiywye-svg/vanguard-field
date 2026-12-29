# Vanguard Field — FPS Táctico Militar 3D

**Desarrollado por MaxiDev**

**Versión actual:** `v7.4`  
**Jugar en web:** https://juego-de-guerra.vercel.app

## Descripción

Vanguard Field es un shooter táctico en primera persona (FPS) en 3D construido con Three.js, WebGL, Web Audio API, Rust/WebAssembly, Cloudflare Workers (Durable Objects) y Firebase. Está diseñado para ofrecer una experiencia fluida tanto en celulares (incluyendo gama baja) como en PC, con soporte para partidas offline contra bots tácticos y multijugador online en tiempo real.

### Características principales
- **Modos de juego:** Combate por Equipos (TDM al mejor de 5 rondas), Todos contra Todos (FFA), Modo Administrador (pruebas y construcción) y Multijugador Online PvP.
- **11 mapas tácticos 3D:** Polvo, Estación Polar, Refinería, Templo, Metro, Puerto, Oasis, Búnker, Mercado, Estadio y Volcán.
- **Arsenal y personalización:** 9 armas tácticas con miras 3D, selector de 2 armas al inicio, skins desbloqueables con monedas, granadas con mecánico de "cooking" (fragmentación, humo y Molotov) y controles táctiles/PC configurables (ADS+FIRE, eje invertido, 3 niveles de autoapuntado).
- **Sistema social y multijugador:** Inicio de sesión, lista de amigos, solicitudes de amistad, invitaciones directas a salas, modo espectador y chat en partida.
- **Arquitectura optimizada:** Física y servidor autoritativo compilados en Rust/WASM, conexiones seguras HTTPS/WSS y recursos cargados de forma modular.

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
