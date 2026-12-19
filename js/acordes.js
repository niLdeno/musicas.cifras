function abrirModalCadastroAcorde() {
  if (!exigirLogado()) return;
  idEdicaoAcordeAtual = null;
  const h2 = document.querySelector("#modal-cadastro-acorde .modal-header h2");
  if (h2) h2.textContent = "Novo acorde";
  document.getElementById("cad-acorde-nome").value = "";
  cordasAcordeAtual = [0, 0, 0, 0, 0, 0];
  dedosAcordeAtual = [null, null, null, null, null, null];
  if (document.getElementById("cad-start-fret"))
    document.getElementById("cad-start-fret").value = 1;
  if (document.getElementById("cad-num-casas"))
    document.getElementById("cad-num-casas").value = 5;
  tecladoSelecao = new Set();
  tecladoRoot = null;
  renderizarBracoInterativo();
  selecionarInstrumentoCadastro("violao");
  document.getElementById("modal-cadastro-acorde").style.display = "flex";
}

function abrirEdicaoAcorde(id) {
  if (!exigirLogado()) return;
  const acorde = dicionarioGlobal.find((a) => a.id === id);
  if (!acorde) return;
  if (!ehAdmin && acorde.ministerio_id !== meuMinisterio?.id) {
    return mostrarToast("Você só pode editar os acordes cadastrados pelo seu ministério.", "erro");
  }
  idEdicaoAcordeAtual = acorde.id;
  const h2 = document.querySelector("#modal-cadastro-acorde .modal-header h2");
  if (h2) h2.textContent = "Editar acorde";
  document.getElementById("cad-acorde-nome").value = acorde.nome;

  const inst = acorde.instrumento === "teclado" ? "teclado" : "violao";

  if (inst === "teclado") {
    // posicoes = teclas marcadas; start_fret = índice da fundamental
    tecladoSelecao = new Set((acorde.posicoes || []).map(Number));
    tecladoRoot = (acorde.start_fret === null || acorde.start_fret === undefined || acorde.start_fret < 0)
      ? null : Number(acorde.start_fret);
    // reseta o construtor de violão para um estado limpo
    cordasAcordeAtual = [0, 0, 0, 0, 0, 0];
    dedosAcordeAtual = [null, null, null, null, null, null];
  } else {
    document.getElementById("cad-start-fret").value = acorde.start_fret || 1;
    document.getElementById("cad-num-casas").value = acorde.num_casas || 5;
    cordasAcordeAtual = [...acorde.posicoes];
    while (cordasAcordeAtual.length < 6) cordasAcordeAtual.push(0);
    dedosAcordeAtual = acorde.dedos
      ? [...acorde.dedos]
      : [null, null, null, null, null, null];
    while (dedosAcordeAtual.length < 6) dedosAcordeAtual.push(null);
    tecladoSelecao = new Set();
    tecladoRoot = null;
  }
  fecharModal("modal-visualizar-acorde");
  renderizarBracoInterativo();
  selecionarInstrumentoCadastro(inst);
  document.getElementById("modal-cadastro-acorde").style.display = "flex";
}

// ===== Construtor de acorde de TECLADO =====
function selecionarInstrumentoCadastro(inst) {
  instrumentoCadastro = inst === "teclado" ? "teclado" : "violao";
  const ehTeclado = instrumentoCadastro === "teclado";
  document.getElementById("builder-violao").style.display = ehTeclado ? "none" : "block";
  document.getElementById("builder-teclado").style.display = ehTeclado ? "block" : "none";
  document.getElementById("btn-cad-violao").setAttribute("aria-pressed", String(!ehTeclado));
  document.getElementById("btn-cad-teclado").setAttribute("aria-pressed", String(ehTeclado));
  if (ehTeclado) renderizarTecladoInterativo();
}

const _PIANO_WHITE_MAP = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 };
const _PIANO_BLACK_AFTER = { 1: 0, 3: 1, 6: 3, 8: 4, 10: 5 };
const _PIANO_IS_BLACK = { 1: 1, 3: 1, 6: 1, 8: 1, 10: 1 };

function renderizarTecladoInterativo() {
  const container = document.getElementById("piano-interativo-render");
  if (!container) return;
  const OCTAVES = 2;
  const totalWhite = 7 * OCTAVES;

  // Teclas brancas
  let whites = '<div class="piano-whites">';
  for (let wi = 0; wi < totalWhite; wi++) {
    const oct = Math.floor(wi / 7);
    const posInOct = wi % 7;
    // semitom da branca
    const semi = [0, 2, 4, 5, 7, 9, 11][posInOct];
    const keyIndex = oct * 12 + semi;
    let dot = "";
    if (tecladoSelecao.has(keyIndex)) {
      const cls = keyIndex === tecladoRoot ? "root" : "nota";
      dot = `<div class="piano-dot ${cls}"></div>`;
    }
    whites += `<div class="piano-white" onclick="togglePianoTecla(${keyIndex})">${dot}</div>`;
  }
  whites += "</div>";

  // Teclas pretas (posicionadas em %)
  let blacks = '<div class="piano-blacks">';
  const blackWpct = (1 / totalWhite) * 0.62 * 100;
  for (let oct = 0; oct < OCTAVES; oct++) {
    for (const s in _PIANO_BLACK_AFTER) {
      const aw = oct * 7 + _PIANO_BLACK_AFTER[s];
      const centerPct = ((aw + 1) / totalWhite) * 100;
      const leftPct = centerPct - blackWpct / 2;
      const keyIndex = oct * 12 + parseInt(s);
      let dot = "";
      if (tecladoSelecao.has(keyIndex)) {
        const cls = keyIndex === tecladoRoot ? "root" : "nota";
        dot = `<div class="piano-dot ${cls}"></div>`;
      }
      blacks += `<div class="piano-black" style="left:${leftPct}%; width:${blackWpct}%;" onclick="togglePianoTecla(${keyIndex})">${dot}</div>`;
    }
  }
  blacks += "</div>";

  container.innerHTML = `<div class="piano-picker">${whites}${blacks}</div>`;
}

// Ciclo: vazio -> nota (laranja) -> fundamental (vermelha) -> remove
function togglePianoTecla(keyIndex) {
  if (!tecladoSelecao.has(keyIndex)) {
    tecladoSelecao.add(keyIndex);
  } else if (tecladoRoot !== keyIndex) {
    tecladoRoot = keyIndex; // vira fundamental (a antiga continua como nota)
  } else {
    tecladoSelecao.delete(keyIndex);
    tecladoRoot = null;
  }
  renderizarTecladoInterativo();
}

// Braço realista e INTERATIVO (mesmo visual dos "Detalhes")
function renderizarBracoInterativo() {
  const container = document.getElementById("braco-interativo-render");
  if (!container) return;
  const startEl = document.getElementById("cad-start-fret");
  const numEl = document.getElementById("cad-num-casas");
  braco_start_fret = startEl ? parseInt(startEl.value || "1") : braco_start_fret;
  braco_num_casas = numEl ? parseInt(numEl.value || "5") : braco_num_casas;
  const startFret = braco_start_fret;
  const numCasas = braco_num_casas;
  const posicoes = cordasAcordeAtual;
  const dedos = dedosAcordeAtual;

  const positionsY = [12, 27.6, 43.2, 58.8, 74.4, 90];
  const stringNames = ['E', 'A', 'D', 'G', 'B', 'e'];
  const fw = 100 / numCasas;
  const getX = (fret) => 100 - ((fret - startFret) * fw + fw / 2);

  // Pestanas (barras) a partir dos dedos repetidos
  let pestanas = [];
  let pestanaMap = {};
  for (let i = 0; i < 6; i++) {
    if (posicoes[i] > 0 && dedos[i]) {
      const key = posicoes[i] + "_" + dedos[i];
      if (!pestanaMap[key]) pestanaMap[key] = { fret: posicoes[i], minStr: i, maxStr: i };
      else {
        pestanaMap[key].minStr = Math.min(pestanaMap[key].minStr, i);
        pestanaMap[key].maxStr = Math.max(pestanaMap[key].maxStr, i);
      }
    }
  }
  pestanas = Object.values(pestanaMap).filter(p => p.maxStr > p.minStr);

  let html = `<div style="width: 100%; font-family: sans-serif; margin: 0 auto;">`;
  html += `<div style="position: relative; display: flex; flex-direction: row-reverse; height: 130px; border-radius: 8px; box-shadow: 0 10px 20px rgba(0,0,0,0.15);">`;

  // Cabeçote (headstock) com O/X clicáveis
  if (startFret === 1) {
    html += `<div style="width: 40px; height: 100%; flex-shrink: 0; border-top: 3px solid #1a0f0a; border-bottom: 3px solid #1a0f0a; border-right: 3px solid #1a0f0a; border-radius: 0 8px 8px 0; background: linear-gradient(to left, #2a1610, #4a2a18); position: relative; overflow: hidden; z-index: 10;">`;
    for (let i = 0; i < 6; i++) {
      const p = posicoes[i];
      const sinal = p === -1 ? '<span style="color:#ef4444; font-weight:bold; font-size:13px;">X</span>' : (p === 0 ? '<span style="color:#22c55e; font-weight:bold; font-size:13px;">O</span>' : '<span style="color:rgba(255,255,255,0.25); font-size:11px;">O</span>');
      html += `<div onclick="toggleStatusCorda(${i})" title="Solta (O) / Mutada (X)" style="position: absolute; width: 100%; top: ${positionsY[i]}%; transform: translateY(-50%); display: flex; flex-direction: row-reverse; justify-content: space-between; padding: 0 5px; box-sizing: border-box; align-items: center; cursor: pointer; height: 16px;">
          <span style="color: rgba(255,255,255,0.35); font-size: 9px; font-family: monospace;">${stringNames[i]}</span>${sinal}
      </div>`;
    }
    html += `</div>`;
    html += `<div style="width: 6px; height: 100%; flex-shrink: 0; background: linear-gradient(to left, #f0e6d2, #d1c5b0); border-left: 1px solid #8a7c66; box-shadow: -2px 0 4px rgba(0,0,0,0.4); z-index: 30;"></div>`;
  } else {
    html += `<div style="width: 40px; height: 100%; flex-shrink: 0; position: relative; display: flex; flex-direction: column; justify-content: center; align-items: center; z-index: 10;">`;
    html += `<div style="font-weight: bold; font-size: 15px; color: var(--text-main); margin-bottom: 8px;">${startFret}ª</div>`;
    for (let i = 0; i < 6; i++) {
      const p = posicoes[i];
      const sinal = p === -1 ? '<span style="color:#ef4444; font-weight:bold; font-size:13px;">X</span>' : (p === 0 ? '<span style="color:#22c55e; font-weight:bold; font-size:13px;">O</span>' : '<span style="color:var(--text-muted); font-size:11px;">O</span>');
      html += `<div onclick="toggleStatusCorda(${i})" title="Solta (O) / Mutada (X)" style="position: absolute; width: 100%; top: ${positionsY[i]}%; transform: translateY(-50%); display: flex; justify-content: center; align-items: center; padding-right: 4px; cursor: pointer; height: 16px;">${sinal}</div>`;
    }
    html += `</div>`;
    html += `<div style="width: 2px; height: 100%; flex-shrink: 0; background: #b8c6cb; z-index: 30; box-shadow: -1px 0 2px rgba(255, 255, 255, 0.6), 1px 0 2px rgba(0, 0, 0, 0.6);"></div>`;
  }

  // Braço (fretboard)
  html += `<div class="fretboard-realista" style="flex-grow: 1; display: flex; flex-direction: row-reverse; position: relative;">`;
  for (let i = 0; i < 6; i++) {
    html += `<div class="string-realista string-r${6 - i}" style="top: ${positionsY[i]}%;"></div>`;
  }
  for (let i = 0; i < numCasas; i++) {
    html += `<div class="fret-realista" style="flex: 1; position: relative; display: flex; justify-content: center; align-items: center;">`;
    const casaAbs = startFret + i;
    if ([3, 5, 7, 9, 12, 15, 17].includes(casaAbs)) {
      html += `<div class="inlay-realista" style="width: 12px; height: 12px;"></div>`;
    }
    html += `</div>`;
  }

  // Camada de marcadores (visual, sem cliques)
  html += `<div style="position: absolute; inset: 0; z-index: 40; pointer-events: none;">`;
  pestanas.forEach(barre => {
    const xPos = getX(barre.fret);
    const topY = Math.min(positionsY[barre.minStr], positionsY[barre.maxStr]);
    const bottomY = Math.max(positionsY[barre.minStr], positionsY[barre.maxStr]);
    html += `<div class="barre-marker-realista" style="position: absolute; left: calc(${xPos}% - 8px); width: 16px; top: calc(${topY}% - 8px); height: calc(${bottomY - topY}% + 16px);"></div>`;
  });
  for (let i = 0; i < 6; i++) {
    const casa = posicoes[i];
    if (casa <= 0) continue;
    if (pestanas.some(p => p.fret === casa && i >= p.minStr && i <= p.maxStr)) continue;
    const xPos = getX(casa);
    const numDedo = dedos[i] ? dedos[i] : '';
    html += `<div class="finger-marker-realista" style="position: absolute; left: calc(${xPos}% - 10px); top: calc(${positionsY[i]}% - 10px); width: 20px; height: 20px; display: flex; justify-content: center; align-items: center; color: white; font-weight: bold; font-size: 11px;">${numDedo}</div>`;
  }
  html += `</div>`;

  // Camada CLICÁVEL (transparente) por cima do braço
  html += `<div style="position: absolute; inset: 0; z-index: 50;">`;
  for (let idx = 0; idx < numCasas; idx++) {
    const casaAbs = startFret + idx;
    const xPos = getX(casaAbs);
    for (let corda = 0; corda < 6; corda++) {
      html += `<div onclick="marcarCasa(${corda}, ${idx})" style="position: absolute; left: ${xPos - fw / 2}%; width: ${fw}%; top: ${positionsY[corda] - 7.8}%; height: 15.6%; cursor: pointer;"></div>`;
    }
  }
  html += `</div>`;

  html += `</div></div>`; // fecha fretboard + board

  // Numeração das casas
  html += `<div style="display: flex; flex-direction: row-reverse; margin-top: 6px; padding-right: 46px;">`;
  for (let i = 0; i < numCasas; i++) {
    html += `<div style="flex: 1; text-align: center; color: var(--text-muted); font-size: 11px; font-weight: bold;">${startFret + i}ª</div>`;
  }
  html += `</div>`;

  html += `</div>`;
  container.innerHTML = html;
}

function toggleStatusCorda(corda) {
  cordasAcordeAtual[corda] = cordasAcordeAtual[corda] === -1 ? 0 : -1;
  dedosAcordeAtual[corda] = null;
  renderizarBracoInterativo();
}
function marcarCasa(corda, casaIdx) {
  const casaAbs = braco_start_fret + casaIdx;
  if (cordasAcordeAtual[corda] === casaAbs) {
    cordasAcordeAtual[corda] = 0;
    dedosAcordeAtual[corda] = null;
  } else {
    cordasAcordeAtual[corda] = casaAbs;
    let dedo = prompt(
      "Número do dedo para essa posição (1-4). Deixe vazio para nenhum:",
      "",
    );
    if (dedo !== null) {
      dedo = dedo.toString().trim();
      if (dedo === "") dedosAcordeAtual[corda] = null;
      else {
        const n = parseInt(dedo);
        if (!isNaN(n) && n >= 1 && n <= 4) dedosAcordeAtual[corda] = n;
        else dedosAcordeAtual[corda] = null;
      }
    }
  }
  renderizarBracoInterativo();
}

async function salvarAcorde() {
  if (!exigirLogado()) return;
  const nome = document.getElementById("cad-acorde-nome").value.trim();
  if (!nome) return mostrarToast("Dê um nome ao acorde.", "erro");
  if (!supabaseClient) return mostrarToast("Sem conexão.", "erro");

  let payload;
  if (instrumentoCadastro === "teclado") {
    if (tecladoSelecao.size === 0)
      return mostrarToast("Clique nas teclas para montar o acorde.", "erro");
    const teclas = Array.from(tecladoSelecao).sort((a, b) => a - b);
    // Reusa colunas: posicoes = teclas; start_fret = índice da fundamental (-1 se nenhuma)
    payload = {
      nome,
      instrumento: "teclado",
      posicoes: teclas,
      dedos: null,
      start_fret: tecladoRoot === null ? -1 : tecladoRoot,
      num_casas: null,
      ministerio_id: ehAdmin ? null : meuMinisterio?.id
    };
  } else {
    const posicoes = [...cordasAcordeAtual];
    const dedos = [...dedosAcordeAtual];
    while (posicoes.length < 6) posicoes.push(0);
    while (dedos.length < 6) dedos.push(null);
    const startFretToSave = parseInt(document.getElementById("cad-start-fret")?.value || 1);
    const numCasasToSave = parseInt(document.getElementById("cad-num-casas")?.value || 5);
    payload = { 
      nome, 
      instrumento: "violao", 
      posicoes, 
      dedos, 
      start_fret: startFretToSave, 
      num_casas: numCasasToSave,
      ministerio_id: ehAdmin ? null : meuMinisterio?.id
    };
  }

  try {
    mostrarCarregando();
    let error;
    if (idEdicaoAcordeAtual) {
      const res = await supabaseClient.from("dicionario_acordes").update(payload).eq("id", idEdicaoAcordeAtual);
      error = res.error;
    } else {
      const res = await supabaseClient.from("dicionario_acordes").insert([payload]);
      error = res.error;
    }
    esconderCarregando();
    if (error) throw error;
    fecharModal("modal-cadastro-acorde");
    mostrarToast(idEdicaoAcordeAtual ? "Acorde atualizado." : "Acorde salvo.", "sucesso");
    carregarDicionario();
  } catch (err) {
    esconderCarregando();
    const msg = (err && err.message && /instrumento/i.test(err.message))
      ? "Falta a coluna 'instrumento' na tabela. Rode o SQL indicado no Supabase."
      : (err && err.message && /ministerio_id/i.test(err.message))
      ? "Falta a coluna 'ministerio_id' na tabela de acordes. Rode o SQL do Passo 6 no MINISTERIOS.md."
      : "Erro ao salvar o acorde. Tente novamente.";
    mostrarToast(msg, "erro");
  }
}

async function carregarDicionario() {
  if (!supabaseClient) return;
  const copia = !dicionarioGlobal.length && lerCache("acordes");
  if (copia) { dicionarioGlobal = copia; renderizarTabelaDicionario(); }
  const { data, error } = await supabaseClient
    .from("dicionario_acordes")
    .select("*")
    .order("nome");
  if (error) return;
  if (!gravarCache("acordes", data || []) && copia) return; // nada mudou
  dicionarioGlobal = data || [];
  renderizarTabelaDicionario();
}

// Centenas de diagramas: só desenha com a aba aberta; fora dela, anota
// que precisa redesenhar quando a pessoa entrar (ver atualizarTelaAtual).
let dicionarioDesatualizado = true;
const debounceRenderizarDicionario = adiar(() => renderizarTabelaDicionario());

// Os cadastrados pelos ministérios e os da biblioteca do app, sem repetir
// os que a biblioteca também traz com nome em bemol (Bb = A#).
function nomesDosAcordes() {
  const biblioteca = typeof DICIONARIO_BRASIL === "undefined" ? []
    : Object.keys(DICIONARIO_BRASIL).filter((n) => !/(^|\/)[A-G]b/.test(n));
  return [...new Set([...dicionarioGlobal.map((a) => a.nome), ...biblioteca])];
}

let notaDicionario = "C"; // "" = todas

function escolherNotaDicionario(nota) {
  notaDicionario = nota;
  renderizarTabelaDicionario();
}

function renderizarTabelaDicionario() {
  if (ambienteAtual !== "dicionario") { dicionarioDesatualizado = true; return; }
  dicionarioDesatualizado = false;
  const grade = document.getElementById("grade-dicionario");
  const termo = normalizarTexto(document.getElementById("dic-busca").value);
  const todos = nomesDosAcordes();

  // A busca olha todas as notas; sem busca, uma nota por vez.
  const nota = termo ? "" : notaDicionario;
  document.getElementById("dic-notas").innerHTML = ["", ...NOTAS].map((n) =>
    `<button aria-pressed="${n === nota}" onclick="escolherNotaDicionario('${n}')">${n || "Todas"}</button>`).join("");

  const nomes = todos.filter((nome) =>
    (!nota || notaFundamental(nome) === nota) && (!termo || normalizarTexto(nome).includes(termo)));
  document.getElementById("dicionario-count").textContent = String(nomes.length);

  if (nomes.length === 0) {
    grade.innerHTML = `<div class="vazio"><p>Nenhum acorde encontrado.</p><small>Use “Novo acorde” para cadastrar o formato que falta.</small></div>`;
    return;
  }
  // Dentro de cada nota: primeiro os simples, por último os com baixo trocado.
  const peso = (n) => (n.includes("/") ? 100 : 0) + n.length;
  grade.innerHTML = NOTAS.map((n) => {
    const grupo = nomes.filter((nome) => notaFundamental(nome) === n)
      .sort((a, b) => peso(a) - peso(b) || ordemPtBr.compare(a, b));
    if (!grupo.length) return "";
    return `<section class="grupo-nota">
      <h2 class="grupo-titulo"><strong>${n}</strong> ${NOMES_NOTAS[n]} <span>${grupo.length}</span></h2>
      <div class="grade-acordes">${grupo.map((nome) =>
        fichaAcordeHtml(nome, "button", `data-nome="${escaparHtml(nome)}" onclick="abrirModalVisualizarAgrupado(this.dataset.nome)"`)).join("")}</div>
    </section>`;
  }).join("");
}


function abrirModalVisualizarAgrupado(nome) {
  // Pelo nome padrão: o modal de Asus4 também mostra o que foi cadastrado como A4.
  const chave = chaveDoAcorde(nome);
  const variacoesSupabase = dicionarioGlobal.filter((a) => chaveDoAcorde(a.nome) === chave);

  // Formatos da biblioteca embutida - somados aos do Supabase,
  // sem duplicar um formato de violão que já exista igualzinho no banco.
  const jaExistentes = new Set(
    variacoesSupabase.filter((a) => a.instrumento !== "teclado").map(chaveDaForma)
  );
  const variacoesLocais = formasLocaisViolao(nome)
    .filter((f) => !jaExistentes.has(chaveDaForma(f)))
    .map((f) => ({ ...f, instrumento: "violao", _local: true }));

  // Só o instrumento escolhido; se não houver nenhum formato dele, mostra o que existe.
  const todas = [...variacoesSupabase, ...variacoesLocais];
  const ehDoInstrumento = (v) => (v.instrumento === "teclado") === (instrumentoAtual === "teclado");
  const teoria = instrumentoAtual === "teclado" && obterNotasAcordeTeclado(nome)?.exata
    ? `<div class="formato">${gerarHtmlTeclado(nome, { whiteWidth: 20 })}<p>Teclado, formato do sistema</p></div>` : "";
  const doInstrumento = todas.filter(ehDoInstrumento);
  const variacoes = doInstrumento.length || teoria ? doInstrumento : todas;
  if (variacoes.length === 0 && !teoria) {
    return;
  }
  const tituloEl = document.getElementById("visu-acorde-titulo");
  const containerEl = document.getElementById("visu-acorde-conteudo");
  if (!tituloEl || !containerEl) return;
  tituloEl.textContent = nome;
  // Violão primeiro, depois teclado
  const ordenadas = variacoes.slice().sort((a, b) => {
    const ia = a.instrumento === "teclado" ? 1 : 0;
    const ib = b.instrumento === "teclado" ? 1 : 0;
    return ia - ib;
  });
  const cartoes = ordenadas.map((v, index) => {
    const ehTeclado = v.instrumento === "teclado";
    let diagramaHtml;
    if (ehTeclado && typeof gerarHtmlTecladoDeTeclas === "function") {
      const root = (v.start_fret === null || v.start_fret === undefined || v.start_fret < 0)
        ? null : Number(v.start_fret);
      diagramaHtml = gerarHtmlTecladoDeTeclas(nome, (v.posicoes || []).map(Number), root, { whiteWidth: 20 });
    } else {
      diagramaHtml = gerarHtmlAcordeRealista(
        nome,
        { posicoes: v.posicoes, dedos: v.dedos, start_fret: v.start_fret, num_casas: v.num_casas },
        { width: 280, height: 160, numCasas: v.num_casas || 5 },
      );
    }
    const origem = v._local ? "Violão, formato do sistema" : ehTeclado ? "Teclado" : "Violão";
    const podeEditarExcluir = !v._local && (ehAdmin || (ehMinisterio && v.ministerio_id === meuMinisterio?.id));
    const actionHtml = podeEditarExcluir 
      ? `<div class="acoes"><button class="btn" onclick="abrirEdicaoAcorde(${v.id})">Editar</button><button class="btn btn-perigo" onclick="excluirAcordeUnico(${v.id}, '${nome}')">Excluir</button></div>`
      : "";
    return `<div class="formato">${diagramaHtml}<p>${origem}</p>${actionHtml}</div>`;
  });
  containerEl.innerHTML = teoria + cartoes.join("");
  document.getElementById("modal-visualizar-acorde").style.display =
    "flex";
}

async function excluirAcordeUnico(id, nome) {
  if (!exigirLogado()) return;
  const acorde = dicionarioGlobal.find((a) => a.id === id);
  if (!acorde) return;
  if (!ehAdmin && acorde.ministerio_id !== meuMinisterio?.id) {
    return mostrarToast("Você só pode excluir os acordes cadastrados pelo seu ministério.", "erro");
  }
  if (!confirm("Deseja excluir este formato específico?")) return;
  if (!supabaseClient) return;
  mostrarCarregando();
  const { error } = await supabaseClient.from("dicionario_acordes").delete().eq("id", id);
  esconderCarregando();
  if (error) { mostrarToast("Erro ao excluir.", "erro"); return; }
  mostrarToast("Formato excluído.", "sucesso");
  await carregarDicionario();
  const variacoesRestantes = dicionarioGlobal.filter(
    (a) => a.nome === nome,
  );
  if (variacoesRestantes.length > 0) {
    abrirModalVisualizarAgrupado(nome);
  } else {
    fecharModal("modal-visualizar-acorde");
  }
}


const chaveDaForma = (f) => JSON.stringify((f.posicoes || []).map(Number));

// Formatos de violão cadastrados pelos ministérios, achados pelo nome padrão
// (a cifra diz Bb9 e o cadastro diz A#9; a cifra diz A4 e o cadastro, Asus4).
function formasCadastradasViolao(nome) {
  const chave = chaveDoAcorde(nome);
  return (dicionarioGlobal || [])
    .filter((a) => a.instrumento !== "teclado" && chaveDoAcorde(a.nome) === chave)
    .map((a) => ({ posicoes: a.posicoes, dedos: a.dedos, start_fret: a.start_fret, num_casas: a.num_casas }));
}

// Formatos da biblioteca do app; com baixo invertido (D/F#), também os montados
// a partir do acorde sem o baixo, cadastrado ou da biblioteca.
function formasLocaisViolao(nome) {
  const proprias = formasDaBiblioteca(nome);
  const partes = partesDoAcorde(nome);
  if (!partes || !partes.baixo) return proprias;
  const semBaixo = nome.slice(0, nome.lastIndexOf("/"));
  const base = [...formasCadastradasViolao(semBaixo), ...formasDaBiblioteca(semBaixo)];
  return [...proprias, ...formasComBaixo(base, partes.baixo, partes.raiz)];
}

// Todas as variações de violão de um acorde: as cadastradas primeiro, sem repetir.
function obterTodasPosicoesAcorde(nomeAcorde) {
  const vistas = new Set();
  return [...formasCadastradasViolao(nomeAcorde), ...formasLocaisViolao(nomeAcorde)].filter((f) => {
    const chave = chaveDaForma(f);
    if (vistas.has(chave)) return false;
    vistas.add(chave);
    return true;
  });
}

// Mantida para a tela do Dicionário não quebrar
function obterPosicoesAcorde(nomeAcorde) {
  const variacoes = obterTodasPosicoesAcorde(nomeAcorde);
  return variacoes.length > 0 ? variacoes[0] : { posicoes: null, dedos: null };
}

function gerarHtmlAcordeRealista(nomeAcorde, data, opts) {
  let posicoes = [],
    dedos = null;
  if (Array.isArray(data)) posicoes = data;
  else if (data && data.posicoes) {
    posicoes = data.posicoes;
    dedos = data.dedos || null;
  }
  const showFret = localStorage.getItem("gerecifras_show_fret_numbers") !== "0";
  const globalStartFret = parseInt(localStorage.getItem("gerecifras_start_fret") || "1");
  const showFinger = localStorage.getItem("gerecifras_show_finger_numbers") === "1";
  let computedNumCasas = data && data.num_casas ? parseInt(data.num_casas) : (opts && opts.numCasas) || 5;
  let computedStartFret = globalStartFret;

  if (data && data.start_fret) {
    computedStartFret = parseInt(data.start_fret);
  } else if (posicoes && posicoes.length === 6) {
    let maxFret = Math.max(...posicoes);
    let hasOpen = posicoes.includes(0);

    if (maxFret > computedNumCasas) {
      if (hasOpen) {
        computedNumCasas = maxFret;
      } else {
        let minFretObj = posicoes.filter(p => p > 0);
        let minFret = minFretObj.length > 0 ? Math.min(...minFretObj) : 1;
        if (isFinite(minFret) && minFret > 1) {
          computedStartFret = minFret;
        }
        if (maxFret - computedStartFret + 1 > computedNumCasas) {
          computedNumCasas = maxFret - computedStartFret + 1;
        }
      }
    }
  }

  const startFret = computedStartFret;
  const numCasas = computedNumCasas;
  const width = (opts && opts.width) || 300;

  const positionsY = [12, 27.6, 43.2, 58.8, 74.4, 90];
  const stringNames = ['E', 'A', 'D', 'G', 'B', 'e'];

  let pestanas = [];
  if (dedos) {
    let pestanaMap = {};
    for (let i = 0; i < 6; i++) {
      let casa = posicoes[i];
      let dedo = dedos[i];
      if (casa > 0 && dedo) {
        let key = casa + "_" + dedo;
        if (!pestanaMap[key]) pestanaMap[key] = { fret: casa, minStr: i, maxStr: i };
        else {
          pestanaMap[key].minStr = Math.min(pestanaMap[key].minStr, i);
          pestanaMap[key].maxStr = Math.max(pestanaMap[key].maxStr, i);
        }
      }
    }
    pestanas = Object.values(pestanaMap).filter(p => p.maxStr > p.minStr);
  }

  const getFretXPosition = (fretNumber) => {
    const fretWidthPercentage = 100 / numCasas;
    const positionFromStart = (fretNumber - startFret) * fretWidthPercentage + (fretWidthPercentage / 2);
    return 100 - positionFromStart;
  };

  let html = `<div style="width: ${width}px; font-family: sans-serif; margin: 0 auto;">`;
  html += `<div style="text-align: center; font-weight: bold; font-size: 18px; margin-bottom: 12px; color: var(--text-main);">${nomeAcorde}</div>`;

  html += `<div style="position: relative; display: flex; flex-direction: row-reverse; height: 130px; border-radius: 8px; box-shadow: 0 10px 20px rgba(0,0,0,0.15);">`;

  if (startFret === 1) {
    // Cabeçote / Indicadores
    html += `<div style="width: 36px; height: 100%; flex-shrink: 0; border-top: 3px solid #1a0f0a; border-bottom: 3px solid #1a0f0a; border-right: 3px solid #1a0f0a; border-radius: 0 8px 8px 0; background: linear-gradient(to left, #2a1610, #4a2a18); position: relative; overflow: hidden; z-index: 10;">`;
    for (let i = 0; i < 6; i++) {
      let p = posicoes[i];
      let sinal = p === -1 ? '<span style="color:#ef4444; font-weight:bold; font-size:12px;">X</span>' : (p === 0 ? '<span style="color:#22c55e; font-weight:bold; font-size:12px;">O</span>' : '');
      html += `<div style="position: absolute; width: 100%; top: ${positionsY[i]}%; transform: translateY(-50%); display: flex; flex-direction: row-reverse; justify-content: space-between; padding: 0 4px; box-sizing: border-box; align-items: center;">
          <span style="color: rgba(255,255,255,0.3); font-size: 9px; font-family: monospace;">${stringNames[i]}</span>
          ${sinal}
      </div>`;
    }
    html += `</div>`;

    // Pestana (Nut)
    html += `<div style="width: 6px; height: 100%; flex-shrink: 0; background: linear-gradient(to left, #f0e6d2, #d1c5b0); border-left: 1px solid #8a7c66; box-shadow: -2px 0 4px rgba(0,0,0,0.4); z-index: 30;"></div>`;
  } else {
    // Indicador de Casa Inicial
    html += `<div style="width: 36px; height: 100%; flex-shrink: 0; position: relative; display: flex; flex-direction: column; justify-content: center; align-items: center; z-index: 10;">`;
    html += `<div style="font-weight: bold; font-size: 16px; color: var(--text-main); margin-bottom: 8px;">${startFret}ª</div>`;
    for (let i = 0; i < 6; i++) {
      let p = posicoes[i];
      if (p === -1 || p === 0) {
        let sinal = p === -1 ? '<span style="color:#ef4444; font-weight:bold; font-size:12px;">X</span>' : '<span style="color:#22c55e; font-weight:bold; font-size:12px;">O</span>';
        html += `<div style="position: absolute; width: 100%; top: ${positionsY[i]}%; transform: translateY(-50%); display: flex; justify-content: center; align-items: center; padding-right: 4px;">
            ${sinal}
        </div>`;
      }
    }
    html += `</div>`;

    // Traste normal em vez de Nut
    html += `<div style="width: 2px; height: 100%; flex-shrink: 0; background: #b8c6cb; z-index: 30; box-shadow: -1px 0 2px rgba(255, 255, 255, 0.6), 1px 0 2px rgba(0, 0, 0, 0.6);"></div>`;
  }

  // Braço (Fretboard)
  html += `<div class="fretboard-realista" style="flex-grow: 1; display: flex; flex-direction: row-reverse; position: relative;">`;

  for (let i = 0; i < 6; i++) {
    html += `<div class="string-realista string-r${6 - i}" style="top: ${positionsY[i]}%;"></div>`;
  }

  for (let i = 0; i < numCasas; i++) {
    html += `<div class="fret-realista" style="flex: 1; position: relative; display: flex; justify-content: center; align-items: center;">`;
    let casaAbsoluta = startFret + i;
    if ([3, 5, 7, 9, 12, 15, 17].includes(casaAbsoluta)) {
      html += `<div class="inlay-realista" style="width: 12px; height: 12px;"></div>`;
    }
    html += `</div>`;
  }

  html += `<div style="position: absolute; inset: 0; z-index: 40; pointer-events: none;">`;

  // Pestanas do Acorde (Barres)
  pestanas.forEach(barre => {
    let xPos = getFretXPosition(barre.fret);
    let startY = positionsY[barre.minStr];
    let endY = positionsY[barre.maxStr];
    let topY = Math.min(startY, endY);
    let bottomY = Math.max(startY, endY);
    html += `<div class="barre-marker-realista" style="position: absolute; left: calc(${xPos}% - 8px); width: 16px; top: calc(${topY}% - 8px); height: calc(${bottomY - topY}% + 16px); display: flex; justify-content: center; align-items: center; color: white; font-weight: bold; font-size: 10px;"></div>`;
  });

  // Dedos
  for (let i = 0; i < 6; i++) {
    let casa = posicoes[i];
    if (casa <= 0) continue;

    let coberto = pestanas.some(p => p.fret === casa && i >= p.minStr && i <= p.maxStr);
    if (coberto) continue;

    let xPos = getFretXPosition(casa);
    let yPos = positionsY[i];
    let numDedo = showFinger && dedos && dedos[i] ? dedos[i] : '';

    html += `<div class="finger-marker-realista" style="position: absolute; left: calc(${xPos}% - 9px); top: calc(${yPos}% - 9px); width: 18px; height: 18px; display: flex; justify-content: center; align-items: center; color: white; font-weight: bold; font-size: 10px;">${numDedo}</div>`;
  }

  html += `</div></div></div>`;

  // Numeração das casas abaixo do braço
  if (showFret) {
    html += `<div style="display: flex; flex-direction: row-reverse; margin-top: 6px; padding-right: 42px;">`;
    for (let i = 0; i < numCasas; i++) {
      let num = startFret + i;
      html += `<div style="flex: 1; text-align: center; color: var(--text-muted); font-size: 11px; font-weight: bold;">${num}ª</div>`;
    }
    html += `</div>`;
  }

  html += `</div>`;
  return html;
}

// Variáveis Globais do Carrossel
let tooltipVariacoesAtuais = [];
let tooltipNomeAcordeAtual = "";

function renderTooltipIndex(index) {
  const tooltip = document.getElementById("tooltip-acorde");
  const total = tooltipVariacoesAtuais.length;
  if (!total) return;
  index = (index + total) % total; // dá a volta nas pontas
  let html = gerarHtmlAcordeRealista(escaparHtml(tooltipNomeAcordeAtual), tooltipVariacoesAtuais[index]);
  if (total > 1) {
    html += `<div class="formatos-nav">
      <button class="btn-icone" aria-label="Formato anterior" onclick="mudarVariacaoAcorde(event, ${index - 1})"><i class="fa-solid fa-chevron-left"></i></button>
      <span>Formato ${index + 1} de ${total}</span>
      <button class="btn-icone" aria-label="Próximo formato" onclick="mudarVariacaoAcorde(event, ${index + 1})"><i class="fa-solid fa-chevron-right"></i></button>
    </div>`;
  }
  tooltip.innerHTML = html;
}

// Função chamada pelos botões < e >
window.mudarVariacaoAcorde = function (event, newIndex) {
  event.stopPropagation(); // Evita que o clique feche a janelinha
  renderTooltipIndex(newIndex);
};


function mostrarAcorde(event, acorde) {
  event.stopPropagation();
  const tooltip = document.getElementById("tooltip-acorde");

  if (instrumentoAtual === "teclado" && typeof gerarHtmlTeclado === "function") {
    // Teclado: o diagrama é gerado pela teoria musical
    tooltip.innerHTML = gerarHtmlTeclado(acorde);
  } else {
    // Violão: guarda todas as formas e mostra a primeira
    tooltipVariacoesAtuais = obterTodasPosicoesAcorde(acorde);
    tooltipNomeAcordeAtual = acorde;
    if (tooltipVariacoesAtuais.length > 0) renderTooltipIndex(0);
    else tooltip.innerHTML = `<p class="sem-diagrama"><strong>${escaparHtml(acorde)}</strong>Este acorde ainda não tem diagrama.</p>`;
  }
  tooltip.style.display = "block";

  // Logo abaixo do acorde tocado; acima dele quando não cabe embaixo.
  const alvo = event.target.getBoundingClientRect();
  const { width, height } = tooltip.getBoundingClientRect();
  const left = Math.max(8, Math.min(alvo.left + alvo.width / 2 - width / 2, window.innerWidth - width - 8));
  const cabeEmbaixo = alvo.bottom + 10 + height < window.innerHeight - 80;
  tooltip.style.left = left + "px";
  tooltip.style.top = (cabeEmbaixo ? alvo.bottom + 10 : Math.max(8, alvo.top - height - 10)) + "px";

  setTimeout(() => document.addEventListener("click", fecharTooltip), 10);
}

function fecharTooltip() {
  document.getElementById("tooltip-acorde").style.display = "none";
  document.removeEventListener("click", fecharTooltip);
}
