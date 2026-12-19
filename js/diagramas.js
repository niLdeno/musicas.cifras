// =========================================================
// DIAGRAMAS COMPACTOS: o acorde em tamanho de ficha
// Usados na tela de Acordes e no painel "Acordes" de quem está tocando.
// O desenho grande, com os trastes, fica em acordes.js.
// =========================================================
const NOMES_NOTAS = {
  C: "Dó", "C#": "Dó sustenido", D: "Ré", "D#": "Ré sustenido", E: "Mi", F: "Fá",
  "F#": "Fá sustenido", G: "Sol", "G#": "Sol sustenido", A: "Lá", "A#": "Lá sustenido", B: "Si",
};

// "Bbm7" → "A#": a nota que dá nome ao acorde, sempre em sustenido.
function notaFundamental(acorde) {
  const m = /^[A-G][#b]?/.exec(acorde || "");
  if (!m) return "";
  const natural = NOTAS.indexOf(m[0][0]);
  const desvio = m[0][1] === "#" ? 1 : m[0][1] === "b" ? 11 : 0;
  return NOTAS[(natural + desvio) % 12];
}

function notasDoAcorde(acorde) {
  const dados = obterNotasAcordeTeclado(acorde);
  if (!dados || !dados.exata) return []; // melhor sem notas do que com notas erradas
  const baixo = dados.baixoPc === null ? [] : [NOTAS[dados.baixoPc]];
  return [...new Set([...baixo, ...dados.nomes])];
}

function miniViolao(forma) {
  const casas = (forma.posicoes || []).map(Number);
  if (casas.length !== 6) return "";
  const presas = casas.filter((c) => c > 0);
  const maior = Math.max(0, ...presas);
  const inicio = maior > 5 ? Math.min(...presas) : 1;
  const linhas = Math.max(4, maior - inicio + 1);
  const x = (corda) => 16 + corda * 12;
  const y = (casa) => 16 + casa * (60 / linhas);
  let svg = "";
  for (let i = 0; i <= linhas; i++) {
    svg += `<path class="${i === 0 && inicio === 1 ? "mini-pestana" : "mini-linha"}" d="M16 ${y(i)}H76"/>`;
  }
  casas.forEach((casa, c) => {
    svg += `<path class="mini-linha" d="M${x(c)} 16V76"/>`;
    if (casa <= 0) svg += `<text x="${x(c)}" y="10">${casa === 0 ? "○" : "×"}</text>`;
  });
  if (inicio > 1) svg += `<text x="6" y="${y(0.5) + 3}">${inicio}ª</text>`;

  // Mesmo dedo na mesma casa em várias cordas = pestana
  const barras = {};
  (forma.dedos || []).forEach((dedo, c) => {
    if (dedo && casas[c] > 0) (barras[`${casas[c]}-${dedo}`] ||= []).push(c);
  });
  Object.entries(barras).forEach(([chave, cordas]) => {
    if (cordas.length < 2) return;
    const alt = y(parseInt(chave) - inicio + 0.5);
    svg += `<path class="mini-barra" d="M${x(cordas[0])} ${alt}H${x(cordas[cordas.length - 1])}"/>`;
  });
  casas.forEach((casa, c) => {
    if (casa > 0) svg += `<circle class="mini-dedo" cx="${x(c)}" cy="${y(casa - inicio + 0.5)}" r="4.6"/>`;
  });
  return `<svg class="mini" viewBox="0 0 88 80" aria-hidden="true">${svg}</svg>`;
}

function miniTeclado(acorde) {
  const dados = obterNotasAcordeTeclado(acorde);
  if (!dados || !dados.exata) return "";
  const marcada = (nota) => (nota === dados.rootPc ? " mini-raiz" : dados.tons.includes(nota) || nota === dados.baixoPc ? " mini-tom" : "");
  const brancas = [0, 2, 4, 5, 7, 9, 11]
    .map((nota, i) => `<rect class="mini-branca${marcada(nota)}" x="${2 + i * 12}" y="12" width="12" height="56"/>`);
  const pretas = [[1, 1], [3, 2], [6, 4], [8, 5], [10, 6]]
    .map(([nota, depois]) => `<rect class="mini-preta${marcada(nota)}" x="${2 + depois * 12 - 4}" y="12" width="8" height="34"/>`);
  return `<svg class="mini" viewBox="0 0 88 80" aria-hidden="true">${brancas.join("")}${pretas.join("")}</svg>`;
}

function miniDiagrama(acorde) {
  const forma = instrumentoAtual !== "teclado" && obterTodasPosicoesAcorde(acorde)[0];
  const desenho = instrumentoAtual === "teclado" ? miniTeclado(acorde) : forma && miniViolao(forma);
  return desenho || `<span class="mini mini-vazio">Sem diagrama</span>`;
}

function fichaAcordeHtml(acorde, marca = "div", atributos = "") {
  return `<${marca} class="ficha-acorde" ${atributos}>
    <strong>${escaparHtml(acorde)}</strong>
    ${miniDiagrama(acorde)}
    <small>${notasDoAcorde(acorde).join(" ")}</small>
  </${marca}>`;
}
