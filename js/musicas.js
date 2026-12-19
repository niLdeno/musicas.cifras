// Ajusta título, banner e botões do modal de música conforme o modo:
// 'admin' (grava direto), 'ministerio-nova'/'ministerio-edicao' (vira
// solicitação) ou 'admin-revisao' (admin decide uma solicitação pendente).
function configurarModalMusica(modo, opts = {}) {
  modoModalMusica = modo;
  const info = document.getElementById("cad-info-solicitacao");
  const obsGroup = document.getElementById("cad-observacao-group");
  const btnSalvarLabel = document.getElementById("btn-salvar-musica-label");
  const btnRejeitar = document.getElementById("btn-rejeitar-solicitacao");
  info.style.display = "none";
  obsGroup.style.display = "none";
  btnRejeitar.style.display = "none";
  document.getElementById("cad-observacao").value = "";
  document.getElementById("btn-salvar-musica").disabled = false;
  if (modo === "admin-revisao") {
    document.getElementById("modal-titulo-musica").textContent =
      opts.tipo === "nova" ? "Revisar música nova" : "Revisar ajuste";
    info.style.display = "block";
    info.innerHTML = `Enviado por <strong>${escaparHtml(opts.ministerioNome || "-")}</strong> em ${formatarData(opts.criadoEm)}.`;
    obsGroup.style.display = "block";
    btnSalvarLabel.textContent = "Aprovar";
    btnRejeitar.style.display = "flex";
  } else if (modo === "ministerio-nova") {
    document.getElementById("modal-titulo-musica").textContent = "Nova música";
    btnSalvarLabel.textContent = "Salvar música";
  } else if (modo === "ministerio-edicao") {
    document.getElementById("modal-titulo-musica").textContent = "Editar música";
    btnSalvarLabel.textContent = "Salvar música";
  } else {
    document.getElementById("modal-titulo-musica").textContent = opts.titulo || "Nova música";
    btnSalvarLabel.textContent = "Salvar música";
  }
}
function abrirModalCadastroMusica() {
  if (!exigirLogado()) return;
  idEdicaoAtual = null;
  idSolicitacaoRevisao = null;
  document
    .querySelectorAll(
      "#modal-cadastro-musica input, #modal-cadastro-musica textarea",
    )
    .forEach((el) => (el.value = ""));
  document.getElementById("cad-tom").value = "E";
  cadTomTocadoManualmente = false;
  if (typeof tinymce !== "undefined" && tinymce.get("cad-conteudo"))
    tinymce.get("cad-conteudo").setContent("");
  else
    carregarEditorTexto();
  configurarModalMusica(ehAdmin ? "admin" : "ministerio-nova");
  document.getElementById("modal-cadastro-musica").style.display = "flex";
}
function abrirEdicaoMusica(id) {
  if (!exigirLogado()) return;
  const m = acervoGlobal.find((item) => String(item.id) === String(id));
  if (!m) return;
  idEdicaoAtual = m.id;
  idSolicitacaoRevisao = null;
  document.getElementById("cad-titulo").value = m.titulo;
  document.getElementById("cad-autor").value = m.autor || "";
  document.getElementById("cad-tom").value = m.tom_original;
  cadTomTocadoManualmente = false;
  document.getElementById("cad-momento").value = m.momento_missa || "";
  let content = m.conteudo;
  if (!conteudoJaEhHtml(content)) {
    content = textoCifraParaHtml(content);
  }
  content = sanitizarCifraSemPerda(content);
  if (typeof tinymce !== "undefined" && tinymce.get("cad-conteudo")) {
    tinymce.get("cad-conteudo").setContent(content);
  } else {
    document.getElementById("cad-conteudo").value = content;
    carregarEditorTexto();
  }
  configurarModalMusica(ehAdmin ? "admin" : "ministerio-edicao", { titulo: "Editar música" });
  document.getElementById("modal-cadastro-musica").style.display = "flex";
}

// ✨ O serializer HTML do TinyMCE colapsa sequências de espaços comuns em
// um único espaço ao chamar getContent() — mesmo com white-space: pre-wrap
// no editor, que só afeta a exibição durante a digitação, não a serialização.
// Isso destrói o alinhamento de acorde+letra feito com espaços na cifra.
// Aqui, antes de serializar, trocamos cada espaço de uma sequência de 2+
// por &nbsp; (que o serializer nunca colapsa), preservando a contagem exata.
function obterConteudoEditor() {
  if (typeof tinymce === "undefined" || !tinymce.get("cad-conteudo")) {
    const valor = document.getElementById("cad-conteudo").value;
    // Texto puro (cifra sem HTML) é salvo como está; só HTML é purificado.
    return conteudoJaEhHtml(valor) ? sanitizarCifraSemPerda(valor) : valor;
  }
  const editor = tinymce.get("cad-conteudo");
  const clone = editor.getBody().cloneNode(true);
  const walker = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT, null, false);
  const textNodes = [];
  let node;
  while ((node = walker.nextNode())) textNodes.push(node);
  textNodes.forEach((tNode) => {
    tNode.nodeValue = tNode.nodeValue.replace(/ {2,}/g, (run) => "\u00A0".repeat(run.length));
  });
  clone.querySelectorAll("[data-mce-bogus]").forEach((el) => el.remove());
  clone.querySelectorAll("*").forEach((el) => {
    [...el.attributes].forEach((attr) => {
      if (attr.name.startsWith("data-mce-")) el.removeAttribute(attr.name);
    });
  });
  return sanitizarCifraSemPerda(clone.innerHTML);
}

async function salvarMusica() {
  if (!exigirLogado()) return;
  if (modoModalMusica === "admin-revisao") return aprovarSolicitacao();
  const conteudoInput = obterConteudoEditor();
  const p = {
    titulo: document.getElementById("cad-titulo").value.trim(),
    autor: document.getElementById("cad-autor").value.trim(),
    tom_original: document.getElementById("cad-tom").value,
    momento_missa: document.getElementById("cad-momento").value.trim(),
    conteudo: conteudoInput,
  };
  if (!p.titulo) return mostrarToast("O título da música é obrigatório.", "erro");
  if (!p.conteudo || p.conteudo === "<p></p>" || p.conteudo.trim() === "")
    return mostrarToast("A cifra não pode estar vazia.", "erro");

  mostrarCarregando();
  if (ehAdmin) {
    const { error } = idEdicaoAtual
      ? await supabaseClient.from("musicas").update(p).eq("id", idEdicaoAtual)
      : await supabaseClient.from("musicas").insert([p]);
    esconderCarregando();
    if (error) return mostrarToast("Erro ao salvar: " + error.message, "erro");
    fecharModal("modal-cadastro-musica");
    mostrarToast(idEdicaoAtual ? "Música atualizada." : "Música salva.", "sucesso");
    carregarAcervo();
  } else {
    p.ministerio_id = meuMinisterio.id;

    let shouldUpdate = false;
    let idParaAtualizar = idEdicaoAtual;

    // Verifica se o ministério já tem uma versão cadastrada dessa mesma música
    const tituloNormalizado = p.titulo.trim().toLowerCase();
    const versaoDoMinisterio = acervoGlobal.find(
      m => (m.titulo || "").trim().toLowerCase() === tituloNormalizado && m.ministerio_id === meuMinisterio.id
    );

    if (versaoDoMinisterio) {
      shouldUpdate = true;
      idParaAtualizar = versaoDoMinisterio.id;
    }

    const { error } = shouldUpdate
      ? await supabaseClient.from("musicas").update(p).eq("id", idParaAtualizar)
      : await supabaseClient.from("musicas").insert([p]);

    esconderCarregando();
    if (error) return mostrarToast("Erro ao salvar: " + error.message, "erro");
    fecharModal("modal-cadastro-musica");
    mostrarToast(shouldUpdate ? "Música atualizada." : "Música salva.", "sucesso");
    carregarAcervo();
  }
}

async function carregarAcervo() {
  if (!supabaseClient) return;
  const copia = !acervoCarregado && lerCache("musicas");
  if (copia) aplicarAcervo(copia);
  else if (!acervoCarregado) mostrarSkeletons();
  const { data, error } = await supabaseClient
    .from("musicas")
    .select("*")
    .order("titulo");
  if (error) {
    mostrarToast(copia ? "Sem internet: mostrando a última cópia das músicas." : "Não deu para carregar as músicas. Verifique a internet.", "erro");
    return;
  }
  // Igual à cópia já na tela: nada a redesenhar.
  if (!gravarCache("musicas", data || []) && copia) return;
  aplicarAcervo(data || []);
}

function aplicarAcervo(lista) {
  acervoGlobal = lista;
  acervoCarregado = true;
  construirIndiceBusca();
  renderizarChipsMomento();
  filtrarAcervo();
  if (ambienteAtual === "minhas-musicas") filtrarMinhasMusicas();
  renderizarTabelaRepertorios(); // o destaque mostra títulos e tons do acervo
}

function getNomeDonoMusica(m) {
  if (!m.ministerio_id) return "Admin";
  const min = ministeriosGlobal.find(x => x.id === m.ministerio_id);
  return min ? min.nome : "Desconhecido";
}

// ✨ Separa "(CD 30 anos – Um Só Corpo)" etc. do final do título para exibir
// como legenda de álbum, em vez de poluir o nome da música.
function extrairAlbumDoTitulo(titulo) {
  const t = (titulo || "").trim();
  const m = t.match(/^(.*?)\s*\(([^()]*\b(?:cd|álbum|album|ep)\b[^()]*)\)\s*$/i);
  if (m) return { tituloLimpo: m[1].trim(), album: m[2].trim() };
  return { tituloLimpo: t, album: null };
}

// ✨ Ícone do autor: pessoa física vs. comunidade/coletivo.

// ✨ NOVA FUNÇÃO: Desenha as músicas na tela (separada para ser muito mais rápida)
function renderizarAcervo(lista, containerId = "acervo-cards", countId = "acervo-count", buscaId = "acervo-busca") {
  const container = document.getElementById(containerId);

  ultimasListas[containerId] = [lista, containerId, countId, buscaId];

  // Músicas com o mesmo título são versões da mesma linha.
  const grupos = {};
  lista.forEach((m) => {
    const key = (m.titulo || "").trim().toLowerCase();
    (grupos[key] = grupos[key] || []).push(m);
  });
  // A versão geral (sem ministério) vem primeiro e é a que abre ao tocar.
  Object.values(grupos).forEach((versoes) => versoes.sort((a, b) => !!a.ministerio_id - !!b.ministerio_id));
  const chaves = Object.keys(grupos).sort((a, b) =>
    compararMusicas(grupos[a][0], grupos[b][0]) || ordemPtBr.compare(a, b));
  document.getElementById(countId).textContent = String(chaves.length);

  if (chaves.length === 0) {
    const busca = document.getElementById(buscaId).value;
    container.innerHTML = busca
      ? `<div class="vazio"><p>Nada encontrado para “${escaparHtml(busca)}”.</p><small>Tente uma palavra do título ou um trecho da letra.</small></div>`
      : `<div class="vazio"><p>${containerId === "minhas-cards" ? "Você ainda não cadastrou músicas." : "Nenhuma música por aqui."}</p><small>Use “Nova música” para cadastrar a primeira.</small></div>`;
    renderizarIndiceLetras(containerId, []);
    return;
  }

  // Coluna vazia ou igual em todas as linhas não informa nada: some. A decisão
  // olha o acervo inteiro, para as colunas não pularem enquanto se digita.
  const { comMomento, comVersao } = colunasUteis();
  const nCol = 4 + comMomento + comVersao;

  // Em ordem de título, um divisor por letra e o índice A–Z para pular até ela.
  const porLetra = ordemMusicas.coluna === "titulo";
  const letras = [];
  const linhas = [];
  chaves.forEach((key) => {
    const versoes = grupos[key];
    const m = versoes[0];
    const { tituloLimpo, album } = extrairAlbumDoTitulo(m.titulo);
    const dono = getNomeDonoMusica(m);
    const origem = versoes.length > 1 ? `${versoes.length} versões` : dono !== "Admin" ? dono : "Geral";

    if (porLetra) {
      const letra = letraInicial(tituloLimpo);
      if (letra !== letras[letras.length - 1]) {
        letras.push(letra);
        linhas.push(`<tr class="divisor-letra" id="${containerId}-letra-${letra === "#" ? "num" : letra}"><th colspan="${nCol}" scope="colgroup">${letra}</th></tr>`);
      }
    }
    linhas.push(`<tr>
      <td class="col-titulo"><button class="celula-abrir" onclick="tocarMusicaAvulsa(${m.id})">${escaparHtml(tituloLimpo)}</button>${album ? `<small>${escaparHtml(album)}</small>` : ""}</td>
      <td class="col-autor" title="${escaparHtml(m.autor || "")}">${escaparHtml(m.autor || "")}</td>
      ${comMomento ? `<td class="col-momento" title="${escaparHtml(m.momento_missa || "")}">${escaparHtml(m.momento_missa || "")}</td>` : ""}
      ${comVersao ? `<td class="col-origem" title="${escaparHtml(origem)}">${escaparHtml(origem)}</td>` : ""}
      <td class="col-tom"><span class="tom">${escaparHtml(tomDaMusica(m) || "–")}</span></td>
      <td class="col-menu">${menuDaMusica(versoes)}</td>
    </tr>`);
  });
  renderizarIndiceLetras(containerId, letras);

  const coluna = (chave, rotulo, classe) => {
    const ativa = ordemMusicas.coluna === chave;
    return `<th class="${classe}" ${ativa ? `aria-sort="${ordemMusicas.direcao > 0 ? "ascending" : "descending"}"` : ""}>
      <button onclick="ordenarMusicas('${chave}')">${rotulo}<i class="fa-solid ${ativa && ordemMusicas.direcao < 0 ? "fa-arrow-down" : "fa-arrow-up"}" aria-hidden="true"></i></button></th>`;
  };
  container.innerHTML = `<table class="tabela tabela-musicas${comMomento ? "" : " sem-momento"}${comVersao ? "" : " sem-versao"}">
    <thead><tr>${coluna("titulo", "Música", "col-titulo")}${coluna("autor", "Autor", "col-autor")}${comMomento ? coluna("momento", "Momento", "col-momento") : ""}${comVersao ? `<th class="col-origem">Versão</th>` : ""}${coluna("tom", "Tom", "col-tom")}<th class="col-menu"><span class="so-leitor">Ações</span></th></tr></thead>
    <tbody>${linhas.join("")}</tbody>
  </table>`;
}

// Há algum momento preenchido? Alguma música de ministério ou com mais de uma versão?
function colunasUteis() {
  const titulos = new Set();
  let comVersao = false;
  for (const m of acervoGlobal) {
    const t = (m.titulo || "").trim().toLowerCase();
    if (m.ministerio_id || titulos.has(t)) { comVersao = true; break; }
    titulos.add(t);
  }
  return { comMomento: acervoGlobal.some((m) => (m.momento_missa || "").trim()), comVersao };
}

// Letra do índice: sem acento ("Ó Maria" fica em O); número ou símbolo vira "#".
function letraInicial(titulo) {
  const c = (titulo || "").trim().charAt(0).normalize("NFD").charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : "#";
}

const INDICES_LETRAS = { "acervo-cards": "acervo-letras", "minhas-cards": "minhas-letras" };

// Faixa A–Z: as letras que existem na lista levam até o divisor; as outras ficam apagadas.
function renderizarIndiceLetras(containerId, letras) {
  const indice = document.getElementById(INDICES_LETRAS[containerId]);
  if (!indice) return;
  if (letras.length < 2) { indice.innerHTML = ""; return; }
  const presentes = new Set(letras);
  const todas = [...(presentes.has("#") ? ["#"] : []), ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  if (ordemMusicas.direcao < 0) todas.reverse();
  indice.innerHTML = todas.map((l) => presentes.has(l)
    ? `<button type="button" onclick="irParaLetra('${containerId}', '${l === "#" ? "num" : l}')">${l}</button>`
    : `<span aria-hidden="true">${l}</span>`).join("");
}

function irParaLetra(containerId, letra) {
  document.getElementById(`${containerId}-letra-${letra}`)?.scrollIntoView({ block: "start" });
}

// Ordem da tabela: vale para Músicas e Minhas músicas
let ordemMusicas = { coluna: "titulo", direcao: 1 };
const ultimasListas = {};

function compararMusicas(a, b) {
  const { coluna, direcao } = ordemMusicas;
  if (coluna === "tom") return direcao * (NOTAS.indexOf(notaFundamental(tomDaMusica(a))) - NOTAS.indexOf(notaFundamental(tomDaMusica(b))));
  const valor = (m) => (coluna === "momento" ? m.momento_missa : m[coluna]) || "";
  const [va, vb] = [valor(a).trim(), valor(b).trim()];
  if (!va || !vb) return !va - !vb; // sem informação vai para o fim, nas duas direções
  return direcao * (coluna === "momento" ? compararMomentos(va, vb) : ordemPtBr.compare(va, vb));
}

function ordenarMusicas(coluna) {
  ordemMusicas = { coluna, direcao: ordemMusicas.coluna === coluna ? -ordemMusicas.direcao : 1 };
  Object.values(ultimasListas).forEach((args) => renderizarAcervo(...args));
}

// ✨ Normaliza texto p/ busca: remove HTML, decodifica entidades,
// junta linhas num único espaço e ignora acentos
// Um só <textarea> para decodificar entidades (&amp; → &), sem criar um por chamada.
const _decodificador = document.createElement("textarea");
function decodificarEntidades(t) {
  if (t.indexOf("&") === -1) return t;
  _decodificador.innerHTML = t;
  return _decodificador.value;
}

function normalizarTexto(str) {
  if (!str) return "";
  return decodificarEntidades(String(str).replace(/<[^>]+>/g, " "))
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// ✨ Separa a cifra em linhas, cada uma com o espaçamento original e o seu tipo (acorde ou letra) — usado
// pelo diagnóstico de cifras com espaçamento colapsado (ver diagnosticarCifrasCorrompidas).
function linhasClassificadasCifra(html) {
  if (!html) return [];
  let temp = String(html)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li)>/gi, "\n")
    .replace(/<[^>]+>/g, "");
  if (temp.indexOf("&") !== -1) {
    const ta = document.createElement("textarea");
    ta.innerHTML = temp;
    temp = ta.value;
  }
  return temp.split("\n").map((linha) => {
    const texto = linha.trim();
    let m, total = 0;
    regexAcorde.lastIndex = 0;
    const acordes = [];
    while ((m = regexAcorde.exec(texto)) !== null) {
      total += m[2].length;
      acordes.push({ texto: m[2], inicio: m.index + m[1].length, fim: m.index + m[1].length + m[2].length });
    }
    const semEspaco = texto.replace(/\s/g, "");
    const isAcorde = semEspaco.length > 0 && total / semEspaco.length > 0.4;
    return { texto, isAcorde, acordes };
  }).filter((l) => l.texto !== "");
}

// ✨ Detecta, por heurística, linhas de acorde com "cara" de espaçamento
// colapsado pelo bug do TinyMCE (ver commit que criou obterConteudoEditor):
// todos os acordes da linha separados por exatamente 1 espaço E a linha de
// acorde bem mais curta que a linha de letra correspondente — um padrão
// improvável em quem digitou intencionalmente cada acorde com 1 espaço só,
// já que normalmente é preciso "empurrar" acordes mais pra frente com
// vários espaços pra alinhar com sílabas no meio/fim da frase.
function contarLinhasSuspeitas(conteudo) {
  const linhas = linhasClassificadasCifra(conteudo);
  let suspeitas = 0;
  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i];
    if (!linha.isAcorde || linha.acordes.length < 2) continue;
    const gapsDeUmEspaco = linha.acordes.every((ac, idx) => {
      if (idx === 0) return true;
      return ac.inicio - linha.acordes[idx - 1].fim === 1;
    });
    if (!gapsDeUmEspaco) continue;
    const proxima = linhas[i + 1];
    const linhaLetra = proxima && !proxima.isAcorde ? proxima.texto : null;
    if (linhaLetra && linha.texto.length < linhaLetra.length * 0.6) {
      suspeitas++;
    }
  }
  return suspeitas;
}

// ✨ Diagnóstico (só leitura) do acervo já carregado: lista músicas cuja
// cifra parece ter sofrido o colapso de espaçamento do bug do TinyMCE, pra
// priorizar reedição manual — não altera nada no banco.
function diagnosticarCifrasCorrompidas() {
  if (!exigirAdmin()) return;
  const afetadas = acervoGlobal
    .map((m) => ({ musica: m, suspeitas: contarLinhasSuspeitas(m.conteudo) }))
    .filter((r) => r.suspeitas > 0)
    .sort((a, b) => b.suspeitas - a.suspeitas);

  const container = document.getElementById("lista-diagnostico-cifras");
  if (!container) return;
  if (afetadas.length === 0) {
    container.innerHTML = `<p class="texto-apoio">Nenhuma música com espaçamento suspeito encontrada.</p>`;
    return;
  }
  container.innerHTML = `<p class="texto-apoio">${afetadas.length} música(s) para conferir:</p>` + afetadas.map(({ musica, suspeitas }) => `
    <div class="item">
      <span class="item-textos"><strong>${escaparHtml(musica.titulo)}</strong><small>${escaparHtml(getNomeDonoMusica(musica))}, ${suspeitas} linha(s) suspeita(s)</small></span>
      <button class="btn" onclick="fecharModal('modal-config'); abrirEdicaoMusica(${musica.id})">Editar</button>
    </div>`).join("");
}

function formatarDataHora(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

// ✨ Datetime-local não aceita ISO com "Z"/timezone — corta pros primeiros
// 16 caracteres (YYYY-MM-DDTHH:mm) no fuso local.
function paraDatetimeLocal(d) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function salvarCorteManualAdmin() {
  if (!exigirAdmin()) return;
  const input = document.getElementById("cfg-corte-manual-admin");
  if (!input.value) return mostrarToast("Escolha a data e a hora.", "erro");
  const d = new Date(input.value);
  if (isNaN(d.getTime())) return mostrarToast("Data/hora inválida.", "erro");
  localStorage.setItem(CORTE_MANUAL_ADMIN_KEY, d.toISOString());
  _corteManualAdmin = undefined;
  mostrarToast("Data salva.", "sucesso");
  if (ambienteAtual === "minhas-musicas") filtrarMinhasMusicas();
}

function limparCorteManualAdmin() {
  if (!exigirAdmin()) return;
  localStorage.removeItem(CORTE_MANUAL_ADMIN_KEY);
  _corteManualAdmin = undefined;
  const input = document.getElementById("cfg-corte-manual-admin");
  if (input) input.value = paraDatetimeLocal(obterCorteManualAdmin());
  mostrarToast("Data restaurada para o padrão, 27/06/2026.", "sucesso");
  if (ambienteAtual === "minhas-musicas") filtrarMinhasMusicas();
}

// ✨ Lista as músicas do admin (sem ministério) ordenadas por data de
// cadastro, pra ajudar a enxergar visualmente onde termina o lote da
// importação automática (datas quase idênticas em sequência) e começam
// os cadastros manuais (datas espalhadas).
function renderizarDiagnosticoOrigemMusicas() {
  if (!exigirAdmin()) return;
  const container = document.getElementById("lista-diagnostico-origem");
  if (!container) return;
  const minhas = acervoGlobal
    .filter((m) => !m.ministerio_id)
    .slice()
    .sort((a, b) => new Date(a.created_at || a.criado_em || 0) - new Date(b.created_at || b.criado_em || 0));

  if (minhas.length === 0) {
    container.innerHTML = `<p class="texto-apoio">Nenhuma música sem ministério encontrada.</p>`;
    return;
  }
  const corte = obterCorteManualAdmin();
  container.innerHTML = minhas.map((m) => {
    const criadaEm = m.created_at || m.criado_em;
    const d = criadaEm ? new Date(criadaEm) : null;
    const ehManual = !corte || (d && !isNaN(d.getTime()) && d > corte);
    return `<div class="item">
      <span class="item-textos"><strong>${escaparHtml(m.titulo)}</strong><small>${formatarDataHora(criadaEm)}${ehManual ? "" : ", importação"}</small></span>
    </div>`;
  }).join("");
}

// ✨ Indexa cada música uma vez (no carregamento) p/ busca rápida e tolerante
// A busca exige cada palavra em qualquer ordem, então basta o texto da cifra
// uma vez: linhas viram espaços e marcas no meio da palavra (Espí<b>rito</b>)
// somem sem separá-la.
function textoIndexavel(m) {
  const cifra = String(m.conteudo || "")
    .replace(/<br\s*\/?>|<\/(p|div|h[1-6]|li)>/gi, " ")
    .replace(/<[^>]+>/g, "");
  return normalizarTexto(`${m.titulo || ""} ${m.autor || ""} ${m.momento_missa || ""} ${cifra}`);
}

function construirIndiceBusca() {
  acervoGlobal.forEach((m) => { m._busca = textoIndexavel(m); });
}

// ✨ Compara um texto de busca (já normalizado) contra um alvo indexado.
// Divide em palavras e exige que todas apareçam em qualquer ordem — assim
// um trecho de letra (ex.: "onipotente rei dos céus") é encontrado mesmo
// que o usuário não lembre a ordem exata das palavras na música.
function correspondeBusca(alvo, termoNormalizado) {
  if (!termoNormalizado) return true;
  if (!alvo) return false;
  const palavras = termoNormalizado.split(" ").filter(Boolean);
  return palavras.every((p) => alvo.includes(p));
}

function textoBuscaMusica(m) {
  return m._busca != null ? m._busca : (m._busca = textoIndexavel(m));
}

// ✨ O "Cérebro" da Busca Inteligente (título, autor, momento e letra entre linhas)
// ✨ Filtro rápido por momento da missa (Entrada, Comunhão, etc.)
let filtroMomentoAcervo = "";

// Ordem litúrgica canônica (a mesma do datalist de sugestões), usada para
// ordenar os chips; momentos fora da lista entram depois, em ordem alfabética.
const ORDEM_MOMENTOS = [
  "Canto de Entrada", "Ato Penitencial", "Hino de Louvor (Glória)",
  "Salmo Responsorial", "Aclamação ao Evangelho", "Apresentação das Ofertas",
  "Santo", "Cordeiro de Deus", "Canto de Comunhão", "Ação de Graças", "Canto Final",
];

function compararMomentos(a, b) {
  const ia = ORDEM_MOMENTOS.indexOf(a);
  const ib = ORDEM_MOMENTOS.indexOf(b);
  if (ia !== -1 && ib !== -1) return ia - ib;
  if (ia !== -1) return -1;
  if (ib !== -1) return 1;
  return ordemPtBr.compare(a, b);
}

const SEM_MOMENTO = "Sem momento";

function renderizarFiltroTom() {
  const select = document.getElementById("filtro-tom");
  const atual = select.value;
  const notas = new Set(acervoGlobal.map((m) => notaFundamental(tomDaMusica(m))));
  select.innerHTML = `<option value="">Tom</option>` +
    NOTAS.filter((n) => notas.has(n)).map((n) => `<option value="${n}">Tom ${n}</option>`).join("");
  select.value = notas.has(atual) ? atual : "";
}

function renderizarChipsMomento() {
  renderizarFiltroTom();
  const cont = document.getElementById("acervo-filtros");
  if (!cont) return;

  const contagem = {};
  acervoGlobal.forEach((m) => {
    const mo = (m.momento_missa || "").trim() || SEM_MOMENTO;
    contagem[mo] = (contagem[mo] || 0) + 1;
  });
  const momentos = Object.keys(contagem);

  // Só faz sentido oferecer o filtro quando há variedade de momentos.
  if (momentos.length < 2) {
    cont.style.display = "none";
    cont.innerHTML = "";
    filtroMomentoAcervo = "";
    return;
  }

  momentos.sort((a, b) => (a === SEM_MOMENTO) - (b === SEM_MOMENTO) || compararMomentos(a, b));

  // Se o momento filtrado deixou de existir (ex.: música excluída), reseta.
  if (filtroMomentoAcervo && !momentos.includes(filtroMomentoAcervo)) {
    filtroMomentoAcervo = "";
  }

  const todas = `<button class="filtro" aria-pressed="${!filtroMomentoAcervo}" data-momento="" onclick="filtrarPorMomento('')">Todos os momentos <span>${acervoGlobal.length}</span></button>`;
  cont.innerHTML = todas + momentos.map((mo) =>
    `<button class="filtro" aria-pressed="${filtroMomentoAcervo === mo}" data-momento="${escaparHtml(mo)}" onclick="filtrarPorMomento(this.dataset.momento)">${escaparHtml(mo)} <span>${contagem[mo]}</span></button>`).join("");
  cont.style.display = "";
}

function filtrarPorMomento(momento) {
  filtroMomentoAcervo = momento === filtroMomentoAcervo ? "" : momento;
  renderizarChipsMomento();
  filtrarAcervo();
}

function filtrarAcervo() {
  const termo = normalizarTexto(
    document.getElementById("acervo-busca").value,
  );
  const tom = document.getElementById("filtro-tom").value;
  const filtradas = acervoGlobal.filter((m) => {
    if (filtroMomentoAcervo && ((m.momento_missa || "").trim() || SEM_MOMENTO) !== filtroMomentoAcervo) return false;
    if (tom && notaFundamental(tomDaMusica(m)) !== tom) return false;
    return correspondeBusca(textoBuscaMusica(m), termo);
  });
  renderizarAcervo(filtradas);
}

let _timerFiltroAcervo = null;
function debounceFiltrarAcervo() {
  clearTimeout(_timerFiltroAcervo);
  _timerFiltroAcervo = setTimeout(filtrarAcervo, 150);
}

// ✨ Dono da música: admin "é dono" das músicas sem ministério (base
// geral); cada ministério é dono só das versões com o seu ministerio_id.
// ✨ Corte data/hora usado para separar músicas do admin cadastradas
// manualmente das que vieram da importação automática em lote — não há
// campo no banco que marque isso, então usamos a data/hora de criação.
// A importação em lote aconteceu em 27/06/2026; esse é o padrão, mas o
// admin pode ajustar em Configurações (fica salvo no navegador).
const CORTE_MANUAL_ADMIN_KEY = "gerecifras_corte_manual_admin";
const CORTE_MANUAL_ADMIN_PADRAO = "2026-06-27T23:59:59";

// Lido uma vez e guardado: musicaEhMinha roda para cada música a cada redesenho.
let _corteManualAdmin;
function obterCorteManualAdmin() {
  if (_corteManualAdmin === undefined) {
    const d = new Date(localStorage.getItem(CORTE_MANUAL_ADMIN_KEY) || CORTE_MANUAL_ADMIN_PADRAO);
    _corteManualAdmin = isNaN(d.getTime()) ? null : d;
  }
  return _corteManualAdmin;
}

function musicaEhManualAdmin(m) {
  const corte = obterCorteManualAdmin();
  if (!corte) return true; // sem corte definido, nada é escondido
  const criadaEm = m.created_at || m.criado_em;
  if (!criadaEm) return true;
  const d = new Date(criadaEm);
  return !isNaN(d.getTime()) && d > corte;
}

// ✨ Dono "de fato" da versão (sem o corte manual/automático, que só serve
// pra filtrar a aba). Usado pra saber quais versões já são minhas —
// diferente de "posso editar/excluir", que pro admin vale pra qualquer
// versão (ele é superusuário, não dono de tudo).
function ehDonoVersao(v) {
  if (ehAdmin) return !v.ministerio_id;
  return ehMinisterio && !!meuMinisterio && v.ministerio_id === meuMinisterio.id;
}

function musicaEhMinha(m) {
  if (ehAdmin) return !m.ministerio_id && musicaEhManualAdmin(m);
  return ehDonoVersao(m);
}

function filtrarMinhasMusicas() {
  const termo = normalizarTexto(
    document.getElementById("minhas-busca").value,
  );
  const minhas = acervoGlobal.filter(musicaEhMinha);
  const filtradas = minhas.filter((m) =>
    correspondeBusca(textoBuscaMusica(m), termo),
  );
  renderizarAcervo(filtradas, "minhas-cards", "minhas-count", "minhas-busca");
}

let _timerFiltroMinhas = null;
function debounceFiltrarMinhasMusicas() {
  clearTimeout(_timerFiltroMinhas);
  _timerFiltroMinhas = setTimeout(filtrarMinhasMusicas, 150);
}




async function excluirMusica(id) {
  if (!exigirLogado()) return;
  const m = acervoGlobal.find((x) => String(x.id) === String(id));
  if (!m) return;
  const podeExcluir = ehAdmin || (ehMinisterio && m.ministerio_id === meuMinisterio?.id);
  if (!podeExcluir) {
    return mostrarToast("Você só pode excluir a versão cadastrada pelo seu ministério.", "erro");
  }
  if (!confirm("Excluir esta versão da música? A ação é irreversível.")) return;
  if (!supabaseClient) return mostrarToast("Sem conexão.", "erro");
  mostrarCarregando();
  const { error } = await supabaseClient.from("musicas").delete().eq("id", id);
  esconderCarregando();
  if (error) return mostrarToast("Erro ao excluir.", "erro");
  mostrarToast("Versão excluída.", "sucesso");
  carregarAcervo();
}

// ✨ Copia uma versão de outro ministério (ou do admin) para o acervo do
// usuário logado — cria uma versão nova e independente em "Minhas
// Músicas", sem alterar a original. Se o usuário já tiver uma versão
// dessa mesma música, pergunta antes de sobrescrever o conteúdo dela.
async function copiarMusicaParaMeuAcervo(id) {
  if (!exigirLogado()) return;
  const origem = acervoGlobal.find((x) => String(x.id) === String(id));
  if (!origem) return;
  if (ehDonoVersao(origem)) return;

  // ✨ Se eu já tenho uma versão dessa música, só avisa e não faz nada —
  // nunca sobrescreve minha cópia (ela é independente da origem a partir
  // daqui: some ou muda a original, a minha continua do jeito que está).
  const tituloNormalizado = (origem.titulo || "").trim().toLowerCase();
  const jaTenho = acervoGlobal.some(
    (m) => (m.titulo || "").trim().toLowerCase() === tituloNormalizado && ehDonoVersao(m),
  );
  if (jaTenho) {
    return mostrarToast(`Você já tem "${origem.titulo}" em Minhas músicas.`, "info");
  }

  if (!supabaseClient) return mostrarToast("Sem conexão.", "erro");
  const payload = {
    titulo: origem.titulo,
    autor: origem.autor,
    tom_original: origem.tom_original,
    momento_missa: origem.momento_missa,
    conteudo: origem.conteudo,
    ministerio_id: ehAdmin ? null : meuMinisterio.id,
  };

  mostrarCarregando();
  const { error } = await supabaseClient.from("musicas").insert([payload]);
  esconderCarregando();
  if (error) return mostrarToast("Erro ao copiar: " + error.message, "erro");
  mostrarToast("Música copiada para Minhas músicas.", "sucesso");
  await carregarAcervo();
  mudarAmbiente("minhas-musicas");
}

function menuDaMusica(versoes) {
  // Cada versão só pode ser editada ou excluída pelo admin ou pelo
  // ministério dono dela; as que ainda não são minhas podem ser copiadas.
  const minhas = versoes.filter((v) => ehAdmin || (ehMinisterio && v.ministerio_id === meuMinisterio?.id));
  const copiaveis = versoes.filter((v) => !ehDonoVersao(v));
  const itens = (lista, acao, icone, rotulo, classe = "") => lista.map((v) =>
    `<button class="menu-item ${classe}" onclick="${acao}('${v.id}')"><i class="fa-solid ${icone}"></i> ${rotulo}${lista.length > 1 ? ` (${escaparHtml(getNomeDonoMusica(v))})` : ""}</button>`).join("");
  const html = itens(minhas, "abrirEdicaoMusica", "fa-pen", "Editar") +
    itens(copiaveis, "copiarMusicaParaMeuAcervo", "fa-copy", "Copiar para as minhas") +
    itens(minhas, "excluirMusica", "fa-trash", "Excluir", "menu-item-perigo");
  if (!html) return "";
  return `<div class="linha-menu">
    <button class="btn-icone" aria-label="Mais opções" aria-expanded="false" onclick="toggleDropdown(event)"><i class="fa-solid fa-ellipsis-vertical"></i></button>
    <div class="menu">${html}</div>
  </div>`;
}
