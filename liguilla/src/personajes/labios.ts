/**
 * Lip-sync por visemas (método de Preston Blair): cada sonido tiene una forma de boca.
 * El doblaje da la apertura por frame (boca[]); aquí se reparte el texto sobre los
 * frames con voz para saber QUÉ forma toca: vocales sostenidas, consonantes al vuelo,
 * reposo en los silencios.
 */
export type Visema = "reposo" | "A" | "E" | "I" | "O" | "U" | "MBP" | "FV" | "L" | "C";

const MAPA: Record<string, Visema> = {
  a: "A", á: "A", e: "E", é: "E", i: "I", í: "I", y: "I", o: "O", ó: "O", u: "U", ú: "U", ü: "U",
  m: "MBP", b: "MBP", p: "MBP", v: "MBP", f: "FV", l: "L", r: "L", n: "L", d: "L", t: "L",
};

const cache = new Map<string, Visema[]>();

/** Visema para el frame `local` de una frase (texto + envolvente de boca por frame). */
export const visemaEn = (texto: string, boca: number[], local: number): Visema => {
  if (local < 0 || local >= boca.length) return "reposo";
  let seq = cache.get(texto + boca.length);
  if (!seq) {
    const letras = [...texto.toLowerCase()].filter((c) => /[a-záéíóúüñ]/.test(c));
    const sonoros = boca.map((b, i) => (b > 0.12 ? i : -1)).filter((i) => i >= 0);
    seq = boca.map(() => "reposo" as Visema);
    sonoros.forEach((frame, k) => {
      const c = letras[Math.min(letras.length - 1, Math.floor((k / sonoros.length) * letras.length))] ?? "a";
      seq![frame] = MAPA[c] ?? "C";
    });
    // las consonantes de cierre (M/B/P) mandan aunque duren un frame: cerrar los labios se nota
    cache.set(texto + boca.length, seq);
  }
  return seq[local];
};
