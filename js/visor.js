function tocarMusicaAvulsa(id) {
  playlistAtual = [acervoGlobal.find((m) => String(m.id) === String(id))];
  nomeRepertorioTocando = corRepertorioTocando = "";
  indexPlaylist = 0;
  iniciarVisor();
}
function tocarRepertorio(id, inicio = 0) {
  const rep = acharRepertorio(id);
  playlistAtual = montarPlaylistRepertorio(rep);
  if (playlistAtual.length === 0) return mostrarToast("Este repertório não tem músicas cadastradas.", "info");
  nomeRepertorioTocando = rep.nome;
  corRepertorioTocando = diaLiturgico(dataIso(rep))?.cor || "";
  indexPlaylist = inicio;
  iniciarVisor();
}
function navegarRepertorio(direcao) {
  irParaMusica(indexPlaylist + direcao);
}
function iniciarVisor() {
  pararAutoScroll();
  fecharCamadaDoVisor();
  // O botão "voltar" do navegador / gesto de voltar do celular fecha o
  // visor em vez de sair do app. Empilha um estado só na primeira abertura.
  if (!_visorHistoryPushed) {
    _rolagemAntesDoVisor = window.scrollY;
    try { history.pushState({ visorAberto: true }, ""); } catch (e) { }
    _visorHistoryPushed = true;
  }
  document.body.classList.add("tocando");
  document.body.classList.toggle("tocando-repertorio", playlistAtual.length > 1);
  const tela = document.getElementById("tela-visor");
  tela.style.display = "block";
  tela.dataset.cor = corRepertorioTocando || document.body.dataset.cor;
  window.scrollTo({ top: 0, behavior: "auto" });
  manterTelaAcesa();

  musicaSelecionada = playlistAtual[indexPlaylist];
  semitonsAcumulados = tonsPersonalizados[musicaSelecionada.id] || 0;
  atualizarCabecalhoVisor();
  atualizarBaseVisor();
  renderizarTextoTransposto();
}
function fecharVisor() {
  // Se abrimos empilhando um estado no histórico, voltar por ele mantém o
  // botão físico "voltar" do aparelho em sincronia (o popstate fecha).
  if (_visorHistoryPushed) {
    history.back();
    return;
  }
  _fecharVisorAgora();
}
function _fecharVisorAgora() {
  pararAutoScroll();
  fecharCamadaDoVisor();
  soltarTelaAcesa();
  _visorHistoryPushed = false;
  document.getElementById("tela-visor").style.display = "none";
  document.body.classList.remove("tocando", "tocando-repertorio");
  atualizarTelaAtual();
  window.scrollTo({ top: _rolagemAntesDoVisor, behavior: "auto" });
}
function mudarVersaoVisor() {
  const id = document.getElementById("seletor-versao-visor").value;
  const novaM = acervoGlobal.find((m) => String(m.id) === id);
  if (!novaM) return;
  playlistAtual[indexPlaylist] = novaM;
  iniciarVisor();
}
function alterarTom(modificador) {
  semitonsAcumulados = (semitonsAcumulados + modificador) % 12;
  guardarTom();
}
function mudarTamanhoFonte(delta) {
  // Parte do tamanho que está na tela, mesmo que tenha vindo do ajuste automático.
  tamanhoFonteAtual = Math.max(10, Math.min(40, Math.round(tamanhoNaTela) + delta));
  ajusteAutomatico = false;
  localStorage.setItem("gerecifras_fonte_tamanho", String(tamanhoFonteAtual));
  aplicarTamanhoFonte();
}

// ✨ Remove fonte/tamanho/espaçamento embutidos no editor p/ padronizar todas as músicas
function limparEstiloFonte(raiz) {
  if (!raiz) return;
  raiz.querySelectorAll("*").forEach((el) => {
    if (el.style) {
      el.style.removeProperty("font-family");
      el.style.removeProperty("font-size");
      el.style.removeProperty("line-height");
    }
    el.removeAttribute("face");
    el.removeAttribute("size");
  });
}


function balancearColunas() {
  const rc = document.getElementById("render-cifra");
  const numColunas = colunasEfetivas();
  if (numColunas === 1) return;

  const estrofes = Array.from(rc.querySelectorAll(".estrofe-bloco"));
  if (estrofes.length === 0) return;

  const unidades = [];
  let estIdx = 0;
  while (estIdx < estrofes.length) {
    const est = estrofes[estIdx];
    const isColar = est.classList.contains("colar-proxima");
    const forcarQuebra = est.classList.contains("quebra-forcada");
    const grupos = Array.from(est.querySelectorAll(".linha-grupo"));

    if (isColar && estIdx + 1 < estrofes.length) {
      const proxEst = estrofes[estIdx + 1];
      const proxGrupos = Array.from(proxEst.querySelectorAll(".linha-grupo"));
      const todos = grupos.concat(proxGrupos);
      todos.forEach((g, idx) => unidades.push({ el: g, estId: estIdx, colar: true, forcar: idx === 0 && forcarQuebra }));
      estIdx += 2;
    } else {
      grupos.forEach((g, idx) => unidades.push({ el: g, estId: estIdx, colar: false, forcar: idx === 0 && forcarQuebra }));
      estIdx++;
    }

    unidades.push({ type: "break", estId: estIdx - 1 });
  }
  if (unidades.length > 0 && unidades[unidades.length - 1].type === "break") {
    unidades.pop();
  }

  // ✨ Peso de cada unidade = nº de linhas reais que ela ocupa (1 para
  // linha solta, 2 para par acorde+letra) — balancear por CONTAGEM DE
  // GRUPOS deixava colunas com números de linha bem diferentes sempre
  // que uma tinha mais pares acorde+letra que outra. Balancear por
  // linhas faz as colunas terminarem com alturas parecidas de verdade.
  unidades.forEach(u => {
    if (u.type !== "break") u.peso = u.el.children.length || 1;
  });

  const totalLinhas = unidades
    .filter(u => u.type !== "break")
    .reduce((soma, u) => soma + u.peso, 0);
  const base = Math.floor(totalLinhas / numColunas);
  const resto = totalLinhas % numColunas;

  const limites = [];
  for (let c = 0; c < numColunas; c++) {
    limites.push(base + (c < resto ? 1 : 0));
  }

  const colunasItens = Array.from({ length: numColunas }, () => []);
  let colAtual = 0;
  let linhasNaCol = 0;

  for (let i = 0; i < unidades.length; i++) {
    const u = unidades[i];

    if (u.type === "break") {
      colunasItens[colAtual].push(u);
      continue;
    }

    // Quebra forçada (linha só com ---): pula p/ próxima
    // coluna já, sem esperar o balanceamento automático por peso.
    if (u.forcar && colAtual < numColunas - 1 && linhasNaCol > 0) {
      colAtual++;
      linhasNaCol = 0;
    }

    if (colAtual < numColunas - 1 && linhasNaCol >= limites[colAtual]) {
      const ultimoNaCol = colunasItens[colAtual][colunasItens[colAtual].length - 1];
      if (ultimoNaCol && ultimoNaCol.type === "break") {
        colAtual++;
        linhasNaCol = 0;
      } else {
        let temBreakAFrente = false;
        for (let k = i; k < unidades.length; k++) {
          if (unidades[k].type === "break") { temBreakAFrente = true; break; }
          if (k > i + 2) break;
        }
        if (!temBreakAFrente) {
          colAtual++;
          linhasNaCol = 0;
        }
      }
    }

    colunasItens[colAtual].push(u);
    linhasNaCol += u.peso;
  }

  estrofes.forEach(e => e.remove());
  rc.querySelectorAll(".coluna-cifra").forEach(c => c.remove());

  colunasItens.forEach(colItens => {
    const colDiv = document.createElement("div");
    colDiv.className = "coluna-cifra";

    let estAtual = null;
    let ultimoEstId = null;

    colItens.forEach(item => {
      if (item.type === "break") {
        if (estAtual) { colDiv.appendChild(estAtual); estAtual = null; }
        ultimoEstId = null;
        return;
      }

      if (!estAtual || item.estId !== ultimoEstId) {
        if (estAtual) colDiv.appendChild(estAtual);
        estAtual = document.createElement("div");
        estAtual.className = "estrofe-bloco";
      }
      estAtual.appendChild(item.el);
      ultimoEstId = item.estId;
    });

    if (estAtual) colDiv.appendChild(estAtual);
    if (colDiv.children.length > 0) rc.appendChild(colDiv);
  });
}


/* =========================================================
   ✨ ROLAGEM AUTOMÁTICA DO VISOR (para tocar ao vivo)
   ========================================================= */
let autoScrollAtivo = false;
let autoScrollRAF = null;
let autoScrollVel = parseFloat(localStorage.getItem("gerecifras_scroll_vel")) || 1;
let _autoScrollUltimo = 0;
let _autoScrollResto = 0;

function _autoScrollPasso(ts) {
  if (!autoScrollAtivo) return;
  if (!_autoScrollUltimo) _autoScrollUltimo = ts;
  const dt = ts - _autoScrollUltimo;
  _autoScrollUltimo = ts;
  // Velocidade base ~24px/s por "1x"; acumula frações para rolagens lentas.
  const px = 24 * autoScrollVel * (dt / 1000) + _autoScrollResto;
  const passo = Math.floor(px);
  _autoScrollResto = px - passo;
  const el = document.scrollingElement || document.documentElement;
  const antes = el.scrollTop;
  if (passo > 0) window.scrollBy(0, passo);
  const noFim = (window.innerHeight + el.scrollTop) >= (el.scrollHeight - 2);
  if (noFim && el.scrollTop === antes && passo > 0) {
    pararAutoScroll();
    return;
  }
  autoScrollRAF = requestAnimationFrame(_autoScrollPasso);
}

function iniciarAutoScroll() {
  if (autoScrollAtivo) return;
  if (!document.body.classList.contains("tocando")) return;
  autoScrollAtivo = true;
  _autoScrollUltimo = 0;
  _autoScrollResto = 0;
  atualizarBotaoAutoScroll();
  autoScrollRAF = requestAnimationFrame(_autoScrollPasso);
}

function pararAutoScroll() {
  autoScrollAtivo = false;
  if (autoScrollRAF) cancelAnimationFrame(autoScrollRAF);
  autoScrollRAF = null;
  atualizarBotaoAutoScroll();
}

function toggleAutoScroll() {
  autoScrollAtivo ? pararAutoScroll() : iniciarAutoScroll();
}

function mudarVelocidadeScroll(delta) {
  autoScrollVel = Math.max(0.5, Math.min(6, Math.round((autoScrollVel + delta * 0.5) * 2) / 2));
  localStorage.setItem("gerecifras_scroll_vel", String(autoScrollVel));
  atualizarBotaoAutoScroll();
}

function atualizarBotaoAutoScroll() {
  const btn = document.getElementById("btn-autoscroll");
  document.getElementById("velocidade-scroll-label").textContent = String(autoScrollVel).replace(".", ",") + "x";
  document.getElementById("grupo-velocidade-scroll").style.display = autoScrollAtivo ? "" : "none";
  btn.setAttribute("aria-pressed", String(autoScrollAtivo));
  btn.setAttribute("aria-label", autoScrollAtivo ? "Parar rolagem" : "Rolar a cifra sozinha");
  btn.innerHTML = autoScrollAtivo
    ? '<i class="fa-solid fa-pause"></i><span>Parar</span>'
    : '<i class="fa-solid fa-angles-down"></i><span>Rolar</span>';
}


/* ✨ Gesto de deslizar (mobile) para trocar de música no repertório */
(function () {
  const rc = document.getElementById("render-cifra");
  if (!rc) return;
  let x0 = 0, y0 = 0, t0 = 0;
  rc.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1) return;
    x0 = e.touches[0].clientX;
    y0 = e.touches[0].clientY;
    t0 = Date.now();
  }, { passive: true });
  rc.addEventListener("touchend", function (e) {
    if (playlistAtual.length <= 1) return;
    // Não conflitar com rolagem horizontal do próprio conteúdo (2/3 colunas).
    if (rc.scrollWidth > rc.clientWidth + 4) return;
    const dx = e.changedTouches[0].clientX - x0;
    const dy = e.changedTouches[0].clientY - y0;
    const dt = Date.now() - t0;
    if (dt < 600 && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) {
      navegarRepertorio(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
})();

/* ✨ Botão "voltar" do navegador / gesto de voltar fecha o visor */
window.addEventListener("popstate", function () {
  if (document.body.classList.contains("tocando")) {
    _visorHistoryPushed = false;
    _fecharVisorAgora();
  } else {
    document.getElementById("tela-repertorios").classList.remove("detalhe-aberto");
  }
});


function transporNota(notaCompleta, semitons) {
  return notaCompleta.replace(/([A-G][#b]?)/g, (match) => {
    if (semitons === 0) return match;
    let nota = match;
    if (nota === "Db") nota = "C#";
    if (nota === "Eb") nota = "D#";
    if (nota === "Gb") nota = "F#";
    if (nota === "Ab") nota = "G#";
    if (nota === "Bb") nota = "A#";
    let idx = NOTAS.indexOf(nota);
    if (idx === -1) return match;
    let novoIdx = (idx + semitons) % 12;
    if (novoIdx < 0) novoIdx += 12;
    return NOTAS[novoIdx];
  });
}

function renderizarTextoTransposto() {
  if (!musicaSelecionada) return;
  const visor = document.getElementById("render-cifra");
  visor.innerHTML = "";
  const tom = transporNota(musicaSelecionada.tom_original || "", semitonsAcumulados);
  document.querySelectorAll("[data-tom]").forEach((el) => { el.textContent = tom || "–"; });
  const btnOriginal = document.getElementById("btn-tom-original");
  btnOriginal.style.display = semitonsAcumulados ? "" : "none";
  btnOriginal.textContent = `Voltar ao tom original (${musicaSelecionada.tom_original})`;
  visor.className = "";

  let htmlContent = musicaSelecionada.conteudo || "";
  if (!conteudoJaEhHtml(htmlContent)) {
    htmlContent = htmlContent.replace(/\n/g, "<br>");
  }
  htmlContent = sanitizarCifra(htmlContent);

  let temp = htmlContent
    // Remove quebras de linha "de formatação" que o TinyMCE insere entre
    // tags de bloco (ex.: "<p>G</p>\n<p>letra</p>"). Sem isso cada uma virava
    // uma linha em branco extra, quebrando o pareamento acorde+letra.
    .replace(/>\s*\n+\s*</g, "><")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li)>/gi, "\n")
    .replace(/<(p|div|h[1-6]|li)[^>]*>/gi, "");

  const linhasRaw = temp.split("\n");
  const childrenProcessados = [];

  for (let i = 0; i < linhasRaw.length; i++) {
    let lineHtml = linhasRaw[i];
    if (lineHtml.trim() === "" && lineHtml.indexOf("&nbsp;") === -1) {
      const p = document.createElement("p");
      p.innerHTML = "&nbsp;";
      p.className = "linha-letra";
      childrenProcessados.push(p);
      continue;
    }

    const block = document.createElement("p");
    block.innerHTML = lineHtml;
    block.style.margin = "0";
    limparEstiloFonte(block);
    const textContent = block.textContent || "";
    const textoSemEspaco = textContent.replace(/\s/g, "");

    let matchArray = [];
    let m;
    regexAcorde.lastIndex = 0;
    while ((m = regexAcorde.exec(textContent)) !== null) {
      matchArray.push(m[2]);
    }
    const tamanhoAcordes = matchArray.join("").length;

    const isAcorde =
      textoSemEspaco.length > 0 &&
      tamanhoAcordes / textoSemEspaco.length > 0.4;

    if (isAcorde) {
      block.classList.add("linha-acorde");
      const textWalker = document.createTreeWalker(
        block,
        NodeFilter.SHOW_TEXT,
        null,
        false,
      );
      const textNodes = [];
      let tn;
      while ((tn = textWalker.nextNode())) textNodes.push(tn);
      for (let tNode of textNodes) {
        const originalText = tNode.nodeValue;
        regexAcorde.lastIndex = 0;
        const newHtml = originalText.replace(regexAcorde, (match, prefix, chord) => {
          let transposto = transporNota(chord, semitonsAcumulados);
          return `${prefix}<span class="acorde-clicavel" onclick="mostrarAcorde(event, '${transposto}')">${transposto}</span>`;
        });
        if (newHtml !== originalText) {
          const span = document.createElement("span");
          span.innerHTML = newHtml;
          tNode.parentNode.replaceChild(span, tNode);
        }
      }
    } else {
      block.classList.add("linha-letra");
      // Marcadores de seção ([Intro], [Refrão]...) viram etiquetas.
      const secao = textContent.trim().match(/^\[([^\]]+)\]$|^(refr[ãa]o):?$/i);
      if (secao) {
        block.classList.add("linha-secao");
        block.innerHTML = `<span>${escaparHtml((secao[1] || secao[2]).trim())}</span>`;
      }
    }
    childrenProcessados.push(block);
  }

  let estrofe = null;
  let noRefrao = false; // o refrão ganha uma barra lateral, para achar de relance
  let quebraProxima = false;
  let ultimoEstrofeFechado = null;
  const fecharEstrofe = () => {
    if (estrofe && estrofe.children.length > 0) {
      // Cabeçalho de seção sozinho ([Refrão], [Intro]...) gruda no verso seguinte
      if (estrofe.children.length === 1 && estrofe.querySelector(".linha-secao")) {
        estrofe.classList.add("colar-proxima");
      } else {
        noRefrao = false;
      }
      visor.appendChild(estrofe);
      ultimoEstrofeFechado = estrofe;
    }
    estrofe = null;
  };

  let brancosSeguidos = 0;
  for (let i = 0; i < childrenProcessados.length; i++) {
    const block = childrenProcessados[i];
    const txt = (block.textContent || "").trim();

    // Quebra de coluna manual: linha só com --- ou ===
    if (/^[-=]{3,}$/.test(txt)) {
      fecharEstrofe();
      quebraProxima = true;
      brancosSeguidos = 0;
      continue;
    }

    // Linha em branco: encerra a estrofe (fronteira segura p/ trocar de coluna).
    // Linhas em branco a mais só aumentam o respiro: quem força uma nova
    // coluna é o "---". Cifras coladas de sites trazem linhas sobrando, e
    // tratá-las como quebra deixava uma coluna quase vazia.
    if (txt === "") {
      fecharEstrofe();
      brancosSeguidos++;
      continue;
    }

    // Preserva o respiro extra que o usuário deu de propósito: cada linha em
    // branco além da 1ª soma espaço ao gap padrão da estrofe anterior (sem
    // isso, 1 ou 5 linhas em branco produziam sempre o mesmo espaçamento fixo).
    if (brancosSeguidos > 1 && ultimoEstrofeFechado) {
      const extra = Math.min(brancosSeguidos - 1, 4) * 14;
      ultimoEstrofeFechado.style.marginBottom = 18 + extra + "px";
    }
    ultimoEstrofeFechado = null;
    brancosSeguidos = 0;

    if (!estrofe) {
      estrofe = document.createElement("div");
      estrofe.className = "estrofe-bloco";
      if (quebraProxima) estrofe.classList.add("quebra-forcada");
      quebraProxima = false;
    }

    // Agrupa acorde + letra (ou linha única) p/ preservar o respiro do verso
    const grupo = document.createElement("div");
    grupo.className = "linha-grupo";
    if (block.classList.contains("linha-secao")) noRefrao = /refr/i.test(txt);
    else if (noRefrao) grupo.classList.add("refrao");
    grupo.appendChild(block);
    if (
      block.classList.contains("linha-acorde") &&
      i + 1 < childrenProcessados.length
    ) {
      const prox = childrenProcessados[i + 1];
      const proxTxt = (prox.textContent || "").trim();
      if (
        !prox.classList.contains("linha-acorde") &&
        !prox.classList.contains("linha-secao") &&
        proxTxt !== "" &&
        !/^[-=]{3,}$/.test(proxTxt)
      ) {
        grupo.appendChild(prox);
        i++;
      }
    }
    estrofe.appendChild(grupo);
  }
  fecharEstrofe();

  visor.dataset.colunas = colunasEfetivas();
  marcarSegmento("seg-colunas", colunasEfetivas());
  balancearColunas();
  aplicarTamanhoFonte();
  listarAcordesDaMusica();
}

// Painel "Acordes": um diagrama para cada acorde da música, na ordem em que aparecem
function listarAcordesDaMusica() {
  const nomes = new Set([...document.querySelectorAll("#render-cifra .acorde-clicavel")].map((a) => a.textContent));
  document.getElementById("painel-acordes").innerHTML = nomes.size
    ? [...nomes].map((n) => fichaAcordeHtml(n)).join("")
    : `<p class="texto-apoio">Esta cifra não tem acordes reconhecidos.</p>`;
}

function irParaMusica(index) {
  if (index < 0 || index >= playlistAtual.length) return;
  indexPlaylist = index;
  iniciarVisor();
}

function atualizarCabecalhoVisor() {
  const m = musicaSelecionada;
  const { tituloLimpo, album } = extrairAlbumDoTitulo(m.titulo);
  document.getElementById("visor-titulo").textContent = tituloLimpo;
  document.getElementById("visor-momento").textContent = m.momento_repertorio || m.momento_missa || "";
  document.getElementById("visor-autor").textContent = [m.autor, album].filter(Boolean).join(", ");

  // Fora de um repertório dá para trocar entre as versões da mesma música.
  const wrap = document.getElementById("seletor-versao-wrap");
  const mesmoTitulo = (x) => (x.titulo || "").trim().toLowerCase() === (m.titulo || "").trim().toLowerCase();
  const versoes = nomeRepertorioTocando ? [] : acervoGlobal.filter(mesmoTitulo)
    .sort((a, b) => !!a.ministerio_id - !!b.ministerio_id);
  wrap.style.display = versoes.length > 1 ? "" : "none";
  const seletor = document.getElementById("seletor-versao-visor");
  seletor.innerHTML = versoes.map((v) =>
    `<option value="${v.id}">${escaparHtml(getNomeDonoMusica(v))}</option>`).join("");
  seletor.value = String(m.id);
}

function atualizarBaseVisor() {
  document.getElementById("contador-repertorio").textContent = `${indexPlaylist + 1} de ${playlistAtual.length}`;
  renderizarSequencia();
  document.getElementById("btn-anterior").disabled = indexPlaylist === 0;
  const proxima = playlistAtual[indexPlaylist + 1];
  document.getElementById("btn-proxima").disabled = !proxima;
  document.getElementById("proxima-momento").textContent = proxima ? (proxima.momento_repertorio || "A seguir") : "Última música";
  document.getElementById("proxima-titulo").textContent = proxima ? extrairAlbumDoTitulo(proxima.titulo).tituloLimpo : "Fim do repertório";
  document.getElementById("proxima-tom").textContent = proxima ? tomDaMusica(proxima) : "";
}

function alternarPainelAcordes(event) {
  event.stopPropagation();
  const painel = document.getElementById("painel-acordes");
  const abrir = !painel.classList.contains("aberto");
  fecharCamadaDoVisor();
  painel.classList.toggle("aberto", abrir);
  document.getElementById("btn-acordes").setAttribute("aria-expanded", String(abrir));
}

function alternarAjustes(event) {
  event.stopPropagation();
  fecharPainelAcordes();
  const aberto = document.getElementById("painel-ajustes").classList.toggle("aberto");
  document.getElementById("btn-ajustes").setAttribute("aria-expanded", String(aberto));
}

function fecharPainelAcordes() {
  document.getElementById("painel-acordes").classList.remove("aberto");
  document.getElementById("btn-acordes").setAttribute("aria-expanded", "false");
}

function fecharAjustes() {
  fecharPainelAcordes();
  document.getElementById("painel-ajustes").classList.remove("aberto");
  document.getElementById("btn-ajustes").setAttribute("aria-expanded", "false");
}

// Gaveta no celular e no tablet; painel fixo à esquerda em telas largas.
function renderizarSequencia() {
  document.getElementById("sequencia-titulo").textContent = nomeRepertorioTocando || "Sequência";
  const lista = document.getElementById("sequencia-lista");
  lista.innerHTML = playlistAtual.map((m, i) =>
    passoSequenciaHtml(m, i, `irParaMusica(${i})`, i === indexPlaylist)).join("");
  const atual = lista.querySelector("[aria-current]");
  lista.scrollTop = atual.offsetTop - lista.offsetTop - lista.clientHeight / 2;
  return atual;
}

function abrirSequencia() {
  document.getElementById("gaveta-sequencia").classList.add("aberta");
  renderizarSequencia().focus({ preventScroll: true });
}

function fecharSequencia() {
  document.getElementById("gaveta-sequencia").classList.remove("aberta");
}

function fecharCamadaDoVisor() {
  const havia = !!document.querySelector(".ajustes.aberto, .gaveta-fundo.aberta")
    || document.getElementById("tooltip-acorde").style.display === "block";
  fecharAjustes();
  fecharSequencia();
  fecharTooltip();
  return havia;
}

function voltarTomOriginal() {
  semitonsAcumulados = 0;
  guardarTom();
}

function guardarTom() {
  if (!musicaSelecionada) return;
  if (semitonsAcumulados) tonsPersonalizados[musicaSelecionada.id] = semitonsAcumulados;
  else delete tonsPersonalizados[musicaSelecionada.id];
  localStorage.setItem("gerecifras_tons_musicas", JSON.stringify(tonsPersonalizados));
  renderizarTextoTransposto();
}

function ativarAjusteAutomatico() {
  ajusteAutomatico = true;
  localStorage.removeItem("gerecifras_fonte_tamanho");
  aplicarTamanhoFonte();
}

function aplicarTamanhoFonte() {
  const rc = document.getElementById("render-cifra");
  tamanhoNaTela = ajusteAutomatico ? calcularTamanhoQueCabe(rc) : tamanhoFonteAtual;
  rc.style.fontSize = tamanhoNaTela + "px";
  document.getElementById("visor-fonte").textContent = String(Math.round(tamanhoNaTela));
  const btn = document.getElementById("btn-ajuste-auto");
  btn.style.display = ajusteAutomatico ? "none" : "";
  btn.textContent = "Ajustar à largura da tela";
}

function calcularTamanhoQueCabe(rc) {
  const MINIMO = 11, MAXIMO = 22;
  // Linhas só de letra quebram sozinhas; quem manda são as que têm acorde.
  let caracteres = 0;
  rc.querySelectorAll(".linha-grupo").forEach((g) => {
    if (!g.querySelector(".linha-acorde")) return;
    [...g.children].forEach((p) => {
      caracteres = Math.max(caracteres, p.textContent.replace(/\s+$/, "").length);
    });
  });
  if (!caracteres) return 18;
  const sonda = document.createElement("span");
  sonda.style.cssText = "position:absolute; visibility:hidden; white-space:pre; font-size:100px";
  sonda.textContent = "0000000000";
  rc.appendChild(sonda);
  const larguraPorPx = sonda.getBoundingClientRect().width / 1000;
  sonda.remove();
  const estilo = getComputedStyle(rc);
  const n = colunasEfetivas();
  const util = rc.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight)
    - (n - 1) * (parseFloat(estilo.columnGap) || 0);
  const cabe = (util / n - 1) / (caracteres * larguraPorPx);
  return Math.max(MINIMO, Math.min(MAXIMO, Math.floor(cabe * 4) / 4));
}

function colunasEfetivas() {
  if (window.innerWidth < 700) return 1;
  return qtdColunas || (document.getElementById("render-cifra").clientWidth >= 880 ? 2 : 1);
}

function definirColunas(n) {
  qtdColunas = n;
  localStorage.setItem("gerecifras_colunas", String(n));
  renderizarTextoTransposto();
}

function paginarVisor(direcao) {
  const el = document.scrollingElement;
  const noFim = window.innerHeight + el.scrollTop >= el.scrollHeight - 4;
  if (direcao > 0 && noFim) return navegarRepertorio(1);
  if (direcao < 0 && el.scrollTop <= 4) return navegarRepertorio(-1);
  const barras = document.querySelector(".visor-topo").offsetHeight + document.querySelector(".visor-base").offsetHeight;
  const suave = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollBy({ top: direcao * (window.innerHeight - barras) * 0.8, behavior: suave ? "smooth" : "auto" });
}

async function manterTelaAcesa() {
  if (_telaAcesa || !("wakeLock" in navigator)) return;
  try {
    _telaAcesa = await navigator.wakeLock.request("screen");
    _telaAcesa.addEventListener("release", () => { _telaAcesa = null; });
    if (!document.body.classList.contains("tocando")) soltarTelaAcesa();
  } catch (e) { /* economia de bateria ou navegador sem permissão */ }
}

function soltarTelaAcesa() {
  if (_telaAcesa) _telaAcesa.release();
}

// Girou o aparelho ou a fonte terminou de carregar: recalcula o encaixe.
// Arrastar a borda da janela dispara dezenas de eventos: redesenha uma vez, no fim.
let _larguraVisor = window.innerWidth;
const _redesenharVisorAdiado = adiar(() => {
  if (document.body.classList.contains("tocando")) renderizarTextoTransposto();
});
window.addEventListener("resize", () => {
  if (window.innerWidth === _larguraVisor) return; // a barra do navegador só muda a altura
  _larguraVisor = window.innerWidth;
  _redesenharVisorAdiado();
});
document.fonts?.addEventListener("loadingdone", () => {
  if (document.body.classList.contains("tocando")) aplicarTamanhoFonte();
});
// A trava da tela cai quando o app vai para segundo plano; refaz na volta.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && document.body.classList.contains("tocando")) manterTelaAcesa();
});
document.addEventListener("click", fecharAjustes);
