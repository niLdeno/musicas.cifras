const DICIONARIO_BRASIL = {
  // === FAMÍLIA DÓ (C) ===
  'C': [
    { posicoes: [-1, 3, 2, 0, 1, 0], dedos: [null, 3, 2, null, 1, null] },
    { posicoes: [-1, 3, 2, 0, 1, 3], dedos: [null, 3, 2, null, 1, 4] },  // Aberta alt. (Sol agudo no lugar do Mi solto)
    { posicoes: [-1, 3, 5, 5, 5, 3], dedos: [null, 1, 2, 3, 4, 1] }, // Pestana 3ª
    { posicoes: [8, 10, 10, 9, 8, 8], dedos: [1, 3, 4, 2, 1, 1] }    // Pestana 8ª
  ],
  'Cm': [
    { posicoes: [-1, 3, 5, 5, 4, 3], dedos: [null, 1, 3, 4, 2, 1] },
    { posicoes: [8, 10, 10, 8, 8, 8], dedos: [1, 3, 4, 1, 1, 1] }
  ],
  'C7': [
    { posicoes: [-1, 3, 2, 3, 1, 0], dedos: [null, 3, 2, 4, 1, null] },
    { posicoes: [-1, 3, 2, 3, 1, 3], dedos: [null, 3, 2, 4, 1, 4] } // Aberta alt., mais cheia
  ],
  'C7M': [
    { posicoes: [-1, 3, 2, 0, 0, 0], dedos: [null, 3, 2, null, null, null] },
    { posicoes: [-1, 3, 2, 0, 0, 3], dedos: [null, 3, 2, null, null, 4] } // Aberta alt., mais cheia
  ],
  'Cm7': [{ posicoes: [-1, 3, 5, 3, 4, 3], dedos: [null, 1, 3, 1, 2, 1] }],
  'C7(9)': [{ posicoes: [-1, 3, 2, 3, 3, -1], dedos: [null, 2, 1, 3, 4, null] }],
  'Cdim': [{ posicoes: [-1, 3, 4, 2, 4, -1], dedos: [null, 2, 3, 1, 4, null] }],
  'Cm7(b5)': [{ posicoes: [-1, 3, 4, 3, 4, -1], dedos: [null, 1, 3, 2, 4, null] }],
  'Csus4': [{ posicoes: [-1, 3, 3, 0, 1, 1], dedos: [null, 3, 4, null, 1, 1] }],

  // === FAMÍLIA DÓ SUSTENIDO (C#) ===
  'C#': [
    { posicoes: [-1, 4, 6, 6, 6, 4], dedos: [null, 1, 2, 3, 4, 1] },
    { posicoes: [9, 11, 11, 10, 9, 9], dedos: [1, 3, 4, 2, 1, 1] }
  ],
  'C#m': [
    { posicoes: [-1, 4, 6, 6, 5, 4], dedos: [null, 1, 3, 4, 2, 1] },
    { posicoes: [9, 11, 11, 9, 9, 9], dedos: [1, 3, 4, 1, 1, 1] }
  ],
  'C#7': [{ posicoes: [-1, 4, 6, 4, 6, 4], dedos: [null, 1, 3, 1, 4, 1] }],
  'C#7M': [{ posicoes: [-1, 4, 6, 5, 6, 4], dedos: [null, 1, 3, 2, 4, 1] }],
  'C#m7': [{ posicoes: [-1, 4, 6, 4, 5, 4], dedos: [null, 1, 3, 1, 2, 1] }],
  'C#7(9)': [{ posicoes: [-1, 4, 3, 4, 4, -1], dedos: [null, 2, 1, 3, 4, null] }],
  'C#dim': [{ posicoes: [-1, 4, 5, 3, 5, -1], dedos: [null, 2, 3, 1, 4, null] }],
  'C#m7(b5)': [{ posicoes: [-1, 4, 5, 4, 5, -1], dedos: [null, 1, 3, 2, 4, null] }],
  'C#sus4': [{ posicoes: [-1, 4, 6, 6, 7, 4], dedos: [null, 1, 2, 3, 4, 1] }],

  // === FAMÍLIA RÉ (D) ===
  'D': [
    { posicoes: [-1, -1, 0, 2, 3, 2], dedos: [null, null, null, 1, 3, 2] },
    { posicoes: [-1, 5, 7, 7, 7, 5], dedos: [null, 1, 2, 3, 4, 1] },
    { posicoes: [10, 12, 12, 11, 10, 10], dedos: [1, 3, 4, 2, 1, 1] }
  ],
  'Dm': [
    { posicoes: [-1, -1, 0, 2, 3, 1], dedos: [null, null, null, 2, 3, 1] },
    { posicoes: [-1, 5, 7, 7, 6, 5], dedos: [null, 1, 3, 4, 2, 1] }
  ],
  'D7': [{ posicoes: [-1, -1, 0, 2, 1, 2], dedos: [null, null, null, 2, 1, 3] }],
  'D7M': [{ posicoes: [-1, -1, 0, 2, 2, 2], dedos: [null, null, null, 1, 2, 3] }],
  'Dm7': [{ posicoes: [-1, -1, 0, 2, 1, 1], dedos: [null, null, null, 2, 1, 1] }],
  'D7(9)': [{ posicoes: [-1, 5, 4, 5, 5, -1], dedos: [null, 2, 1, 3, 4, null] }],
  'Ddim': [{ posicoes: [-1, -1, 0, 1, 0, 1], dedos: [null, null, null, 1, null, 2] }],
  'Dm7(b5)': [{ posicoes: [-1, -1, 0, 1, 1, 1], dedos: [null, null, null, 1, 2, 3] }],
  'Dsus4': [{ posicoes: [-1, -1, 0, 2, 3, 3], dedos: [null, null, null, 1, 3, 4] }],

  // === FAMÍLIA RÉ SUSTENIDO (D#) ===
  'D#': [
    { posicoes: [-1, -1, 1, 3, 4, 3], dedos: [null, null, 1, 2, 4, 3] },
    { posicoes: [-1, 6, 8, 8, 8, 6], dedos: [null, 1, 2, 3, 4, 1] }
  ],
  'D#m': [
    { posicoes: [-1, -1, 1, 3, 4, 2], dedos: [null, null, 1, 3, 4, 2] },
    { posicoes: [-1, 6, 8, 8, 7, 6], dedos: [null, 1, 3, 4, 2, 1] }
  ],
  'D#7': [{ posicoes: [-1, 6, 8, 6, 8, 6], dedos: [null, 1, 3, 1, 4, 1] }],
  'D#7M': [{ posicoes: [-1, 6, 8, 7, 8, 6], dedos: [null, 1, 3, 2, 4, 1] }],
  'D#m7': [{ posicoes: [-1, 6, 8, 6, 7, 6], dedos: [null, 1, 3, 1, 2, 1] }],
  'D#7(9)': [{ posicoes: [-1, 6, 5, 6, 6, -1], dedos: [null, 2, 1, 3, 4, null] }],
  'D#dim': [{ posicoes: [-1, -1, 1, 2, 1, 2], dedos: [null, null, 1, 3, 2, 4] }],
  'D#m7(b5)': [{ posicoes: [-1, 6, 7, 6, 7, -1], dedos: [null, 1, 3, 2, 4, null] }],
  'D#sus4': [{ posicoes: [-1, 6, 8, 8, 9, 6], dedos: [null, 1, 2, 3, 4, 1] }],

  // === FAMÍLIA MI (E) ===
  'E': [
    { posicoes: [0, 2, 2, 1, 0, 0], dedos: [null, 2, 3, 1, null, null] },
    { posicoes: [-1, 7, 9, 9, 9, 7], dedos: [null, 1, 2, 3, 4, 1] }
  ],
  'Em': [
    { posicoes: [0, 2, 2, 0, 0, 0], dedos: [null, 2, 3, null, null, null] },
    { posicoes: [-1, 7, 9, 9, 8, 7], dedos: [null, 1, 3, 4, 2, 1] }
  ],
  'E7': [{ posicoes: [0, 2, 0, 1, 0, 0], dedos: [null, 2, null, 1, null, null] }],
  'E7M': [{ posicoes: [0, 2, 1, 1, 0, 0], dedos: [null, 3, 1, 2, null, null] }],
  'Em7': [
    { posicoes: [0, 2, 2, 0, 3, 0], dedos: [null, 1, 2, null, 4, null] },
    { posicoes: [0, 2, 0, 0, 0, 0], dedos: [null, 2, null, null, null, null] } // Aberta "fácil" - só 1 dedo
  ],
  'E7(9)': [{ posicoes: [0, 2, 0, 1, 0, 2], dedos: [null, 2, null, 1, null, 4] }],
  'Edim': [{ posicoes: [0, 1, 2, 0, 2, 0], dedos: [null, 1, 2, null, 3, null] }],
  'Em7(b5)': [{ posicoes: [0, 1, 0, 0, 3, 0], dedos: [null, 1, null, null, 4, null] }],
  'Esus4': [{ posicoes: [0, 2, 2, 2, 0, 0], dedos: [null, 2, 3, 4, null, null] }],

  // === FAMÍLIA FÁ (F) ===
  'F': [
    { posicoes: [1, 3, 3, 2, 1, 1], dedos: [1, 3, 4, 2, 1, 1] },
    { posicoes: [-1, 8, 10, 10, 10, 8], dedos: [null, 1, 2, 3, 4, 1] }
  ],
  'Fm': [
    { posicoes: [1, 3, 3, 1, 1, 1], dedos: [1, 3, 4, 1, 1, 1] },
    { posicoes: [-1, 8, 10, 10, 9, 8], dedos: [null, 1, 3, 4, 2, 1] }
  ],
  'F7': [{ posicoes: [1, 3, 1, 2, 1, 1], dedos: [1, 3, 1, 2, 1, 1] }],
  'F7M': [{ posicoes: [-1, -1, 3, 2, 1, 0], dedos: [null, null, 3, 2, 1, null] }],
  'Fm7': [{ posicoes: [1, 3, 1, 1, 1, 1], dedos: [1, 3, 1, 1, 1, 1] }],
  'F7(9)': [{ posicoes: [1, 3, 1, 2, 1, 3], dedos: [1, 3, 1, 2, 1, 4] }],
  'Fdim': [{ posicoes: [-1, -1, 3, 4, 3, 4], dedos: [null, null, 1, 3, 2, 4] }],
  'Fm7(b5)': [{ posicoes: [1, 2, 1, 1, -1, -1], dedos: [1, 2, 1, 1, null, null] }],
  'Fsus4': [{ posicoes: [1, 3, 3, 3, 1, 1], dedos: [1, 2, 3, 4, 1, 1] }],

  // === FAMÍLIA FÁ SUSTENIDO (F#) ===
  'F#': [
    { posicoes: [2, 4, 4, 3, 2, 2], dedos: [1, 3, 4, 2, 1, 1] },
    { posicoes: [-1, 9, 11, 11, 11, 9], dedos: [null, 1, 2, 3, 4, 1] }
  ],
  'F#m': [
    { posicoes: [2, 4, 4, 2, 2, 2], dedos: [1, 3, 4, 1, 1, 1] },
    { posicoes: [-1, 9, 11, 11, 10, 9], dedos: [null, 1, 3, 4, 2, 1] }
  ],
  'F#7': [{ posicoes: [2, 4, 2, 3, 2, 2], dedos: [1, 3, 1, 2, 1, 1] }],
  'F#7M': [{ posicoes: [2, -1, 3, 3, 2, -1], dedos: [1, null, 3, 4, 2, null] }],
  'F#m7': [{ posicoes: [2, 4, 2, 2, 2, 2], dedos: [1, 3, 1, 1, 1, 1] }],
  'F#7(9)': [{ posicoes: [2, 4, 2, 3, 2, 4], dedos: [1, 3, 1, 2, 1, 4] }],
  'F#dim': [{ posicoes: [2, -1, 1, 2, 1, -1], dedos: [2, null, 1, 3, 1, null] }],
  'F#m7(b5)': [{ posicoes: [2, -1, 2, 2, 1, -1], dedos: [2, null, 3, 4, 1, null] }],
  'F#sus4': [{ posicoes: [2, 4, 4, 4, 2, 2], dedos: [1, 2, 3, 4, 1, 1] }],

  // === FAMÍLIA SOL (G) ===
  'G': [
    { posicoes: [3, 2, 0, 0, 0, 3], dedos: [3, 2, null, null, null, 4] },
    { posicoes: [3, 2, 0, 0, 3, 3], dedos: [3, 2, null, null, 4, 4] },       // Aberta "completa" - 4 dedos
    { posicoes: [3, 5, 5, 4, 3, 3], dedos: [1, 3, 4, 2, 1, 1] }
  ],
  'Gm': [
    { posicoes: [3, 5, 5, 3, 3, 3], dedos: [1, 3, 4, 1, 1, 1] },
    { posicoes: [-1, 10, 12, 12, 11, 10], dedos: [null, 1, 3, 4, 2, 1] }
  ],
  'G7': [{ posicoes: [3, 2, 0, 0, 0, 1], dedos: [3, 2, null, null, null, 1] }],
  'G7M': [{ posicoes: [3, 2, 0, 0, 0, 2], dedos: [3, 2, null, null, null, 1] }],
  'Gm7': [{ posicoes: [3, 5, 3, 3, 3, 3], dedos: [1, 3, 1, 1, 1, 1] }],
  'G7(9)': [{ posicoes: [3, -1, 3, 2, 0, -1], dedos: [2, null, 3, 1, null, null] }],
  'Gdim': [{ posicoes: [3, 4, 5, 3, 5, 3], dedos: [1, 2, 3, 1, 4, 1] }],
  'Gm7(b5)': [{ posicoes: [3, 4, 3, 3, -1, -1], dedos: [1, 2, 1, 1, null, null] }],
  'Gsus4': [{ posicoes: [3, 3, 0, 0, 3, 3], dedos: [1, 2, null, null, 3, 4] }],

  // === FAMÍLIA SOL SUSTENIDO (G#) ===
  'G#': [
    { posicoes: [4, 6, 6, 5, 4, 4], dedos: [1, 3, 4, 2, 1, 1] }
  ],
  'G#m': [
    { posicoes: [4, 6, 6, 4, 4, 4], dedos: [1, 3, 4, 1, 1, 1] }
  ],
  'G#7': [{ posicoes: [4, 6, 4, 5, 4, 4], dedos: [1, 3, 1, 2, 1, 1] }],
  'G#7M': [{ posicoes: [4, -1, 5, 5, 4, -1], dedos: [1, null, 3, 4, 2, null] }],
  'G#m7': [{ posicoes: [4, 6, 4, 4, 4, 4], dedos: [1, 3, 1, 1, 1, 1] }],
  'G#7(9)': [{ posicoes: [4, -1, 4, 5, 4, 6], dedos: [1, null, 1, 2, 1, 4] }],
  'G#dim': [{ posicoes: [4, -1, 3, 4, 3, -1], dedos: [2, null, 1, 3, 1, null] }],
  'G#m7(b5)': [{ posicoes: [4, -1, 4, 4, 3, -1], dedos: [2, null, 3, 4, 1, null] }],
  'G#sus4': [{ posicoes: [4, 6, 6, 6, 4, 4], dedos: [1, 2, 3, 4, 1, 1] }],

  // === FAMÍLIA LÁ (A) ===
  'A': [
    { posicoes: [-1, 0, 2, 2, 2, 0], dedos: [null, null, 1, 2, 3, null] },
    { posicoes: [5, 7, 7, 6, 5, 5], dedos: [1, 3, 4, 2, 1, 1] }
  ],
  'Am': [
    { posicoes: [-1, 0, 2, 2, 1, 0], dedos: [null, null, 2, 3, 1, null] },
    { posicoes: [5, 7, 7, 5, 5, 5], dedos: [1, 3, 4, 1, 1, 1] }
  ],
  'A7': [{ posicoes: [-1, 0, 2, 0, 2, 0], dedos: [null, null, 2, null, 3, null] }],
  'A7M': [{ posicoes: [-1, 0, 2, 1, 2, 0], dedos: [null, null, 2, 1, 3, null] }],
  'Am7': [{ posicoes: [-1, 0, 2, 0, 1, 0], dedos: [null, null, 2, null, 1, null] }],
  'A9': [{ posicoes: [-1, 0, 2, 4, 2, 0], dedos: [null, null, 1, 4, 2, null] }],
  'Adim': [{ posicoes: [-1, 0, 1, 2, 1, 2], dedos: [null, null, 1, 3, 2, 4] }],
  'Am7(b5)': [{ posicoes: [-1, 0, 1, 0, 1, -1], dedos: [null, null, 1, null, 2, null] }],
  'Asus4': [{ posicoes: [-1, 0, 2, 2, 3, 0], dedos: [null, null, 1, 2, 3, null] }],

  // === FAMÍLIA LÁ SUSTENIDO (A#) ===
  'A#': [
    { posicoes: [-1, 1, 3, 3, 3, 1], dedos: [null, 1, 2, 3, 4, 1] },
    { posicoes: [6, 8, 8, 7, 6, 6], dedos: [1, 3, 4, 2, 1, 1] }
  ],
  'A#m': [
    { posicoes: [-1, 1, 3, 3, 2, 1], dedos: [null, 1, 3, 4, 2, 1] },
    { posicoes: [6, 8, 8, 6, 6, 6], dedos: [1, 3, 4, 1, 1, 1] }
  ],
  'A#7': [{ posicoes: [-1, 1, 3, 1, 3, 1], dedos: [null, 1, 3, 1, 4, 1] }],
  'A#7M': [{ posicoes: [-1, 1, 3, 2, 3, 1], dedos: [null, 1, 3, 2, 4, 1] }],
  'A#m7': [{ posicoes: [-1, 1, 3, 1, 2, 1], dedos: [null, 1, 3, 1, 2, 1] }],
  'A#7(9)': [{ posicoes: [-1, 1, 0, 1, 1, -1], dedos: [null, 2, null, 3, 4, null] }],
  'A#dim': [{ posicoes: [-1, 1, 2, 0, 2, -1], dedos: [null, 1, 2, null, 3, null] }],
  'A#m7(b5)': [{ posicoes: [-1, 1, 2, 1, 2, -1], dedos: [null, 1, 3, 2, 4, null] }],
  'A#sus4': [{ posicoes: [-1, 1, 3, 3, 4, 1], dedos: [null, 1, 2, 3, 4, 1] }],

  // === FAMÍLIA SI (B) ===
  'B': [
    { posicoes: [-1, 2, 4, 4, 4, 2], dedos: [null, 1, 2, 3, 4, 1] },
    { posicoes: [7, 9, 9, 8, 7, 7], dedos: [1, 3, 4, 2, 1, 1] }
  ],
  'Bm': [
    { posicoes: [-1, 2, 4, 4, 3, 2], dedos: [null, 1, 3, 4, 2, 1] },
    { posicoes: [7, 9, 9, 7, 7, 7], dedos: [1, 3, 4, 1, 1, 1] }
  ],
  'B7': [{ posicoes: [-1, 2, 1, 2, 0, 2], dedos: [null, 2, 1, 3, null, 4] }],
  'B7M': [{ posicoes: [-1, 2, 4, 3, 4, 2], dedos: [null, 1, 3, 2, 4, 1] }],
  'Bm7': [{ posicoes: [-1, 2, 4, 2, 3, 2], dedos: [null, 1, 3, 1, 2, 1] }],
  'B7(9)': [{ posicoes: [-1, 2, 1, 2, 2, -1], dedos: [null, 2, 1, 3, 4, null] }],
  'Bdim': [{ posicoes: [-1, 2, 3, 1, 3, -1], dedos: [null, 2, 4, 1, 3, null] }],
  'Bm7(b5)': [{ posicoes: [-1, 2, 3, 2, 3, -1], dedos: [null, 1, 3, 2, 4, null] }],
  'Bsus4': [{ posicoes: [-1, 2, 4, 4, 5, 2], dedos: [null, 1, 2, 3, 4, 1] }],

  // =======================================================
  // Acordes extras extraídos do e-book "80 Passagens Mais
  // Usadas no Violão" (Daniel Gomes / Canal do Violão e
  // Guitarra) - Mini Dicionário de Acordes.
  // Formas geradas seguindo o mesmo padrão CAGED já usado
  // acima (aberta para C/D/E/G/A, pestana A/E para o resto)
  // e conferidas nota a nota contra a fórmula de cada acorde.
  // =======================================================

  // === X6 - maior com sexta ===
  'C6': [{ posicoes: [-1, 3, 2, 2, 1, 0], dedos: [null, 3, 2, 2, 1, null] }],
  'C#6': [{ posicoes: [-1, 4, 6, 6, 6, 6], dedos: [null, 1, 2, 2, 2, 2] }],
  'D6': [{ posicoes: [-1, -1, 0, 2, 0, 2], dedos: [null, null, null, 1, null, 2] }],
  'D#6': [{ posicoes: [-1, 6, 8, 8, 8, 8], dedos: [null, 1, 2, 2, 2, 2] }],
  'E6': [{ posicoes: [0, 2, 2, 1, 2, 0], dedos: [null, 2, 3, 1, 4, null] }],
  'F6': [{ posicoes: [1, 3, 3, 2, 3, 1], dedos: [1, 3, 4, 2, 3, 1] }],
  'F#6': [{ posicoes: [2, 4, 4, 3, 4, 2], dedos: [1, 3, 4, 2, 3, 1] }],
  'G6': [{ posicoes: [3, 2, 0, 0, 0, 0], dedos: [2, 1, null, null, null, null] }],
  'G#6': [{ posicoes: [4, 6, 6, 5, 6, 4], dedos: [1, 3, 4, 2, 3, 1] }],
  'A6': [{ posicoes: [-1, 0, 2, 2, 2, 2], dedos: [null, null, 1, 1, 1, 1] }],
  'A#6': [{ posicoes: [-1, 1, 3, 3, 3, 3], dedos: [null, 1, 2, 2, 2, 2] }],
  'B6': [{ posicoes: [-1, 2, 4, 4, 4, 4], dedos: [null, 1, 2, 2, 2, 2] }],

  // === Xm6 - menor com sexta ===
  'Cm6': [{ posicoes: [-1, 3, 5, 5, 4, 5], dedos: [null, 1, 3, 3, 2, 4] }],
  'C#m6': [{ posicoes: [-1, 4, 6, 6, 5, 6], dedos: [null, 1, 3, 3, 2, 4] }],
  'Dm6': [{ posicoes: [-1, -1, 0, 2, 0, 1], dedos: [null, null, null, 2, null, 1] }],
  'D#m6': [{ posicoes: [-1, 6, 8, 8, 7, 8], dedos: [null, 1, 3, 3, 2, 4] }],
  'Em6': [{ posicoes: [0, 2, 2, 0, 2, 0], dedos: [null, 1, 2, null, 3, null] }],
  'Fm6': [{ posicoes: [1, 3, 3, 1, 3, 1], dedos: [1, 2, 3, 1, 4, 1] }],
  'F#m6': [{ posicoes: [2, 4, 4, 2, 4, 2], dedos: [1, 2, 3, 1, 4, 1] }],
  'Gm6': [{ posicoes: [3, 5, 5, 3, 5, 3], dedos: [1, 2, 3, 1, 4, 1] }],
  'G#m6': [{ posicoes: [4, 6, 6, 4, 6, 4], dedos: [1, 2, 3, 1, 4, 1] }],
  'Am6': [{ posicoes: [-1, 0, 2, 2, 1, 2], dedos: [null, null, 2, 3, 1, 4] }],
  'A#m6': [{ posicoes: [-1, 1, 3, 3, 2, 3], dedos: [null, 1, 3, 4, 2, 4] }],
  'Bm6': [{ posicoes: [-1, 2, 4, 4, 3, 4], dedos: [null, 1, 3, 4, 2, 4] }],

  // === Xm7M - menor com sétima maior ===
  'Cm7M': [{ posicoes: [-1, 3, 5, 4, 4, 3], dedos: [null, 1, 4, 2, 3, 1] }],
  'C#m7M': [{ posicoes: [-1, 4, 6, 5, 5, 4], dedos: [null, 1, 4, 2, 3, 1] }],
  'Dm7M': [{ posicoes: [-1, -1, 0, 2, 2, 1], dedos: [null, null, null, 3, 2, 1] }],
  'D#m7M': [{ posicoes: [-1, 6, 8, 7, 7, 6], dedos: [null, 1, 4, 2, 3, 1] }],
  'Em7M': [{ posicoes: [0, 2, 1, 0, 0, 0], dedos: [null, 3, 1, null, null, null] }],
  'Fm7M': [{ posicoes: [1, 3, 2, 1, 1, 1], dedos: [1, 4, 2, 1, 1, 1] }],
  'F#m7M': [{ posicoes: [2, 4, 3, 2, 2, 2], dedos: [1, 4, 2, 1, 1, 1] }],
  'Gm7M': [{ posicoes: [3, 5, 4, 3, 3, 3], dedos: [1, 4, 2, 1, 1, 1] }],
  'G#m7M': [{ posicoes: [4, 6, 5, 4, 4, 4], dedos: [1, 4, 2, 1, 1, 1] }],
  'Am7M': [{ posicoes: [-1, 0, 2, 1, 1, 0], dedos: [null, null, 3, 1, 2, null] }],
  'A#m7M': [{ posicoes: [-1, 1, 3, 2, 2, 1], dedos: [null, 1, 4, 2, 3, 1] }],
  'Bm7M': [{ posicoes: [-1, 2, 4, 3, 3, 2], dedos: [null, 1, 4, 2, 3, 1] }],

  // === X7M(#5) - maior com sétima maior e quinta aumentada ===
  'C7M(#5)': [{ posicoes: [-1, 3, 6, 4, 5, -1], dedos: [null, 1, 4, 2, 3, null] }],
  'C#7M(#5)': [{ posicoes: [-1, 4, 7, 5, 6, -1], dedos: [null, 1, 4, 2, 3, null] }],
  'D7M(#5)': [{ posicoes: [-1, 5, 8, 6, 7, -1], dedos: [null, 1, 4, 2, 3, null] }],
  'D#7M(#5)': [{ posicoes: [-1, 6, 9, 7, 8, -1], dedos: [null, 1, 4, 2, 3, null] }],
  'E7M(#5)': [{ posicoes: [0, 3, 1, 1, -1, -1], dedos: [null, 3, 1, 2, null, null] }],
  'F7M(#5)': [{ posicoes: [1, 4, 2, 2, -1, -1], dedos: [1, 4, 2, 3, null, null] }],
  'F#7M(#5)': [{ posicoes: [2, 5, 3, 3, -1, -1], dedos: [1, 4, 2, 3, null, null] }],
  'G7M(#5)': [{ posicoes: [3, 6, 4, 4, -1, -1], dedos: [1, 4, 2, 3, null, null] }],
  'G#7M(#5)': [{ posicoes: [4, 7, 5, 5, -1, -1], dedos: [1, 4, 2, 3, null, null] }],
  'A7M(#5)': [{ posicoes: [-1, 0, 3, 1, 2, -1], dedos: [null, null, 4, 1, 2, null] }],
  'A#7M(#5)': [{ posicoes: [-1, 1, 4, 2, 3, -1], dedos: [null, 1, 4, 2, 3, null] }],
  'B7M(#5)': [{ posicoes: [-1, 2, 5, 3, 4, -1], dedos: [null, 1, 4, 2, 3, null] }],

  // =======================================================
  // X9 = com nona adicionada (add9), como se escreve nas cifras
  // brasileiras. A nona com sétima é X7(9), mais acima.
  // =======================================================
  'C9': [
    { posicoes: [-1, 3, 2, 0, 3, 0], dedos: [null, 2, 1, null, 3, null] },
    { posicoes: [-1, 3, 2, 0, 3, 3], dedos: [null, 2, 1, null, 3, 4] }
  ],
  'D9': [{ posicoes: [-1, 5, 4, 2, 5, -1], dedos: [null, 3, 2, 1, 4, null] }],
  'E9': [{ posicoes: [0, 2, 4, 1, 0, 0], dedos: [null, 2, 4, 1, null, null] }],
  'F9': [{ posicoes: [-1, -1, 3, 2, 1, 3], dedos: [null, null, 3, 2, 1, 4] }],
  'G9': [
    { posicoes: [3, 2, 0, 2, 0, 3], dedos: [3, 2, null, 1, null, 4] },
    { posicoes: [3, -1, 0, 2, 0, 3], dedos: [2, null, null, 1, null, 3] }
  ],
  'A9': [{ posicoes: [-1, 0, 2, 4, 2, 0], dedos: [null, null, 1, 4, 2, null] }],
  'A#9': [{ posicoes: [-1, 1, 3, 5, 3, 1], dedos: [null, 1, 2, 4, 3, 1] }],
  'B9': [{ posicoes: [-1, 2, 1, -1, 2, 2], dedos: [null, 2, 1, null, 3, 4] }],

  // === X2 (com segunda, sem terça) e X4 (com quarta) abertos ===
  'D2': [{ posicoes: [-1, -1, 0, 2, 3, 0], dedos: [null, null, null, 1, 3, null] }],
  'A2': [{ posicoes: [-1, 0, 2, 2, 0, 0], dedos: [null, null, 1, 2, null, null] }],
  'E2': [{ posicoes: [0, 2, 4, 4, 0, 0], dedos: [null, 1, 3, 4, null, null] }],
  'G7(4)': [{ posicoes: [3, 3, 0, 0, 1, 1], dedos: [3, 4, null, null, 1, 1] }],
  'A7(4)': [{ posicoes: [-1, 0, 2, 0, 3, 0], dedos: [null, null, 2, null, 3, null] }],
  'D7(4)': [{ posicoes: [-1, -1, 0, 2, 1, 3], dedos: [null, null, null, 3, 1, 4] }],
  'E7(4)': [{ posicoes: [0, 2, 0, 2, 0, 0], dedos: [null, 2, null, 3, null, null] }],
  'G6(9)': [{ posicoes: [3, 2, 2, 2, 3, 3], dedos: [2, 1, 1, 1, 3, 4] }],

  // =======================================================
  // Baixo invertido mais usados nas músicas cadastradas.
  // Os que não estiverem aqui são montados a partir do acorde
  // sem o baixo (ver js/formas-violao.js).
  // =======================================================
  'D/F#': [{ posicoes: [2, -1, 0, 2, 3, 2], dedos: [1, null, null, 2, 4, 3] }],
  'E/G#': [{ posicoes: [4, -1, 2, 1, 0, 0], dedos: [4, null, 2, 1, null, null] }],
  'A/C#': [{ posicoes: [-1, 4, 2, 2, 2, 0], dedos: [null, 4, 1, 1, 1, null] }],
  'G/B': [
    { posicoes: [-1, 2, 0, 0, 3, 3], dedos: [null, 1, null, null, 3, 4] },
    { posicoes: [-1, 2, 0, 0, 0, 3], dedos: [null, 1, null, null, null, 3] }
  ],
  'B/D#': [{ posicoes: [-1, 6, 4, 4, 4, -1], dedos: [null, 3, 1, 1, 1, null] }],
  'C/E': [{ posicoes: [0, 3, 2, 0, 1, 0], dedos: [null, 3, 2, null, 1, null] }],
  'C/G': [{ posicoes: [3, 3, 2, 0, 1, 0], dedos: [4, 3, 2, null, 1, null] }],
  'C/D': [{ posicoes: [-1, -1, 0, 0, 1, 0], dedos: [null, null, null, null, 1, null] }],
  'A/G': [{ posicoes: [3, -1, 2, 2, 2, 0], dedos: [2, null, 1, 1, 1, null] }],
  'A7/E': [{ posicoes: [0, 0, 2, 0, 2, 0], dedos: [null, null, 2, null, 3, null] }],
  'Am/G': [{ posicoes: [3, -1, 2, 2, 1, 0], dedos: [4, null, 2, 3, 1, null] }],
  'Am/E': [{ posicoes: [0, 0, 2, 2, 1, 0], dedos: [null, null, 2, 3, 1, null] }],
  'Bm/A': [{ posicoes: [-1, 0, 4, 4, 3, -1], dedos: [null, null, 3, 4, 2, null] }],
  'E/D': [{ posicoes: [-1, -1, 0, 1, 0, 0], dedos: [null, null, null, 1, null, null] }],
  'E/A': [{ posicoes: [-1, 0, 2, 1, 0, 0], dedos: [null, null, 2, 1, null, null] }],
  'F#m/E': [{ posicoes: [0, 4, 4, 2, 2, 2], dedos: [null, 3, 4, 1, 1, 1] }],
  'F#m7/E': [{ posicoes: [0, -1, 4, 2, 2, 0], dedos: [null, null, 3, 1, 2, null] }],
  'C#m/B': [{ posicoes: [-1, 2, 2, 1, 2, 0], dedos: [null, 2, 3, 1, 4, null] }],
  'C#m/A': [{ posicoes: [-1, 0, 2, 1, 2, 0], dedos: [null, null, 2, 1, 3, null] }],
  'Gm/F': [{ posicoes: [1, -1, 0, 3, 3, 3], dedos: [1, null, null, 3, 3, 3] }],
  'D9/F#': [{ posicoes: [2, -1, 0, 2, 3, 0], dedos: [1, null, null, 2, 3, null] }],
  'D2/A': [{ posicoes: [-1, 0, 0, 2, 3, 0], dedos: [null, null, null, 1, 3, null] }],
};
// Bemóis (Bb, Eb…) e sinônimos (A4 = Asus4, D7+ = D7M…) são resolvidos na
// busca, em js/formas-violao.js: não precisam de chave própria aqui.