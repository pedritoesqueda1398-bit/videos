---
name: voces-personajes
description: Da una voz distinta en español a cada personaje de un video animado, sin intervención del usuario: escribe el reparto (voz, tono, velocidad, efecto por personaje), genera el doblaje con Piper (TTS libre, sin conexión, gratis), y entrega dialogo.wav + timeline.json con tiempos por frase y apertura de boca por frame para animar a los personajes en Remotion. Úsala siempre que un video, corto, sketch o caricatura tenga diálogo, narración o personajes que hablen, o cuando pidan "ponle voz", "doblaje", "voces de los personajes".
---

# Voces de personajes (doblaje automático)

Herramienta: `voces/doblaje.py` (en la raíz del repo). No le preguntes al usuario qué voz quiere cada personaje: elige tú el reparto con la tabla de abajo, genera, revisa y sigue. Solo pregunta si el usuario pidió explícitamente aprobar las voces.

## 0. Instalar (una vez por sesión, idempotente)

```bash
bash voces/instalar.sh        # crea voces/.venv y baja 6 voces a voces/modelos/ (~390 MB)
```

Necesita acceso a `huggingface.co` (ya permitido en el entorno "videos"). Si falla por red, díselo al usuario.

## 1. Guion → `guion.txt`

```
# comentario
NARRADOR: Minuto noventa.
PORTERO (nervioso): ¡Lo tengo controlado!
[pausa 0.6]
ÁRBITRO: ¡Penalti!
```

- `NOMBRE (acotación): texto`. La acotación no se lee; queda en el timeline para la animación.
- Frases cortas (≤ 20 palabras). Una frase larga = una toma plana.
- La puntuación manda en la entonación: `¡...!` y `¿...?` suenan distinto; `...` alarga.
- Escribe números y siglas como se dicen: "dos a uno", "la uefa" → "la uefa", "VAR" → "el var".

## 2. Reparto → `reparto.json`

Voces disponibles. **Prioriza Kokoro**: suena más natural que Piper (el usuario pidió mejores voces). Usa Piper para tener más variedad de timbres o acento mexicano/argentino.

| Voz Kokoro | Timbre | Bueno para |
|---|---|---|
| `kokoro:em_alex` | hombre adulto, natural | entrenador, protagonista |
| `kokoro:em_santa` | hombre grave y cálido | narrador |
| `kokoro:ef_dora` | mujer, natural | presentadora, personaje femenino |
| `kokoro:ef_dora*0.6+em_alex*0.4` + `tono 5, caricatura: true` | niño | personaje pequeño |

Mezclas: `kokoro:A*peso+B*peso` crea voces nuevas. `caricatura: true` permite el efecto ardilla en tonos ≥ 5; si no, los formantes se preservan y la voz suena a otra persona, no a ardilla.

Voces Piper (`voces/modelos/`):

| Voz | Timbre | Bueno para |
|---|---|---|
| `es_ES-davefx-medium` | hombre adulto, España, claro | narrador, entrenador, presentador |
| `es_ES-sharvard-medium` hablante 0 | hombre, España | jugador, comentarista |
| `es_ES-sharvard-medium` hablante 1 | mujer, España | periodista, árbitra, madre |
| `es_ES-carlfm-x_low` | hombre, España, áspero (baja calidad) | villano, viejo gruñón, voz de fondo |
| `es_MX-ald-medium` | hombre, México | jugador, amigo, vendedor |
| `es_MX-claude-high` | mujer, México, muy natural | protagonista, presentadora |
| `es_AR-daniela-high` | mujer, Argentina, natural | abuela (tono -1, rápida), aficionada |

Recetas de caricatura (combina voz + parámetros):

| Personaje | Ajustes |
|---|---|
| Narrador serio | `tono -2, velocidad 0.92` |
| Niño / mascota | voz de mujer, `tono +5..+7, velocidad 1.15` |
| Gigante / jefe | voz de hombre, `tono -5..-7, velocidad 0.85, efecto gigante` |
| Nervioso | `velocidad 1.2, expresion 0.9` |
| Chulo / fanfarrón | `tono +2, velocidad 1.05, expresion 0.9` |
| Locutor de radio o TV | `velocidad 1.2, efecto radio` |
| Llamada | `efecto telefono` |
| Árbitro / megafonía del estadio | `efecto estadio` |
| Robot / VAR | `efecto robot, velocidad 0.9` |

Campos: `voz`, `hablante`, `tono` (semitonos, ±7 máximo), `velocidad`, `expresion` (0-1, por defecto 0.667), `efecto` (`ninguno radio telefono estadio eco gigante robot`), `volumen` (dB).

Reglas:
- Dos personajes que hablan en la misma escena: modelo distinto, o el mismo con ≥ 4 semitonos de diferencia.
- Si omites a un personaje, la herramienta le asigna la voz más distinta de las usadas (y la escribe en `reparto_usado.json`).
- Personajes recurrentes: guarda su reparto en `personajes/reparto.json` del repo y reutilízalo en cada episodio, para que suenen siempre igual.

## 3. Generar

```bash
voces/.venv/bin/python voces/doblaje.py proyecto/guion.txt --reparto proyecto/reparto.json \
  --salida proyecto/public/voz --fps 30
```

Salida:
- `dialogo.wav`: todo seguido, 48 kHz, −16 LUFS.
- `lineas/NNN_PERSONAJE.wav`: cada frase por separado, para colocarlas a mano.
- `timeline.json`: `{fps, duracion, duracionFrames, lineas: [{n, personaje, texto, acotacion, archivo, inicio, fin, inicioFrame, finFrame, boca: [0-1 por frame]}]}`.
- `--hueco 0.25`: silencio entre frases; súbelo para un ritmo más lento.

## 4. Animar la boca en Remotion

```tsx
import timeline from '../public/voz/timeline.json';
import { Audio, staticFile, useCurrentFrame } from 'remotion';

export const aperturaBoca = (personaje: string, frame: number) => {
  const l = timeline.lineas.find(l => l.personaje === personaje && frame >= l.inicioFrame && frame < l.finFrame);
  return l ? l.boca[frame - l.inicioFrame] ?? 0 : 0;   // 0 cerrada … 1 abierta
};

// en la composición: <Audio src={staticFile('voz/dialogo.wav')} />
// en el personaje:   const b = aperturaBoca('PORTERO', useCurrentFrame());  → alto de la boca = base + b * máx
```

- Con 3 dibujos de boca: `b < 0.15` cerrada, `< 0.55` media, si no abierta.
- Quien escucha: parpadeo y pequeño gesto, boca cerrada.
- La duración de la composición = `timeline.duracionFrames` + colchón final.

## 5. Revisar (sin el usuario)

- Lee lo que imprime la herramienta: una frase de < 0.4 s o > 8 s suele ser un error del guion.
- Mira `reparto_usado.json`: ningún par de personajes de la misma escena debe compartir modelo y tono.
- Si una palabra suena mal (nombres propios, extranjerismos), reescríbela como se pronuncia: "Mbappé" → "Embapé", "Guardiola" queda bien.
- Mezcla con música: voz a 0 dB, música −18 dB bajo la voz (`sidechaincompress` o volumen fijo).

## Límites

- Es TTS libre: suena bien, pero no actúa como un doblador profesional. Para más expresividad, el siguiente paso sería un motor de clonación de voz (XTTS, F5-TTS) o ElevenLabs con una clave del usuario.
- No imites la voz de una persona real concreta. Las voces de aquí son genéricas.
