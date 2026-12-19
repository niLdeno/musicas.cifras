// =========================================================
// NAVEGAÇÃO: conexão, telas, menus, janelas, tema e tela cheia
// =========================================================

function conectarSupabase(url, key) {
  try {
    supabaseClient = supabase.createClient(url, key);
    // O link de recuperação de senha abre o app com um token de
    // "recovery" na URL; o cliente v2 detecta sozinho (detectSessionInUrl)
    // e dispara este evento.
    supabaseClient.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") abrirModalNovaSenha();
    });
    // Acervo/repertórios/dicionário só carregam depois de confirmar login
    // (veja verificarSessaoEditor/entrar/confirmarNovaSenha) — sem conta
    // aprovada, o RLS não libera leitura nenhuma mesmo.
  } catch (error) {
    mostrarToast("Sem conexão com o banco de dados. Verifique a internet e recarregue a página.", "erro", 6000);
  }
}

// === TELAS ===
const TELAS = ["repertorios", "acervo", "minhas-musicas", "dicionario", "solicitacoes"];

// Nome de cada tela no endereço (#musicas): recarregar a página volta para ela.
const ENDERECOS = {
  repertorios: "repertorios", acervo: "musicas", "minhas-musicas": "minhas", dicionario: "acordes", solicitacoes: "pedidos",
};
const rolagemPorTela = {}; // cada aba volta para onde a pessoa estava

function mudarAmbiente(ambiente) {
  const mesmaTela = ambiente === ambienteAtual;
  // Tocar na aba em que já se está volta do detalhe para a lista (celular) e sobe ao topo.
  if (mesmaTela) fecharDetalheRepertorio();
  else rolagemPorTela[ambienteAtual] = window.scrollY;
  ambienteAtual = ambiente;
  TELAS.forEach((t) => {
    const ativa = t === ambiente;
    document.getElementById(`tela-${t}`).style.display = ativa ? "" : "none";
    const aba = document.getElementById(`nav-${t}`);
    aba.classList.toggle("aba-ativa", ativa);
    if (ativa) aba.setAttribute("aria-current", "page");
    else aba.removeAttribute("aria-current");
  });
  atualizarTelaAtual();
  // replaceState: trocar de aba não enche o botão "voltar" do aparelho.
  history.replaceState(history.state, "", "#" + ENDERECOS[ambiente]);
  window.scrollTo({ top: mesmaTela ? 0 : rolagemPorTela[ambiente] || 0, behavior: "auto" });
}

// Abre a tela que está no endereço (depois do login). Endereços que não são
// de tela (ex.: o token do link de nova senha) são ignorados.
function abrirTelaDoEndereco() {
  const nome = location.hash.slice(1);
  const ambiente = Object.keys(ENDERECOS).find((a) => ENDERECOS[a] === nome);
  if (!ambiente || (ambiente === "solicitacoes" && !ehAdmin)) return;
  mudarAmbiente(ambiente);
}

// Redesenha a lista da tela aberta (ex.: o tom mudou enquanto tocava).
function atualizarTelaAtual() {
  if (ambienteAtual === "repertorios") renderizarTabelaRepertorios();
  else if (ambienteAtual === "minhas-musicas") filtrarMinhasMusicas();
  else if (ambienteAtual === "dicionario" && dicionarioDesatualizado) renderizarTabelaDicionario();
  else if (ambienteAtual === "acervo" && acervoCarregado) {
    renderizarChipsMomento();
    filtrarAcervo();
  }
}

// O cabeçalho da tabela gruda logo abaixo da barra de busca: mede a altura
// real da barra (muda com o índice A–Z e com a largura da tela).
if ("ResizeObserver" in window) {
  const medirBarra = new ResizeObserver((itens) => itens.forEach(({ target }) => {
    if (target.offsetHeight) target.closest(".tela").style.setProperty("--altura-ferramentas", `${target.offsetHeight}px`);
  }));
  document.querySelectorAll(".ferramentas-fixas").forEach((barra) => medirBarra.observe(barra));
}

// === MENUS SUSPENSOS ===
// O menu é sempre o elemento logo depois do botão que o abre.
function toggleDropdown(event) {
  event.stopPropagation();
  const btn = event.currentTarget;
  const menu = btn.nextElementSibling;
  const abrir = !menu.classList.contains("aberto");
  closeAllMenus();
  if (!abrir) return;
  menu.classList.add("aberto");
  menu.classList.remove("para-cima");
  btn.setAttribute("aria-expanded", "true");
  // Sem espaço embaixo (fim da lista, barra do celular): abre para cima.
  if (menu.getBoundingClientRect().bottom > window.innerHeight - 76) menu.classList.add("para-cima");
}

function alternarMenuConta(event) {
  toggleDropdown(event);
}

function closeAllMenus() {
  document.querySelectorAll(".menu.aberto").forEach((m) => {
    m.classList.remove("aberto");
    m.previousElementSibling.setAttribute("aria-expanded", "false");
  });
}
document.addEventListener("click", closeAllMenus);

// === JANELAS ===
function fecharModal(id) {
  document.getElementById(id).style.display = "none";
}

function modaisAbertos() {
  return [...document.querySelectorAll(".modal-overlay")].filter((m) => m.style.display === "flex");
}

// Clicar fora ou apertar Esc fecha a janela — menos as que têm trabalho
// digitado (data-protegido), para um toque errado não jogar tudo fora.
document.addEventListener("click", function (e) {
  if (e.target.classList.contains("modal-overlay") && !("protegido" in e.target.dataset)) {
    e.target.style.display = "none";
  }
});

function abrirModalConfig() {
  if (ehAdmin) {
    renderizarListaMinisterios();
    renderizarListaCadastrosPendentes();
    const corte = obterCorteManualAdmin();
    document.getElementById("cfg-corte-manual-admin").value = corte ? paraDatetimeLocal(corte) : "";
    document.getElementById("lista-diagnostico-origem").innerHTML = "";
  }
  document.getElementById("modal-config").style.display = "flex";
}

// === COR DO TEMPO LITÚRGICO ===
function aplicarTempoLiturgico() {
  const hoje = diaLiturgico(new Date());
  document.body.dataset.cor = hoje.cor;
  document.getElementById("dia-liturgico").textContent = hoje.nome;
}

// === FUNDO CLARO / ESCURO ===
function definirModoEscuro(escuro) {
  document.body.classList.toggle("dark-mode", escuro);
  localStorage.setItem("gerecifras_dark_visor", escuro ? "1" : "0");
  document.getElementById("btn-dark-sidebar").innerHTML = escuro
    ? '<i class="fa-solid fa-sun"></i> Fundo claro'
    : '<i class="fa-solid fa-moon"></i> Fundo escuro';
  document.getElementById("meta-theme-color").content = escuro ? "#000000" : "#ffffff";
  marcarSegmento("seg-fundo", escuro ? "escuro" : "claro");
}

function toggleDarkSystem() {
  definirModoEscuro(!document.body.classList.contains("dark-mode"));
}

// Marca a opção escolhida num controle segmentado.
function marcarSegmento(id, valor) {
  document.querySelectorAll(`#${id} button`).forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.valor === String(valor)));
  });
}

// === TELA CHEIA ===
function emTelaCheia() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}

function toggleFullScreen() {
  const raiz = document.documentElement;
  if (emTelaCheia()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else (raiz.requestFullscreen || raiz.webkitRequestFullscreen).call(raiz);
}

function atualizarBotoesTelaCheia() {
  const raiz = document.documentElement;
  const suporta = !!(raiz.requestFullscreen || raiz.webkitRequestFullscreen); // iPhone não tem
  ["btn-fullscreen", "btn-fullscreen-visor"].forEach((id) => {
    const btn = document.getElementById(id);
    btn.style.display = suporta ? "" : "none";
    btn.innerHTML = emTelaCheia()
      ? '<i class="fa-solid fa-compress"></i> Sair da tela cheia'
      : '<i class="fa-solid fa-expand"></i> Tela cheia';
  });
}
["fullscreenchange", "webkitfullscreenchange"].forEach((ev) =>
  document.addEventListener(ev, atualizarBotoesTelaCheia));

// === ATALHOS DE TECLADO E PEDAIS BLUETOOTH ===
// Um único ponto de entrada: dois ouvintes para a mesma tecla fariam a
// música pular de duas em duas.
document.addEventListener("keydown", function (e) {
  const abertos = modaisAbertos();
  if (e.key === "Escape" && abertos.length) {
    const ultimo = abertos[abertos.length - 1];
    if (!("protegido" in ultimo.dataset)) ultimo.style.display = "none";
    return;
  }
  if (abertos.length || e.ctrlKey || e.metaKey || e.altKey) return;

  const t = e.target;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return;

  if (document.body.classList.contains("tocando")) return atalhosDoVisor(e);

  if (e.key === "Escape") return closeAllMenus();
  if (e.key === "/" && logado()) {
    const alvo = { "minhas-musicas": "minhas-busca", dicionario: "dic-busca" }[ambienteAtual] || "acervo-busca";
    if (ambienteAtual === "repertorios" || ambienteAtual === "solicitacoes") mudarAmbiente("acervo");
    e.preventDefault();
    const campo = document.getElementById(alvo);
    campo.focus();
    campo.select();
  }
});

function atalhosDoVisor(e) {
  // Quem navega por Tab ainda aciona o botão focado com Espaço.
  if (e.key === " " && e.target.matches("button:focus-visible")) return;
  const acoes = {
    ArrowRight: () => navegarRepertorio(1),
    ArrowLeft: () => navegarRepertorio(-1),
    ArrowDown: () => paginarVisor(1),
    PageDown: () => paginarVisor(1),
    ArrowUp: () => paginarVisor(-1),
    PageUp: () => paginarVisor(-1),
    "+": () => alterarTom(1),
    "=": () => alterarTom(1),
    "-": () => alterarTom(-1),
    " ": () => toggleAutoScroll(),
    Escape: () => fecharCamadaDoVisor() || fecharVisor(),
  };
  if (!acoes[e.key]) return;
  e.preventDefault();
  acoes[e.key]();
}
