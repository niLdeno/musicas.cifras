/*
 * Formas de violão para qualquer acorde que apareça numa cifra.
 *
 * 1. Lê o nome do jeito que a cifra escreve (Bb9, D7+, A4, C°, F#m7/E) e
 *    acha o nome padrão do dicionário (A#9, D7M, Asus4, Cdim, F#m7/E).
 * 2. Completa o DICIONARIO_BRASIL com formas de pestana (fundamental na 6ª,
 *    na 5ª e na 4ª corda) para as 12 notas: toda qualidade abaixo passa a
 *    ter variações em todos os tons.
 * 3. Acorde com baixo invertido sem forma própria: põe o baixo pedido numa
 *    corda grave da forma do acorde sem o baixo (D/F# a partir de D).
 *
 * Expõe: sufixoCanonicoAcorde, partesDoAcorde, chaveDoAcorde,
 *        formasDaBiblioteca, formasComBaixo.
 */
(function (global) {
  "use strict";

  const NOTAS_SUST = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const BEMOIS = { Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#", Cb: "B", Fb: "E", "E#": "F", "B#": "C" };
  const CORDA_SOLTA = [4, 9, 2, 7, 11, 4]; // E A D G B e (classe de altura)
  const ALTURA_SOLTA = [40, 45, 50, 55, 59, 64]; // MIDI, para saber qual nota é a mais grave

  // Jeitos de escrever o mesmo acorde → nome usado no dicionário.
  const SINONIMOS = {
    M: "", maj: "",
    min: "m", "-": "m",
    maj7: "7M", Maj7: "7M", M7: "7M", "7+": "7M", "7maj": "7M", "(7M)": "7M",
    "°": "dim", o: "dim", dim7: "dim", "°7": "dim", "(°)": "dim",
    "ø": "m7(b5)", "ø7": "m7(b5)", m7b5: "m7(b5)", "m7(5-)": "m7(b5)", "m7(-5)": "m7(b5)", "m7/5-": "m7(b5)",
    "4": "sus4", sus: "sus4", "(4)": "sus4",
    add9: "9", "(9)": "9", add2: "9", "(add9)": "9",
    sus2: "2", "(2)": "2",
    "7sus4": "7(4)", "7sus": "7(4)", "74": "7(4)", "7/4": "7(4)", "7(sus4)": "7(4)", "4(7)": "7(4)",
    "69": "6(9)", "6/9": "6(9)", "(6/9)": "6(9)",
    mmaj7: "m7M", "m(maj7)": "m7M", "m(7M)": "m7M", "m7+": "m7M", mM7: "m7M", "m+7": "m7M",
    "+": "aug", "(#5)": "aug", "5+": "aug", "#5": "aug",
    "7/9": "7(9)", "79": "7(9)", "9(7)": "7(9)",
    "7M9": "7M(9)", maj9: "7M(9)", "7M/9": "7M(9)", "7+(9)": "7M(9)",
    "m7/9": "m7(9)", m79: "m7(9)",
    "m7(11)": "m11", "m7/11": "m11",
    "7(11)": "11", "9sus4": "11", "9(4)": "11",
  };

  function sufixoCanonicoAcorde(sufixo) {
    const s = String(sufixo || "").trim()
      .replace(/♭/g, "b").replace(/♯/g, "#").replace(/º/g, "°").replace(/∅/g, "ø").replace(/\s+/g, "");
    return Object.prototype.hasOwnProperty.call(SINONIMOS, s) ? SINONIMOS[s] : s;
  }

  const notaCanonica = (nota) => BEMOIS[nota] || nota;
  const classeDaNota = (nota) => NOTAS_SUST.indexOf(notaCanonica(nota));

  // "F#m7/E" → { raiz: "F#", sufixo: "m7", baixo: "E" }
  function partesDoAcorde(nome) {
    const m = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(String(nome || "").trim());
    return m ? { raiz: m[1], sufixo: m[2], baixo: m[3] || null } : null;
  }

  function chaveDoAcorde(nome) {
    const p = partesDoAcorde(nome);
    if (!p) return String(nome || "").trim();
    return notaCanonica(p.raiz) + sufixoCanonicoAcorde(p.sufixo) + (p.baixo ? "/" + notaCanonica(p.baixo) : "");
  }

  // ---- Formas de pestana: casas relativas à fundamental; null = corda abafada ----
  const _ = null;
  const FORMAS_MOVEIS = {
    "": [[[0, 2, 2, 1, 0, 0], [1, 3, 4, 2, 1, 1]], [[_, 0, 2, 2, 2, 0], [_, 1, 2, 3, 4, 1]], [[_, _, 0, 2, 3, 2], [_, _, 1, 2, 4, 3]]],
    m: [[[0, 2, 2, 0, 0, 0], [1, 3, 4, 1, 1, 1]], [[_, 0, 2, 2, 1, 0], [_, 1, 3, 4, 2, 1]], [[_, _, 0, 2, 3, 1], [_, _, 1, 3, 4, 2]]],
    7: [[[0, 2, 0, 1, 0, 0], [1, 3, 1, 2, 1, 1]], [[_, 0, 2, 0, 2, 0], [_, 1, 3, 1, 4, 1]], [[_, _, 0, 2, 1, 2], [_, _, 1, 3, 2, 4]]],
    "7M": [[[0, _, 1, 1, 0, _], [1, _, 3, 4, 2, _]], [[_, 0, 2, 1, 2, 0], [_, 1, 3, 2, 4, 1]], [[_, _, 0, 2, 2, 2], [_, _, 1, 2, 3, 4]]],
    m7: [[[0, 2, 0, 0, 0, 0], [1, 3, 1, 1, 1, 1]], [[_, 0, 2, 0, 1, 0], [_, 1, 3, 1, 2, 1]], [[_, _, 0, 2, 1, 1], [_, _, 1, 3, 2, 2]]],
    9: [[[0, _, 2, 1, 0, 2], [1, _, 3, 2, 1, 4]], [[_, 0, -1, -3, 0, _], [_, 3, 2, 1, 4, _]], [[_, 0, 2, 4, 2, 0], [_, 1, 2, 4, 3, 1]]],
    2: [[[_, 0, 2, 2, 0, 0], [_, 1, 3, 4, 1, 1]], [[_, _, 0, 2, 3, 0], [_, _, 1, 3, 4, 1]]],
    sus4: [[[0, 2, 2, 2, 0, 0], [1, 2, 3, 4, 1, 1]], [[_, 0, 2, 2, 3, 0], [_, 1, 2, 3, 4, 1]], [[_, _, 0, 2, 3, 3], [_, _, 1, 2, 3, 4]]],
    "7(4)": [[[0, 2, 0, 2, 0, 0], [1, 3, 1, 4, 1, 1]], [[_, 0, 2, 0, 3, 0], [_, 1, 3, 1, 4, 1]], [[_, _, 0, 2, 1, 3], [_, _, 1, 3, 2, 4]]],
    6: [[[0, 2, 2, 1, 2, 0], [1, 3, 3, 2, 4, 1]], [[_, 0, 2, 2, 2, 2], [_, 1, 3, 3, 3, 3]], [[_, _, 0, 2, 0, 2], [_, _, 1, 3, 1, 4]]],
    m6: [[[0, 2, 2, 0, 2, 0], [1, 2, 3, 1, 4, 1]], [[_, 0, 2, -1, 1, _], [_, 2, 4, 1, 3, _]], [[_, _, 0, 2, 0, 1], [_, _, 1, 3, 1, 2]]],
    m7M: [[[0, 2, 1, 0, 0, 0], [1, 4, 2, 1, 1, 1]], [[_, 0, 2, 1, 1, 0], [_, 1, 4, 2, 3, 1]]],
    dim: [[[0, _, -1, 0, -1, _], [2, _, 1, 3, 1, _]], [[_, 0, 1, -1, 1, _], [_, 2, 3, 1, 4, _]], [[_, _, 0, 1, 0, 1], [_, _, 1, 2, 1, 3]]],
    "m7(b5)": [[[0, _, 0, 0, -1, _], [2, _, 3, 4, 1, _]], [[_, 0, 1, 0, 1, _], [_, 1, 3, 2, 4, _]], [[_, _, 0, 1, 1, 1], [_, _, 1, 2, 2, 2]]],
    aug: [[[0, _, 2, 1, 1, _], [1, _, 4, 2, 3, _]], [[_, 0, 3, 2, 2, 1], null]],
    "7(9)": [[[0, _, 0, 1, 0, 2], [1, _, 1, 2, 1, 4]], [[_, 0, -1, 0, 0, _], [_, 2, 1, 3, 3, _]]],
    "7(b9)": [[[0, _, 0, 1, 0, 1], [1, _, 1, 2, 1, 3]], [[_, 0, -1, 0, -1, _], [_, 2, 1, 3, 1, _]]],
    "7(#5)": [[[0, _, 0, 1, 1, _], [1, _, 1, 2, 3, _]], [[_, 0, _, 0, 2, 1], [_, 1, _, 1, 3, 2]]],
    "7M(#5)": [[[0, _, 1, 1, 1, _], [1, _, 2, 3, 4, _]], [[_, 0, 3, 1, 2, _], [_, 1, 4, 2, 3, _]]],
    "7M(9)": [[[0, _, 1, 1, 0, 2], [1, _, 2, 3, 1, 4]], [[_, 0, -1, 1, 0, _], [_, 2, 1, 4, 3, _]]],
    "m7(9)": [[[0, _, 0, 0, 0, 2], [1, _, 1, 1, 1, 4]], [[_, 0, -2, 0, 0, _], [_, 2, 1, 3, 4, _]]],
    "6(9)": [[[_, 0, -1, -1, 0, 0], [_, 2, 1, 1, 3, 3]]],
    11: [[[0, _, 0, 2, 0, 2], [1, _, 1, 3, 1, 4]], [[_, 0, 0, 0, 0, 0], [_, 1, 1, 1, 1, 1]]],
    m11: [[[0, 0, 0, 0, 0, 0], [1, 1, 1, 1, 1, 1]], [[_, 0, 0, 0, 1, 0], [_, 1, 1, 1, 2, 1]]],
  };

  // Uma forma de pestana posta na casa certa para a fundamental pedida.
  function posicionar([casas, dedos], raizPc) {
    const corda = casas.findIndex((c) => c !== null);
    const base = (raizPc - CORDA_SOLTA[corda] + 12) % 12;
    // Casa 0 viraria a forma aberta (já desenhada à mão): sobe uma oitava.
    for (const casa of base === 0 ? [12] : [base, base + 12]) {
      if (casas.some((c) => c !== null && (casa + c < 0 || casa + c > 15))) continue;
      const posicoes = casas.map((c) => (c === null ? -1 : casa + c));
      return { posicoes, dedos: dedos ? dedos.map((d, i) => (posicoes[i] > 0 ? d : null)) : null };
    }
    return null;
  }

  const chaveForma = (f) => JSON.stringify((f.posicoes || []).map(Number));

  function semRepetir(formas) {
    const vistas = new Set();
    return formas.filter((f) => {
      const k = chaveForma(f);
      if (vistas.has(k)) return false;
      vistas.add(k);
      return true;
    });
  }

  function completarDicionario(dic) {
    NOTAS_SUST.forEach((raiz, raizPc) => {
      Object.entries(FORMAS_MOVEIS).forEach(([sufixo, moldes]) => {
        const geradas = moldes.map((m) => posicionar(m, raizPc)).filter(Boolean)
          .sort((a, b) => Math.min(...a.posicoes.filter((p) => p > 0)) - Math.min(...b.posicoes.filter((p) => p > 0)));
        dic[raiz + sufixo] = semRepetir([...(dic[raiz + sufixo] || []), ...geradas]);
      });
    });
  }

  const notasDaForma = (p) => new Set(p.map((c, i) => (c >= 0 ? (CORDA_SOLTA[i] + c) % 12 : -1)).filter((n) => n >= 0));

  // Põe o baixo numa das três cordas mais graves de cada forma, se couber na mão
  // (até 4 casas de abertura), se ele ficar mesmo como a nota mais grave e se o
  // acorde não perder nada além da fundamental ou da quinta (terça, sétima e
  // extensões ficam).
  function formasComBaixo(formas, baixo, raiz) {
    const baixoPc = classeDaNota(baixo);
    const raizPc = classeDaNota(raiz);
    if (baixoPc < 0 || raizPc < 0) return [];
    const dispensaveis = new Set([raizPc, (raizPc + 7) % 12]);
    const saida = [];
    formas.forEach((f) => {
      const p = (f.posicoes || []).map(Number);
      if (p.length !== 6) return;
      for (let corda = 0; corda < 3; corda++) {
        const acima = p.map((c, i) => ({ c, i })).filter((x) => x.i > corda && x.c >= 0);
        if (acima.length < 2) break;
        const presas = acima.filter((x) => x.c > 0).map((x) => x.c);
        const casa0 = (baixoPc - CORDA_SOLTA[corda] + 12) % 12;
        const casa = [casa0, casa0 + 12].find((k) => {
          const todas = k > 0 ? [...presas, k] : presas;
          if (k > 15 || (todas.length && Math.max(...todas) - Math.min(...todas) > 3)) return false;
          return acima.every((x) => ALTURA_SOLTA[x.i] + x.c > ALTURA_SOLTA[corda] + k);
        });
        if (casa === undefined) continue;
        const posicoes = p.map((c, i) => (i < corda ? -1 : i === corda ? casa : c));
        const ficaram = notasDaForma(posicoes);
        if ([...notasDaForma(p)].some((n) => !ficaram.has(n) && !dispensaveis.has(n))) continue;
        saida.push({ posicoes, dedos: f.dedos ? f.dedos.map((d, i) => (i <= corda ? null : d)) : null });
      }
    });
    return semRepetir(saida).slice(0, 4);
  }

  // Formas da biblioteca embutida: pelo nome exato ou pelo nome padrão.
  // DICIONARIO_BRASIL é um const de outro script: existe no escopo global, não em window.
  const biblioteca = () => (typeof DICIONARIO_BRASIL === "undefined" ? {} : DICIONARIO_BRASIL);

  function formasDaBiblioteca(nome) {
    const dic = biblioteca();
    return dic[nome] || dic[chaveDoAcorde(nome)] || [];
  }

  completarDicionario(biblioteca());

  global.sufixoCanonicoAcorde = sufixoCanonicoAcorde;
  global.partesDoAcorde = partesDoAcorde;
  global.chaveDoAcorde = chaveDoAcorde;
  global.formasDaBiblioteca = formasDaBiblioteca;
  global.formasComBaixo = formasComBaixo;
})(typeof window !== "undefined" ? window : this);
