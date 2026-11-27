# videos

Proyecto para crear videos animados de caricaturas cómicas con Claude Code, usando código (Remotion, React, three.js).

## Skills instaladas (`.claude/skills/`)

| Skill | Origen | Para qué sirve |
|---|---|---|
| `remotion-best-practices` | [remotion-dev/skills](https://github.com/remotion-dev/skills) (oficial de Remotion) | Crear y renderizar videos con Remotion: proyecto nuevo, animaciones, audio, subtítulos, render |
| `voces-personajes` | propia (`voces/`) | Doblaje automático: una voz distinta en español para cada personaje (Piper, gratis y sin conexión), con tiempos por frase y apertura de boca por frame |
| `cartoon-3d-short` | [mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) (MIT) | Cortos de caricatura de 55-70 s: personajes 2D con contorno de tinta en un mundo 3D, cámara, narración, efectos de sonido y música sintetizados |

Se quitaron de `cartoon-3d-short` las carpetas `references/frames` y `references/sheets`, que tenían fotogramas de un canal ajeno. Los informes de estilo en texto se mantienen.

## Uso

En una sesión de Claude Code con este repo, pide por ejemplo:

> Crea un corto animado de caricatura sobre ... usando la skill cartoon-3d-short

o invoca `/cartoon-3d-short` o `/remotion-best-practices`.

## Voces

```bash
bash voces/instalar.sh     # una vez: motor Piper + 6 voces en español (~390 MB, no se suben a git)
voces/.venv/bin/python voces/doblaje.py voces/ejemplo/guion.txt --reparto voces/ejemplo/reparto.json --salida voces/salida/ejemplo
```

Detalles del guion, el reparto y los efectos en `.claude/skills/voces-personajes/SKILL.md`.

## Requisitos

- Node.js 18+ y `ffmpeg`
- Python 3 (scripts de audio y control de calidad)
- Licencia de Remotion: gratis para personas y equipos pequeños; las empresas grandes necesitan licencia ([remotion.dev/license](https://remotion.dev/license))
