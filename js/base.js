// === ESTADO GLOBAL ===
let supabaseClient = null;
let _carregandoCount = 0;

// === CONTROLE DE ACESSO (ADMIN / MINISTÉRIO) ===
// E-mail do administrador, cadastrado no Supabase (Authentication > Users).
// A senha NÃO fica no código: é verificada pelo Supabase no login.
// Para usar outro e-mail, troque aqui e também nas policies de RLS (veja MINISTERIOS.md).
const ADMIN_EMAIL = "nildeno.aragao@gmail.com";
let ehAdmin = false;
let ehMinisterio = false;
let meuMinisterio = null; // linha da tabela `ministerios` do usuário logado (quando não-admin)
let ministeriosGlobal = [];
let cadastrosPendentesGlobal = [];
function logado() { return ehAdmin || ehMinisterio; }
let ambienteAtual = "repertorios";
let acervoGlobal = [];
let acervoCarregado = false;
let repertoriosCarregados = false;
let repertoriosGlobal = [];
let dicionarioGlobal = [];
let solicitacoesGlobal = [];
let idEdicaoAtual = null;
let modoModalMusica = "admin"; // 'admin' | 'ministerio-nova' | 'ministerio-edicao' | 'admin-revisao'
let idSolicitacaoRevisao = null;
let idEdicaoRepertorioAtual = null;
let repertorioSelecionadoId = null; // repertório aberto no detalhe
let corRepertorioTocando = ""; // cor litúrgica do dia daquela missa
let nomeRepertorioTocando = ""; // vazio quando é uma música avulsa
let musicaSelecionada = null;
let musicasRepertorioAtual = [];
let gruposAcervoRepertorioAbertos = new Set(); // chaves (título normalizado) expandidas no seletor de versões
let filtroRepertorioApenasMinhas = false; // toggle "só minhas músicas" no construtor de repertório
let playlistAtual = [];
let indexPlaylist = 0;
let _visorHistoryPushed = false; // ✨ há um estado do visor empilhado no histórico?
let semitonsAcumulados = 0;
let tamanhoFonteAtual = 18; // escolhido com A−/A+
let tamanhoNaTela = 18; // o que está valendo agora (escolhido ou automático)
let ajusteAutomatico = true; // letra calculada para caber na largura da tela
let _rolagemAntesDoVisor = 0;
let _telaAcesa = null; // trava que impede a tela de apagar (Wake Lock)
let tonsPersonalizados = {}; // ✨ tom (semitons) que o usuário deixou configurado, por música (persiste entre navegações e sessões)
let qtdColunas = 0; // 0 = automático: duas em telas largas, uma nas demais
let instrumentoAtual = localStorage.getItem("gerecifras_instrumento") || "violao";

let cadTomTocadoManualmente = false; // true assim que o usuário mexe no seletor Tom por conta própria

let idEdicaoAcordeAtual = null;
let cordasAcordeAtual = [0, 0, 0, 0, 0, 0];
let dedosAcordeAtual = [null, null, null, null, null, null];
let braco_start_fret = 1;
let braco_num_casas = 5;

// Estado do cadastro de acorde de TECLADO
let instrumentoCadastro = "violao";
let tecladoSelecao = new Set(); // índices 0..23 marcados
let tecladoRoot = null;         // índice da fundamental (vermelha)

const NOTAS = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];
// Acorde inteiro, com as extensões da cifra brasileira: B7(4), C°, D7+, G6(9),
// Em7(b5), Cadd9, F#m11/C#. Grupo 2 = o acorde.
const regexAcorde =
  /(^|[\s()[\]{}|-])([CDEFGAB][b#]?(?:maj|min|dim|aug|sus|add|m|M|°|º|ø|\+|\d|\((?:[#b+-]?\d+[+-]?[/,]?)+\))*(?:\/[CDEFGAB][b#]?)?)(?=[()\s[\]{}|-]|$)/g;

// === CÓPIA LOCAL DOS DADOS ===
// Abre o app na hora com a última cópia e atualiza pela rede em seguida.
// A cópia é de quem estava logado (e-mail) e é apagada ao sair.
let emailSessao = "";
const PREFIXO_CACHE = "gerecifras_cache_";

function lerCache(nome) {
  if (!emailSessao) return null;
  try {
    const c = JSON.parse(localStorage.getItem(PREFIXO_CACHE + nome) || "null");
    return c && c.email === emailSessao.toLowerCase() && Array.isArray(c.dados) ? c.dados : null;
  } catch (e) {
    return null;
  }
}

// Devolve true quando os dados mudaram desde a última cópia (ou não havia cópia).
function gravarCache(nome, dados) {
  if (!emailSessao) return true;
  const chave = PREFIXO_CACHE + nome;
  const novo = JSON.stringify({ email: emailSessao.toLowerCase(), dados });
  if (localStorage.getItem(chave) === novo) return false;
  try {
    localStorage.setItem(chave, novo);
  } catch (e) {
    localStorage.removeItem(chave); // sem espaço: segue sem cópia
  }
  return true;
}

function limparCaches() {
  Object.keys(localStorage).filter((k) => k.startsWith(PREFIXO_CACHE)).forEach((k) => localStorage.removeItem(k));
}

// Ordem alfabética em português: um Collator é bem mais rápido que localeCompare(…, "pt-BR").
const ordemPtBr = new Intl.Collator("pt-BR", { numeric: true });

// Espera o usuário parar de digitar antes de redesenhar.
function adiar(fn, ms = 150) {
  let t = null;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

// === TOAST ===
function mostrarToast(mensagem, tipo = "info", duracao = 3200) {
  const container = document.getElementById("toast-container");
  const icons = { sucesso: "fa-circle-check", erro: "fa-circle-exclamation", info: "fa-circle-info" };
  const toast = document.createElement("div");
  toast.className = `toast ${tipo}`;
  toast.innerHTML = `<i class="fa-solid ${icons[tipo] || icons.info}"></i><span>${escaparHtml(mensagem)}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), duracao);
}

// === LOADING ===
function mostrarCarregando() {
  _carregandoCount++;
  document.getElementById("loading-overlay").classList.add("ativo");
}
function esconderCarregando() {
  _carregandoCount = Math.max(0, _carregandoCount - 1);
  if (_carregandoCount === 0) document.getElementById("loading-overlay").classList.remove("ativo");
}

// === SKELETON CARDS ===
function mostrarSkeletons(qtd = 8) {
  const container = document.getElementById("acervo-cards");
  container.innerHTML = linhasDeEspera(qtd);
}

function linhasDeEspera(qtd) {
  return `<div class="linha-espera"><span></span><span></span></div>`.repeat(qtd);
}

// === BUSCA ===
function atualizarBotaoLimpar(inputId = "acervo-busca", btnId = "btn-limpar-busca") {
  document.getElementById(btnId).style.display = document.getElementById(inputId).value ? "" : "none";
}
function limparBusca(inputId = "acervo-busca", btnId = "btn-limpar-busca", filtrarFn = filtrarAcervo) {
  const input = document.getElementById(inputId);
  input.value = "";
  filtrarFn();
  atualizarBotaoLimpar(inputId, btnId);
  input.focus();
}

function escaparHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

// 🔒 O conteúdo das cifras é HTML vindo do banco (gravado por qualquer
// ministério). Antes de virar innerHTML ele passa por aqui: fica só a
// formatação de texto; scripts, eventos (onerror=...), links, imagens,
// iframes e formulários são removidos (XSS armazenado).
const TAGS_PERMITIDAS_CIFRA = [
  "p", "br", "span", "div", "strong", "b", "em", "i", "u", "s", "strike",
  "sub", "sup", "small", "mark", "font", "h1", "h2", "h3", "h4", "h5", "h6",
  "ul", "ol", "li", "pre", "code", "blockquote", "hr",
];
const ATRIBUTOS_PERMITIDOS_CIFRA = ["style", "class", "color", "face", "size", "align"];

function dompurifyDisponivel() {
  return typeof DOMPurify !== "undefined" && DOMPurify.isSupported;
}

function purificarCifra(html) {
  return DOMPurify.sanitize(String(html ?? ""), {
    ALLOWED_TAGS: TAGS_PERMITIDAS_CIFRA,
    ALLOWED_ATTR: ATRIBUTOS_PERMITIDOS_CIFRA,
    ALLOW_DATA_ATTR: false,
  });
}

// Para EXIBIR. Se o DOMPurify não carregou (CDN fora do ar), nunca
// interpreta o HTML: mostra só o texto, mantendo as quebras de linha.
function sanitizarCifra(html) {
  const texto = String(html ?? "");
  if (dompurifyDisponivel()) return purificarCifra(texto);
  const comQuebras = texto
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li)>/gi, "\n");
  // DOMParser cria um documento inerte: nada nele executa.
  const doc = new DOMParser().parseFromString(comQuebras, "text/html");
  return escaparHtml(doc.body.textContent || "").replace(/\n/g, "<br>");
}

// Para o EDITOR e para SALVAR. Sem DOMPurify, devolve como está em vez de
// degradar a cifra para texto puro (o que, salvo, apagaria a formatação).
// Seguro porque o TinyMCE não executa scripts do conteúdo, <textarea> não
// interpreta HTML e a exibição continua protegida por sanitizarCifra.
function sanitizarCifraSemPerda(html) {
  return dompurifyDisponivel() ? purificarCifra(html) : html;
}

function tomDaMusica(m) {
  return transporNota(m.tom_original || "", tonsPersonalizados[m.id] || 0);
}
