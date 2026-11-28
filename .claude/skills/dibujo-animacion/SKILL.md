---
name: dibujo-animacion
description: Guía de dibujo y animación de los personajes de caricatura (SVG en Remotion, `liguilla/src/personajes/`): principios de animación de Disney (The Illusion of Life), lip-sync por visemas (Preston Blair), caricatura (Tom Richmond: reducir a lo esencial y exagerar lo que distingue), jerarquía de línea, sombreado de dos tonos, vista de 3/4 y checklist de calidad. Úsala al crear o modificar personajes, escenas o animaciones, y antes de entregar cualquier episodio.
---

# Dibujo y animación de personajes

Fuentes estudiadas (resúmenes y material didáctico, no los libros completos): los 12 principios de *The Illusion of Life* (Thomas y Johnston, 1981), *The Animator's Survival Kit* (Richard Williams: timing, spacing, pose a pose), el método de lip-sync de Preston Blair (visemas), *The Mad Art of Caricature* (Tom Richmond: "la caricatura es el arte de la reducción a lo esencial"), guías de diseño de personajes (silueta, lenguaje de formas) y de sombreado toon (contorno, luz de borde, sombras con forma). Más la observación de fotogramas de Marcatoons.

## Muñecos articulados con el arte del usuario (método principal desde nov 2026)

Cuando el usuario da hojas de modelo (ilustraciones), **no dibujar a mano en SVG**: convertir su arte en muñecos de recortes articulados. Pipeline (`liguilla/scripts/`, Python de `voces/.venv`):

1. **Escalar x4 con IA** (`escalar.py`): Real-ESRGAN *anime 6B* en ONNX (BSD-3; `huggingface.co/RekluzLabs/realesrgan_anime6b.onnx`, guardar en `liguilla/modelos/`). Por mosaicos con solape, CPU, ~55 s por hoja de 1500x1000. Salida en `liguilla/arte_x4/` (ignorado en git).
2. **Recorte limpio** (`recorte2.py`): fondo = blanco conectado al borde + huecos encerrados marcados a mano (entre las piernas); alfa del borde por luminancia y color descontaminado (sin halo blanco); `suelo` elimina la sombra gris del piso. `python recorte2.py huecos HOJA x0,y0,x1,y1 out.png` dibuja los huecos con coordenadas para elegirlos.
3. **Vistas frontales** (`frentes.py`): caja de la vista frontal de cada personaje en la hoja (coordenadas 1x).
4. **Rig** (`rig.py`, config `CFG` por personaje en coordenadas de `frente.png`):
   - Polígonos de cabeza, brazos, piernas y mangas. Las zonas cerradas del dibujo van a la pieza donde cae la mayor parte de su área; las líneas negras, a la pieza de delante. **Los polígonos de piernas y brazos no deben solaparse** (si no, plumas o dedos acaban en la pieza equivocada).
   - Torso rellenado (inpainting **sólo con colores del torso**) donde lo tapaban brazos y cuello, y con contorno propio.
   - Brazos y piernas prolongados por arriba (escondidos bajo manga y short); mangas copiadas encima del brazo.
   - **Codo**: el brazo se parte en `codo.i/d` (y) y lleva una articulación redonda del color del brazo detrás. Alas (Águila) = una pieza.
   - **Mandíbula**: franja vertical bajo el labio (`boca.borde`), con dientes excluidos; deja un hueco que se ve como interior de boca con lengua al bajar (`dmax`).
   - **Párpados**: elipses de los ojos + color de piel muestreado en `parpado`.
   - Limpieza: sombra del piso bajo los zapatos, fragmentos sueltos.
   - Vista de control: `seg_<id>.png` (cada pieza de un color + pivotes).
5. **Componente** `src/estilo/Rig.tsx`: `<Rig id alto pose={{hombroI, codoI, hombroD, codoD, caderaI, caderaD, cabeza, torso, boca, parpadeo, salto, aplasta}} />` + `POSES_RIG` (reposo, punoArriba, brazosArriba, jarras, encoge, senala, festejo) + `mezclarPose`. Hoja de control: Still `HojaRig`.
6. **Actuación** (ver `trailer/TrailerRig.tsx`): `caida()` (cae y se aplasta al aterrizar), `poseEn()` pose a pose con spring de rebote, `vaiven()` para aleteos/puños, `vida()` respiración, boca desde la envolvente de la voz, parpadeo cada ~2,5 s, cámara con acercamiento lento.

Personajes listos: `conejo` (Cruz Azul), `chiva`, `aguila` (América), `diez` (presentador, camiseta azul). Para uno nuevo: vista frontal en la hoja → `FRENTES` → `CFG` (mirar `rej_<id>.png` y `cara_<id>.png` con rejilla) → `rig.py` → revisar `seg_<id>.png` y `HojaRig`.

## Lo que ya está implementado en `Personaje.tsx` (personajes dibujados en SVG, episodios 1-4)

| Técnica | Cómo | Prop |
|---|---|---|
| **Lip-sync por visemas** (Preston Blair) | 10 formas: reposo, A, E, I, O, U, MBP, FV, L, C. `labios.ts` reparte el texto sobre los frames con voz (vocales sostenidas, consonantes al vuelo, reposo en silencios). Labios cerrados en M/B/P aunque la envolvente diga "abierta". | `visema` |
| **Jerarquía de línea** | Silueta exterior gruesa (capa negra detrás con trazo de 16) + líneas interiores finas (5). Las reglas CSS `!important` son necesarias: los atributos de cada pieza ganan a estilos heredados. | automático |
| **Sombreado de dos tonos** | Luz arriba-izquierda; la sombra es "todo menos un círculo de luz" (forma limpia, no degradado), enmascarada con la silueta de cabeza y cuerpo. Brillo suave de borde arriba. | automático |
| **Vista de 3/4** | Rasgos desplazados y comprimidos hacia el lado al que mira; pupilas hacia el otro personaje. | `giro` (-1..1) |
| **Nariz de caricatura** | Bola + puente, apunta hacia el giro; tamaño por personaje (`NARIZ`: largo, ancho, punta). Si la nariz es larga, la boca baja. | por especie |
| **Extremidades con volumen** | Brazos y piernas con contorno: manga del color de la camiseta, antebrazo de piel, calcetas del equipo con franja, zapatos con forma. | automático |
| **Estirar y encoger** | La cabeza se estira al abrir la boca (la mandíbula tira de ella). | por `boca` |
| **Anticipación** | Seis frames antes de hablar, el personaje se agacha, ladea la cabeza y la sombra se ensancha. | `anticipa` (0-1) |
| **Acción superpuesta** | Orejas, cuernos y melena van 4 frames por detrás del movimiento de la cabeza. | automático |
| **Énfasis** | En los picos de voz (boca > 0.8) se levantan las cejas y se abren los ojos. | automático |
| **Brillo en los ojos** | Punto de luz en la pupila: da vida a la mirada. | automático |

### Muñeco articulado y actuación (nivel serie de TV ~2010, estilo cut-out Flash/Toon Boom)

`actuacion.ts` + `BrazoRig`/`ManoDibujo` en `Personaje.tsx`:

- **Brazo de dos segmentos** (hombro → codo → muñeca, 74 + 68 px), manga del equipo, contorno por capas. Convención: `h` = ángulo del hombro (0 colgando, + hacia fuera/arriba), `c` = doblez del codo (antebrazo = h − c; + hacia dentro/abajo, − hacia fuera/arriba).
- **Biblioteca de manos**: `abierta`, `palma` (hacia arriba), `puno`, `senala`, `pulgar`.
- **Biblioteca de poses** (`POSES`): reposo, escucha (mano en la cadera), explica, explica2, senala, jarras, triunfo, pulgar, encoge, desesperado (manos a la cabeza), grita, piensa, miedo. Hoja de control: Still `HojaPoses`.
- **Una pose clave por frase**, elegida por la emoción de la acotación y, si no hay, por la puntuación (`poseDeFrase`). Regla de los mentores de acting: pocas poses, que cambien con el estado emocional, no con cada palabra.
- **Transición**: entra 4 frames antes de hablar, con 3 frames de anticipación en sentido contrario y `spring` poco amortiguado (rebote y asentamiento). Diez frames después de su frase vuelve a `escucha`.
- **Moving hold**: la pose nunca se congela (oscilación lenta de hombro y codo).
- **Acentos**: en cada pico de voz (máximo local > 0.85) la cabeza asiente y se recupera en 6 frames.
- **Inclinación de cabeza por pose**: arriba = confianza (jarras, triunfo), abajo = inseguridad (encoge, miedo, desesperado).
- **Eye darts** de quien escucha: saltos secos de mirada cada 1-2 s.
- **Espejo**: si el personaje mira a la izquierda (`giro < 0`), el brazo activo es el izquierdo, para que señale hacia su interlocutor.
- **Cámara**: plano medio (zoom ≤ 1.55, encuadre más bajo) para que se vean los gestos; el primer plano extremo se reserva para los remates (`sacude`).

Los episodios conectan todo en su `Actor`/`Hablante` (visema, giro según el lado del encuadre, anticipación con la próxima frase del personaje). Para ver el estado: Stills `AntesDespues` y `TablaBocas` en Remotion Studio.

## Principios para cada escena nueva

1. **Silueta legible**: si el personaje relleno de negro no se reconoce, falta rasgo distintivo (orejas, cuernos, peinado, nariz, accesorio).
2. **Lenguaje de formas**: redondo = amable/cómico (Chivita, Cachorro); cuadrado = sólido/terco (Máquina, Mora); triángulo = astuto/villano (Diablo, Zorro). Mantenerlo en cabeza, cuerpo y accesorios.
3. **Caricatura = reducir y exagerar lo que distingue**: elegir 1-2 rasgos (nariz, calva, gafas, mentón) y empujarlos; el resto se simplifica. Nunca exagerar todo a la vez.
4. **Pose a pose**: cada frase tiene una pose clave clara (brazos, inclinación). Entre poses, movimiento con aceleración y frenado (ease in/out); nada a velocidad constante.
5. **Línea de acción**: la cabeza se inclina hacia donde va la emoción (adelante = ataque, atrás = sorpresa).
6. **Nada se queda quieto**: respiración, parpadeo (cada 2-4 s, 4 frames) y empuje lento de cámara en cada plano.
7. **Puesta en escena (staging)**: quien habla tiene el encuadre; quien escucha reacciona más pequeño (parpadea y mira al que habla).
8. **Timing cómico**: pausa de 6-12 frames antes del remate, golpe de cámara (sacudida o zoom) en el remate y corte seco después.
9. **Arcos**: los brazos giran desde el hombro (trayectoria curva), nunca en línea recta.

## Próximas mejoras (pendientes)

- Rodillas y ciclo de caminata (entradas y salidas de cuadro; doble rebote de Preston Blair).
- Brazos articulados para el tren y el robot (hoy usan brazos simples).
- Contraplanos por encima del hombro (dibujar la nuca de cada personaje).
- Fondos con capas y paralaje en los paneos de cámara.
- Turnarounds: dibujo de perfil para planos laterales.
- Pantalla dividida para llamadas y el segmento de aficionados (ver `satira-futbol-mx`).
- Patrocinadores parodia en las camisetas.

## Checklist antes de entregar

- [ ] La boca cambia de forma con las vocales y se cierra en M/B/P.
- [ ] Cada personaje mira al que habla (giro y pupilas).
- [ ] Silueta reconocible y contorno exterior más grueso que el interior.
- [ ] Ningún plano estático de más de 4 frames.
- [ ] Hoja de contactos revisada: nada cortado por el encuadre, subtítulos sin tapar caras.
