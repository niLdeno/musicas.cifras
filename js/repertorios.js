function renderizarConstrutorRepertorio() {
  renderizarListaDisponiveis();
  renderizarListaSequencia();
}

function renderizarListaDisponiveis() {
  const divDisp = document.getElementById("lista-disponiveis-repertorio");
  if (!divDisp) return;

  const termo = normalizarTexto(document.getElementById("rep-busca-musica").value || "");

  // Agrupa por título: uma música com mais de uma versão (dono diferente)
  // fica recolhida — a pessoa abre e escolhe qual versão entra no repertório.
  const grupos = {};
  const fonte = filtroRepertorioApenasMinhas ? acervoGlobal.filter(musicaEhMinha) : acervoGlobal;
  fonte.forEach((m) => {
    // Busca também por trecho da letra, igual à busca do acervo.
    if (!correspondeBusca(textoBuscaMusica(m), termo)) return;
    const chave = normalizarTexto(m.titulo);
    (grupos[chave] = grupos[chave] || []).push(m);
  });

  const jaNaSequencia = new Set(musicasRepertorioAtual.map((x) => x.id));
  const linha = (m, titulo, detalhe) => {
    const dentro = jaNaSequencia.has(m.id);
    return `<button class="escolha ${dentro ? "escolha-dentro" : ""}" onclick="adicionarMusicaRepertorio(${m.id})">
      <span class="linha-textos"><strong>${escaparHtml(titulo)}</strong><small>${escaparHtml(detalhe)}</small></span>
      <span class="tom">${escaparHtml(tomDaMusica(m))}</span>
      <i class="fa-solid ${dentro ? "fa-check" : "fa-plus"}" aria-hidden="true"></i>
    </button>`;
  };

  const partes = Object.keys(grupos).map((chave) => {
    const versoes = grupos[chave];
    const primeira = versoes[0];
    if (versoes.length === 1) return linha(primeira, primeira.titulo, primeira.momento_missa || "Sem momento definido");

    const aberto = gruposAcervoRepertorioAbertos.has(chave);
    return `<button class="escolha" aria-expanded="${aberto}" data-chave="${escaparHtml(chave)}" onclick="toggleGrupoAcervoRepertorio(this.dataset.chave)">
        <span class="linha-textos"><strong>${escaparHtml(primeira.titulo)}</strong><small>${versoes.length} versões</small></span>
        <i class="fa-solid ${aberto ? "fa-chevron-up" : "fa-chevron-down"}" aria-hidden="true"></i>
      </button>
      ${aberto ? `<div class="escolha-versoes">${versoes.map((v) =>
        linha(v, `Versão: ${getNomeDonoMusica(v)}`, v.momento_missa || "Sem momento definido")).join("")}</div>` : ""}`;
  });

  divDisp.innerHTML = partes.join("") ||
    `<div class="vazio"><p>Nenhuma música encontrada.</p><small>Tente outra palavra ou desmarque “Só as minhas músicas”.</small></div>`;
}

function toggleGrupoAcervoRepertorio(chave) {
  if (gruposAcervoRepertorioAbertos.has(chave)) gruposAcervoRepertorioAbertos.delete(chave);
  else gruposAcervoRepertorioAbertos.add(chave);
  renderizarListaDisponiveis();
}

function renderizarListaSequencia() {
  const divSeq = document.getElementById("lista-sequencia-repertorio");
  if (!divSeq) return;
  const total = musicasRepertorioAtual.length;
  document.getElementById("montador-total").textContent = total ? `(${total})` : "";

  if (total === 0) {
    divSeq.innerHTML = `<div class="vazio"><p>A sequência está vazia.</p><small>Toque nas músicas do acervo na ordem em que serão tocadas.</small></div>`;
    return;
  }
  divSeq.innerHTML = musicasRepertorioAtual.map((item, index) => {
    const m = acervoGlobal.find((x) => x.id === item.id);
    if (!m) return "";
    const dono = getNomeDonoMusica(m);
    return `<div class="passo-missa">
      <span class="passo-ordem">${index + 1}</span>
      <div class="passo-campos">
        <strong>${escaparHtml(m.titulo)}</strong>
        ${dono !== "Admin" ? `<small>Versão: ${escaparHtml(dono)}</small>` : ""}
        <input type="text" aria-label="Momento da missa" placeholder="Momento da missa" list="datalist-momentos" value="${escaparHtml(item.momento || "")}" onchange="atualizarMomentoRepertorio(${index}, this.value)" />
      </div>
      <div class="passo-acoes">
        <button class="btn-icone" onclick="moverMusicaRepertorio(${index}, -1)" ${index === 0 ? "disabled" : ""} aria-label="Subir"><i class="fa-solid fa-chevron-up"></i></button>
        <button class="btn-icone" onclick="moverMusicaRepertorio(${index}, 1)" ${index === total - 1 ? "disabled" : ""} aria-label="Descer"><i class="fa-solid fa-chevron-down"></i></button>
        <button class="btn-icone btn-icone-perigo" onclick="removerMusicaRepertorio(${index})" aria-label="Tirar da sequência"><i class="fa-solid fa-xmark"></i></button>
      </div>
    </div>`;
  }).join("");
}

let _timerFiltroRep = null;
function debounceFiltroRepertorio() {
  clearTimeout(_timerFiltroRep);
  _timerFiltroRep = setTimeout(filtrarMusicasDisponiveisRepertorio, 150);
}

function filtrarMusicasDisponiveisRepertorio() {
  renderizarListaDisponiveis();
}

function toggleFiltroRepertorioApenasMinhas() {
  const chk = document.getElementById("rep-apenas-minhas");
  filtroRepertorioApenasMinhas = !!(chk && chk.checked);
  gruposAcervoRepertorioAbertos.clear();
  renderizarListaDisponiveis();
}

function toggleLimparBusca() {
  atualizarBotaoLimpar("rep-busca-musica", "btn-limpar-busca-rep");
}

function limparBuscaRepertorio() {
  const input = document.getElementById('rep-busca-musica');
  input.value = '';
  input.focus();
  toggleLimparBusca();
  filtrarMusicasDisponiveisRepertorio();
}

function adicionarMusicaRepertorio(idMusica) {
  const m = acervoGlobal.find(x => x.id === idMusica);
  musicasRepertorioAtual.push({ id: idMusica, momento: m ? (m.momento_missa || "") : "" });
  renderizarConstrutorRepertorio();
  setTimeout(() => {
    const divSeq = document.getElementById("lista-sequencia-repertorio");
    if (divSeq) divSeq.scrollTop = divSeq.scrollHeight;
  }, 50);
}

function removerMusicaRepertorio(index) {
  musicasRepertorioAtual.splice(index, 1);
  renderizarConstrutorRepertorio();
}

function moverMusicaRepertorio(index, direcao) {
  if (index + direcao < 0 || index + direcao >= musicasRepertorioAtual.length) return;
  const temp = musicasRepertorioAtual[index];
  musicasRepertorioAtual[index] = musicasRepertorioAtual[index + direcao];
  musicasRepertorioAtual[index + direcao] = temp;
  renderizarConstrutorRepertorio();
}

function atualizarMomentoRepertorio(index, valor) {
  if (musicasRepertorioAtual[index]) {
    musicasRepertorioAtual[index].momento = valor;
  }
}

// Só admin ou o próprio ministério dono podem editar/excluir um repertório.
function podeEditarRepertorio(rep) {
  return ehAdmin || (ehMinisterio && !!meuMinisterio && rep.ministerio_id === meuMinisterio.id);
}

function preencherSelectMinisterioRepertorio(selecionado) {
  const sel = document.getElementById("rep-ministerio");
  if (!sel) return;
  sel.innerHTML = '<option value="">Geral (sem ministério)</option>' +
    ministeriosGlobal.map((m) => `<option value="${m.id}">${escaparHtml(m.nome)}</option>`).join("");
  sel.value = selecionado || "";
}

function abrirModalCadastroRepertorio() {
  if (!exigirLogado()) return;
  idEdicaoRepertorioAtual = null;
  document.getElementById("rep-nome").value = "";
  document.getElementById("rep-data").value = "";
  preencherSelectMinisterioRepertorio("");
  musicasRepertorioAtual = [];
  mostrarPainelMontador("acervo");
  prepararMontador("Novo repertório");
}

function abrirEdicaoRepertorio(id) {
  if (!exigirLogado()) return;
  const rep = acharRepertorio(id);
  if (!podeEditarRepertorio(rep)) {
    mostrarToast("Você não tem permissão para editar este repertório.", "erro");
    return;
  }
  idEdicaoRepertorioAtual = rep.id;
  document.getElementById("rep-nome").value = rep.nome;
  document.getElementById("rep-data").value = rep.data_evento ? rep.data_evento.split("T")[0] : "";
  preencherSelectMinisterioRepertorio(rep.ministerio_id || "");
  musicasRepertorioAtual = (rep.musicas || []).map((item) => {
    if (typeof item === "object") return { ...item };
    return { id: item, momento: acervoGlobal.find((x) => x.id === item)?.momento_missa || "" };
  });
  mostrarPainelMontador("sequencia");
  prepararMontador("Editar repertório");
}

async function salvarRepertorio() {
  if (!exigirLogado()) return;
  const nome = document.getElementById("rep-nome").value.trim();
  const data_evento = document.getElementById("rep-data").value || null;

  if (!nome) return mostrarToast("O nome do evento é obrigatório.", "erro");
  if (musicasRepertorioAtual.length === 0)
    return mostrarToast("Adicione ao menos uma música ao repertório.", "erro");

  // Ministério logado só grava repertórios em nome dele mesmo; admin escolhe.
  const ministerio_id = ehAdmin
    ? (document.getElementById("rep-ministerio").value || null)
    : meuMinisterio.id;

  const payload = { nome, data_evento, musicas: musicasRepertorioAtual, ministerio_id };

  mostrarCarregando();
  let error, data;
  if (idEdicaoRepertorioAtual) {
    const res = await supabaseClient.from("repertorios").update(payload).eq("id", idEdicaoRepertorioAtual).select();
    error = res.error; data = res.data;
  } else {
    const res = await supabaseClient.from("repertorios").insert([payload]).select();
    error = res.error; data = res.data;
  }
  esconderCarregando();

  if (error) return mostrarToast("Erro ao salvar repertório: " + error.message, "erro");
  // RLS pode bloquear silenciosamente (0 linhas afetadas) sem retornar erro.
  if (!data || data.length === 0)
    return mostrarToast("Você não tem permissão para alterar este repertório.", "erro");

  fecharModal("modal-cadastro-repertorio");
  repertorioSelecionadoId = data[0].id; // mostra o que acabou de salvar
  mostrarToast(idEdicaoRepertorioAtual ? "Repertório salvo." : "Repertório criado.", "sucesso");
  carregarRepertorios();
}
function formatarData(data_evento) {
  if (!data_evento) return "-";
  const partes = data_evento.split("T")[0].split("-");
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

async function carregarRepertorios() {
  if (!supabaseClient) return;
  const copia = !repertoriosCarregados && lerCache("repertorios");
  if (copia) aplicarRepertorios(copia);
  const { data, error } = await supabaseClient
    .from("repertorios")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    if (!copia) mostrarToast("Não deu para carregar os repertórios. Verifique a internet.", "erro");
    return;
  }
  if (!gravarCache("repertorios", data || []) && copia) return; // nada mudou
  aplicarRepertorios(data || []);
}

function aplicarRepertorios(lista) {
  repertoriosGlobal = lista;
  repertoriosCarregados = true;
  renderizarTabelaRepertorios();
}

// Texto em que a busca procura: nome, data e dia litúrgico (calculado uma vez).
function textoBuscaRepertorio(r) {
  if (r._busca == null) {
    r._busca = normalizarTexto(`${r.nome} ${formatarData(r.data_evento)} ${diaLiturgico(dataIso(r))?.nome || ""}`);
  }
  return r._busca;
}

const debounceRenderizarRepertorios = adiar(() => renderizarTabelaRepertorios());

// Números ao lado de cada item do menu
function atualizarTotais() {
  const escrever = (id, n) => { document.getElementById(id).textContent = n || ""; };
  escrever("total-repertorios", repertoriosGlobal.length);
  escrever("total-musicas", new Set(acervoGlobal.map((m) => (m.titulo || "").trim().toLowerCase())).size);
  escrever("total-minhas", acervoGlobal.filter(musicaEhMinha).length);
}

// Tela inicial: a lista de repertórios à esquerda e, à direita, o que está
// selecionado (a próxima missa, se ninguém escolheu outro).
function renderizarTabelaRepertorios() {
  const destaque = document.getElementById("missa-destaque");
  const container = document.getElementById("grupos-repertorios");
  const filtro = document.getElementById("filtro-ministerio");

  if (!repertoriosCarregados || !acervoCarregado) {
    destaque.innerHTML = linhasDeEspera(6);
    container.innerHTML = linhasDeEspera(4);
    return;
  }
  atualizarTotais();

  // Filtro por ministério: só aparece quando há mais de um grupo (admin).
  const grupos = [...new Set(repertoriosGlobal.map((r) => r.ministerio_id || "geral"))];
  const escolhido = grupos.includes(filtro.value) ? filtro.value : "";
  filtro.style.display = grupos.length > 1 ? "" : "none";
  filtro.innerHTML = `<option value="">Todos os ministérios</option>` +
    grupos.map((g) => `<option value="${g}">${escaparHtml(nomeMinisterioRepertorio(g))}</option>`).join("");
  filtro.value = escolhido;

  const termo = normalizarTexto(document.getElementById("replista-busca").value);
  const lista = repertoriosGlobal.filter((r) => (!escolhido || (r.ministerio_id || "geral") === escolhido)
    && correspondeBusca(textoBuscaRepertorio(r), termo));
  const { proximos, semData, anteriores } = separarRepertorios(lista);

  if (lista.length === 0) {
    if (termo) {
      container.innerHTML = `<div class="vazio"><p>Nenhum repertório encontrado.</p><small>Busque pelo nome, pela data ou pelo dia litúrgico.</small></div>`;
      destaque.innerHTML = "";
      return;
    }
    const convite = `<div class="vazio">
      <p>Nenhum repertório ainda</p>
      <small>Escolha as músicas na ordem da missa. Depois é só abrir aqui e tocar, uma atrás da outra.</small>
      <button class="btn btn-principal" onclick="abrirModalCadastroRepertorio()">Novo repertório</button>
    </div>`;
    destaque.innerHTML = convite;
    container.innerHTML = matchMedia("(max-width: 820px)").matches ? convite : "";
    return;
  }

  const atual = lista.find((r) => String(r.id) === String(repertorioSelecionadoId))
    || proximos[0] || anteriores[0] || semData[0];
  destaque.innerHTML = detalheRepertorioHtml(atual);

  const bloco = (titulo, itens) => itens.length
    ? `<h2 class="grupo-titulo">${titulo} <span>${itens.length}</span></h2>${itens.map((r) => linhaRepertorioHtml(r, r === atual)).join("")}`
    : "";
  container.innerHTML = bloco("Próximos", proximos) + bloco("Sem data", semData) + bloco("Anteriores", anteriores);
}

// Monta a lista de músicas completas (com momento) a partir das
// referências salvas no repertório. Usada tanto pelo visor quanto
// pela exportação em PDF.
function montarPlaylistRepertorio(rep) {
  return (rep.musicas || [])
    .map((item) => {
      let id = typeof item === 'object' ? item.id : item;
      let originalM = acervoGlobal.find((x) => x.id === id);
      if (originalM) {
        let m = { ...originalM };
        m.momento_repertorio = typeof item === 'object' ? item.momento : (m.momento_missa || "");
        return m;
      }
      return undefined;
    })
    .filter((m) => m !== undefined);
}

// Converte o conteúdo (HTML rico) de uma música em linhas <p>
// marcadas como acorde/letra, no tom original, para a versão impressa.
function gerarLinhasCifraHtml(conteudoOriginal) {
  let htmlContent = conteudoOriginal || "";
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
  const partes = [];
  linhasRaw.forEach((lineHtml) => {
    if (lineHtml.trim() === "" && lineHtml.indexOf("&nbsp;") === -1) {
      partes.push(`<p class="linha-letra">&nbsp;</p>`);
      return;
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
    const isAcorde = textoSemEspaco.length > 0 && tamanhoAcordes / textoSemEspaco.length > 0.4;
    block.classList.add(isAcorde ? "linha-acorde" : "linha-letra");
    partes.push(block.outerHTML);
  });
  return partes.join("");
}

// ✨ Exporta o repertório inteiro (capa + cifras) em PDF via impressão do navegador.
function exportarRepertorioPDF(id) {
  const rep = acharRepertorio(id);
  if (!rep) return;
  const musicas = montarPlaylistRepertorio(rep);
  if (musicas.length === 0) return mostrarToast("Este repertório não tem músicas cadastradas.", "info");

  const ministerio = ministeriosGlobal.find((m) => m.id === rep.ministerio_id);
  const nomeMinisterio = ministerio ? ministerio.nome : "Geral";

  let html = `<div class="pdf-capa">
    <h1>${escaparHtml(rep.nome)}</h1>
    <p>${escaparHtml(nomeMinisterio)}${rep.data_evento ? ", " + formatarData(rep.data_evento) : ""}</p>
  </div>`;

  musicas.forEach((m) => {
    const { tituloLimpo } = extrairAlbumDoTitulo(m.titulo);
    const momento = m.momento_repertorio ? `${escaparHtml(m.momento_repertorio)}, ` : "";
    html += `<div class="pdf-musica">
      <div class="pdf-musica-header">
        <h2>${escaparHtml(tituloLimpo)}</h2>
        <div class="pdf-musica-meta">${momento}tom ${escaparHtml(m.tom_original || "-")}</div>
      </div>
      <div class="pdf-cifra">${gerarLinhasCifraHtml(m.conteudo)}</div>
    </div>`;
  });

  document.getElementById("impressao-repertorio").innerHTML = html;

  const tituloOriginal = document.title;
  document.title = rep.nome || "Repertorio";
  window.addEventListener("afterprint", () => { document.title = tituloOriginal; }, { once: true });
  window.print();
}


async function excluirRepertorio(id) {
  if (!exigirLogado()) return;
  const rep = acharRepertorio(id);
  if (rep && !podeEditarRepertorio(rep)) {
    mostrarToast("Você não tem permissão para excluir este repertório.", "erro");
    return;
  }
  if (!confirm("Excluir este repertório? A ação é irreversível.")) return;
  if (!supabaseClient) return mostrarToast("Sem conexão.", "erro");
  mostrarCarregando();
  const { error, data } = await supabaseClient.from("repertorios").delete().eq("id", id).select();
  esconderCarregando();
  if (error) return mostrarToast("Erro ao excluir.", "erro");
  if (!data || data.length === 0)
    return mostrarToast("Você não tem permissão para excluir este repertório.", "erro");
  mostrarToast("Repertório excluído.", "sucesso");
  carregarRepertorios();
}

function mostrarPainelMontador(painel) {
  // Só tem efeito no celular; em telas largas os dois painéis ficam lado a lado.
  document.getElementById("montador").dataset.painel = painel;
  document.querySelectorAll(".montador-abas button").forEach((b) =>
    b.setAttribute("aria-pressed", String(b.dataset.valor === painel)));
}

function atualizarDiaLiturgicoRepertorio() {
  const el = document.getElementById("rep-dia-liturgico");
  const dia = diaLiturgico(document.getElementById("rep-data").value);
  el.textContent = dia ? dia.nome : "";
  if (dia) el.dataset.cor = dia.cor;
}

function prepararMontador(titulo) {
  document.getElementById("modal-titulo-repertorio").textContent = titulo;
  document.getElementById("rep-busca-musica").value = "";
  document.getElementById("rep-apenas-minhas").checked = false;
  filtroRepertorioApenasMinhas = false;
  gruposAcervoRepertorioAbertos.clear();
  toggleLimparBusca();
  atualizarDiaLiturgicoRepertorio();
  renderizarConstrutorRepertorio();
  document.getElementById("modal-cadastro-repertorio").style.display = "flex";
}

function acharRepertorio(id) {
  return repertoriosGlobal.find((r) => String(r.id) === String(id));
}

function hojeIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function dataIso(rep) {
  return rep.data_evento ? rep.data_evento.split("T")[0] : "";
}

function dataPorExtenso(iso) {
  if (!iso) return "Sem data marcada";
  const [a, m, d] = iso.split("-").map(Number);
  const [ha, hm, hd] = hojeIso().split("-").map(Number);
  const dias = Math.round((Date.UTC(a, m - 1, d) - Date.UTC(ha, hm - 1, hd)) / 86400000);
  const data = new Date(a, m - 1, d);
  const texto = data.toLocaleDateString("pt-BR", {
    weekday: "long", day: "numeric", month: "long", year: a === ha ? undefined : "numeric",
  });
  if (dias === 0) return `Hoje, ${texto}`;
  if (dias === 1) return `Amanhã, ${texto}`;
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function separarRepertorios(lista) {
  const hoje = hojeIso();
  const proximos = lista.filter((r) => dataIso(r) >= hoje && dataIso(r))
    .sort((a, b) => dataIso(a).localeCompare(dataIso(b)) || ordemPtBr.compare(a.nome, b.nome));
  const semData = lista.filter((r) => !dataIso(r));
  const anteriores = lista.filter((r) => dataIso(r) && dataIso(r) < hoje)
    .sort((a, b) => dataIso(b).localeCompare(dataIso(a)));
  return { proximos, semData, anteriores };
}

function nomeMinisterioRepertorio(id) {
  if (!id || id === "geral") return "Geral";
  return ministeriosGlobal.find((m) => m.id === id)?.nome || "Ministério";
}

// Nome do dia com o ponto na cor litúrgica
function diaHtml(dia) {
  return `<span class="dia" data-cor="${dia.cor}"><span class="ponto" aria-hidden="true"></span>${dia.nome}</span>`;
}

function detalheRepertorioHtml(rep) {
  const dia = diaLiturgico(dataIso(rep));
  const musicas = montarPlaylistRepertorio(rep);
  const faltando = (rep.musicas || []).length - musicas.length;
  return `<article>
    <button class="btn-texto btn-voltar" onclick="fecharDetalheRepertorio()"><i class="fa-solid fa-chevron-left"></i> Repertórios</button>
    <div class="cabecalho">
      <h2 class="titulo-detalhe">${escaparHtml(rep.nome)}</h2>
      <div class="cabecalho-acoes">
        <button class="btn btn-principal btn-tocar" onclick="tocarRepertorio('${rep.id}')" ${musicas.length ? "" : "disabled"}><i class="fa-solid fa-play"></i> Tocar</button>
        ${podeEditarRepertorio(rep) ? `<button class="btn" onclick="abrirEdicaoRepertorio('${rep.id}')">Editar</button>` : ""}
        ${menuDoRepertorio(rep, false)}
      </div>
    </div>
    <dl class="dados">
      <div><dt>Data</dt><dd>${dataPorExtenso(dataIso(rep))}</dd></div>
      ${dia ? `<div><dt>Dia litúrgico</dt><dd>${diaHtml(dia)}</dd></div>` : ""}
      <div><dt>Ministério</dt><dd>${escaparHtml(nomeMinisterioRepertorio(rep.ministerio_id))}</dd></div>
      <div><dt>Músicas</dt><dd>${musicas.length}</dd></div>
    </dl>
    <table class="tabela tabela-missa">
      <thead><tr><th class="col-numero">Nº</th><th class="col-momento">Momento</th><th>Música</th><th class="col-autor">Autor</th><th class="col-tom">Tom</th></tr></thead>
      <tbody>${musicas.map((m, i) => `<tr>
        <td class="col-numero">${i + 1}</td>
        <td class="col-momento" title="${escaparHtml(m.momento_repertorio || "")}">${escaparHtml(m.momento_repertorio || "Sem momento")}</td>
        <td class="col-titulo"><button class="celula-abrir" onclick="tocarRepertorio('${rep.id}', ${i})">${escaparHtml(extrairAlbumDoTitulo(m.titulo).tituloLimpo)}</button></td>
        <td class="col-autor" title="${escaparHtml(m.autor || "")}">${escaparHtml(m.autor || "")}</td>
        <td class="col-tom"><span class="tom">${escaparHtml(tomDaMusica(m) || "–")}</span></td>
      </tr>`).join("")}</tbody>
    </table>
    ${faltando > 0 ? `<p class="aviso">${faltando === 1 ? "Uma música deste repertório não está mais" : `${faltando} músicas deste repertório não estão mais`} no acervo.</p>` : ""}
  </article>`;
}

function passoSequenciaHtml(m, i, acao, atual = false) {
  return `<button class="sequencia-passo" ${atual ? 'aria-current="true"' : ""} onclick="${acao}">
    <span class="sequencia-numero">${i + 1}</span>
    <span class="sequencia-textos">
      <span class="sequencia-momento">${escaparHtml(m.momento_repertorio || "Sem momento")}</span>
      <strong>${escaparHtml(extrairAlbumDoTitulo(m.titulo).tituloLimpo)}</strong>
    </span>
    <span class="tom">${escaparHtml(tomDaMusica(m))}</span>
  </button>`;
}

function menuDoRepertorio(rep, comEditar = true) {
  const pode = podeEditarRepertorio(rep);
  return `<div class="linha-menu">
    <button class="btn-icone" aria-label="Mais opções" aria-expanded="false" onclick="toggleDropdown(event)"><i class="fa-solid fa-ellipsis-vertical"></i></button>
    <div class="menu">
      ${pode && comEditar ? `<button class="menu-item" onclick="abrirEdicaoRepertorio('${rep.id}')"><i class="fa-solid fa-pen"></i> Editar</button>` : ""}
      <button class="menu-item" onclick="exportarRepertorioPDF('${rep.id}')"><i class="fa-solid fa-print"></i> Imprimir ou salvar em PDF</button>
      ${pode ? `<button class="menu-item menu-item-perigo" onclick="excluirRepertorio('${rep.id}')"><i class="fa-solid fa-trash"></i> Excluir</button>` : ""}
    </div>
  </div>`;
}

function linhaRepertorioHtml(rep, atual) {
  const iso = dataIso(rep);
  const dia = diaLiturgico(iso);
  const qtd = Array.isArray(rep.musicas) ? rep.musicas.length : 0;
  const mes = iso && new Date(...iso.split("-").map((n, i) => Number(n) - (i === 1 ? 1 : 0)))
    .toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
  const detalhe = [`${qtd} música${qtd === 1 ? "" : "s"}`, ehAdmin && nomeMinisterioRepertorio(rep.ministerio_id)]
    .filter(Boolean).map(escaparHtml).join(", ");
  return `<div class="linha">
    <button class="linha-principal linha-repertorio" ${atual ? 'aria-current="true"' : ""} onclick="selecionarRepertorio('${rep.id}')">
      <span class="data">${iso ? `<strong>${Number(iso.slice(8))}</strong>${mes}` : "–"}</span>
      <span class="linha-textos"><strong>${escaparHtml(rep.nome)}</strong>${dia ? `<small>${diaHtml(dia)}</small>` : ""}<small>${detalhe}</small></span>
    </button>
    <button class="btn-icone btn-icone-tocar" aria-label="Tocar ${escaparHtml(rep.nome)}" onclick="tocarRepertorio('${rep.id}')"><i class="fa-solid fa-play"></i></button>
  </div>`;
}

function selecionarRepertorio(id) {
  repertorioSelecionadoId = id;
  renderizarTabelaRepertorios();
  // No celular a lista dá lugar ao detalhe; o "voltar" do aparelho desfaz.
  if (!matchMedia("(max-width: 820px)").matches) return;
  document.getElementById("tela-repertorios").classList.add("detalhe-aberto");
  history.pushState({ detalheAberto: true }, "");
  window.scrollTo({ top: 0 });
}

function fecharDetalheRepertorio() {
  if (document.getElementById("tela-repertorios").classList.contains("detalhe-aberto")) history.back();
}
