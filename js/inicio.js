// =========================================================
// INÍCIO: conecta, restaura a sessão e as preferências
// =========================================================
window.onload = () => {
  const url = "https://azscmfqhqarpudwjcgky.supabase.co";
  const key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF6c2NtZnFocWFycHVkd2pjZ2t5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEwMTg3MDcsImV4cCI6MjA5NjU5NDcwN30.uZdkWQ0hONUfU9gjadxRh8nCWboVX-lseoF2CLBn9_4";

  restaurarPreferencias();
  aplicarTempoLiturgico();
  atualizarBotoesTelaCheia();
  atualizarBotaoAutoScroll();
  renderizarTabelaRepertorios();

  conectarSupabase(url, key);
  verificarSessaoEditor();
};

function restaurarPreferencias() {
  const ler = (chave) => localStorage.getItem("gerecifras_" + chave);

  document.getElementById("cfg-show-fret-numbers").checked = ler("show_fret_numbers") !== "0";
  document.getElementById("cfg-start-fret").value = ler("start_fret") || "1";
  document.getElementById("cfg-show-finger-numbers").checked = ler("show_finger_numbers") === "1";

  definirInstrumento(instrumentoAtual);
  definirModoEscuro(ler("dark_visor") === "1");
  qtdColunas = Number(ler("colunas")) || 0;

  // Quem já escolheu um tamanho de letra continua com ele; sem escolha, ajuste automático.
  const tamanho = parseInt(ler("fonte_tamanho") || "");
  ajusteAutomatico = isNaN(tamanho);
  if (!ajusteAutomatico) tamanhoFonteAtual = tamanho;

  // Tom que a pessoa deixou em cada música
  try {
    tonsPersonalizados = JSON.parse(ler("tons_musicas") || "{}");
  } catch (e) {
    tonsPersonalizados = {};
  }
}

function salvarConfiguracao() {
  const marcado = (id) => (document.getElementById(id).checked ? "1" : "0");
  localStorage.setItem("gerecifras_show_fret_numbers", marcado("cfg-show-fret-numbers"));
  localStorage.setItem("gerecifras_show_finger_numbers", marcado("cfg-show-finger-numbers"));
  localStorage.setItem("gerecifras_start_fret", document.getElementById("cfg-start-fret").value || "1");
  definirInstrumento(document.getElementById("cfg-instrumento").value);
  fecharModal("modal-config");
  mostrarToast("Configurações salvas.", "sucesso");
}

// Instrumento dos diagramas que aparecem ao tocar num acorde
function definirInstrumento(inst) {
  instrumentoAtual = inst === "teclado" ? "teclado" : "violao";
  localStorage.setItem("gerecifras_instrumento", instrumentoAtual);
  document.getElementById("cfg-instrumento").value = instrumentoAtual;
  marcarSegmento("seg-instrumento", instrumentoAtual);
  marcarSegmento("seg-instrumento-dic", instrumentoAtual);
  renderizarTabelaDicionario();
  listarAcordesDaMusica();
}
