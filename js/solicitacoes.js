// =========================================
// ✨ SOLICITAÇÕES DE MÚSICA (fila de aprovação)
// =========================================
async function carregarSolicitacoes() {
  if (!supabaseClient || !logado()) {
    solicitacoesGlobal = [];
    renderizarTabelaSolicitacoes();
    atualizarBadgeSolicitacoes();
    return;
  }
  const { data, error } = await supabaseClient
    .from("solicitacoes_musica")
    .select("*")
    .order("criado_em", { ascending: false });
  if (error) { mostrarToast("Erro ao carregar solicitações.", "erro"); return; }
  solicitacoesGlobal = data || [];
  renderizarTabelaSolicitacoes();
  atualizarBadgeSolicitacoes();
}

function atualizarBadgeSolicitacoes() {
  const badge = document.getElementById("badge-solicitacoes-pendentes");
  const qtd = solicitacoesGlobal.filter((s) => s.status === "pendente").length;
  badge.textContent = String(qtd);
  badge.style.display = ehAdmin && qtd > 0 ? "" : "none";
}

function statusBadgeHtml(status) {
  const rotulo = { pendente: "Pendente", aprovada: "Aprovado", rejeitada: "Rejeitado" }[status] || status;
  return `<span class="etiqueta etiqueta-${status}">${rotulo}</span>`;
}

function renderizarTabelaSolicitacoes() {
  const lista = document.getElementById("lista-solicitacoes");
  if (solicitacoesGlobal.length === 0) {
    lista.innerHTML = `<div class="vazio"><p>Nenhum pedido por aqui.</p><small>Quando um ministério enviar uma música, ela aparece nesta lista.</small></div>`;
    return;
  }
  // Pendentes primeiro: são os que esperam uma decisão.
  const ordenadas = solicitacoesGlobal.slice().sort((a, b) => (b.status === "pendente") - (a.status === "pendente"));
  const linhas = ordenadas.map((s) => {
    const ministerio = ministeriosGlobal.find((m) => m.id === s.ministerio_id);
    const tipo = s.tipo === "nova" ? "Música nova" : "Ajuste";
    return `<tr>
      <td class="col-titulo"><button class="celula-abrir" onclick="abrirRevisaoSolicitacao('${s.id}')">${escaparHtml(s.titulo || "Sem título")}</button>${s.observacao_admin ? `<small>“${escaparHtml(s.observacao_admin)}”</small>` : ""}</td>
      <td class="col-momento">${tipo}</td>
      <td class="col-autor">${escaparHtml(ministerio ? ministerio.nome : "Ministério removido")}</td>
      <td class="col-data">${formatarData(s.criado_em)}</td>
      <td class="col-situacao">${statusBadgeHtml(s.status)}</td>
    </tr>`;
  }).join("");
  lista.innerHTML = `<table class="tabela tabela-pedidos">
    <thead><tr><th>Música</th><th>Tipo</th><th>Ministério</th><th>Enviado em</th><th>Situação</th></tr></thead>
    <tbody>${linhas}</tbody>
  </table>`;
}

// Abre o modal de música em modo de revisão, pré-preenchido com o que o
// ministério enviou. O admin pode ajustar qualquer campo antes de decidir.
function abrirRevisaoSolicitacao(id) {
  if (!exigirAdmin()) return;
  const s = solicitacoesGlobal.find((x) => x.id === id);
  if (!s) return;
  idSolicitacaoRevisao = s.id;
  idEdicaoAtual = s.musica_id || null;
  document.getElementById("cad-titulo").value = s.titulo || "";
  document.getElementById("cad-autor").value = s.autor || "";
  document.getElementById("cad-tom").value = s.tom_original || "E";
  document.getElementById("cad-momento").value = s.momento_missa || "";
  let content = s.conteudo || "";
  if (content && !conteudoJaEhHtml(content)) {
    content = textoCifraParaHtml(content);
  }
  content = sanitizarCifraSemPerda(content);
  if (typeof tinymce !== "undefined" && tinymce.get("cad-conteudo")) {
    tinymce.get("cad-conteudo").setContent(content);
  } else {
    document.getElementById("cad-conteudo").value = content;
    carregarEditorTexto();
  }
  const ministerio = ministeriosGlobal.find((m) => m.id === s.ministerio_id);
  configurarModalMusica("admin-revisao", {
    tipo: s.tipo,
    ministerioNome: ministerio ? ministerio.nome : "-",
    criadoEm: s.criado_em,
  });
  const btnSalvar = document.getElementById("btn-salvar-musica");
  if (s.status !== "pendente") {
    document.getElementById("btn-salvar-musica-label").textContent =
      s.status === "aprovada" ? "Já aprovada" : "Já rejeitada";
    btnSalvar.disabled = true;
    document.getElementById("btn-rejeitar-solicitacao").style.display = "none";
    if (s.observacao_admin) document.getElementById("cad-observacao").value = s.observacao_admin;
  } else {
    btnSalvar.disabled = false;
  }
  document.getElementById("modal-cadastro-musica").style.display = "flex";
}

// Publica a solicitação (insere música nova ou atualiza a existente) e
// marca a solicitação como aprovada.
async function aprovarSolicitacao() {
  if (!exigirAdmin()) return;
  const s = solicitacoesGlobal.find((x) => x.id === idSolicitacaoRevisao);
  if (!s) return;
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
  const resMusica = s.tipo === "nova"
    ? await supabaseClient.from("musicas").insert([p])
    : await supabaseClient.from("musicas").update(p).eq("id", s.musica_id);
  if (resMusica.error) {
    esconderCarregando();
    return mostrarToast("Erro ao publicar música: " + resMusica.error.message, "erro");
  }
  const { error } = await supabaseClient
    .from("solicitacoes_musica")
    .update({ status: "aprovada", revisado_em: new Date().toISOString() })
    .eq("id", s.id);
  esconderCarregando();
  if (error) return mostrarToast("Música publicada, mas houve erro ao atualizar a solicitação: " + error.message, "erro");

  fecharModal("modal-cadastro-musica");
  mostrarToast("Solicitação aprovada e música publicada!", "sucesso");
  carregarAcervo();
  carregarSolicitacoes();
}

async function rejeitarSolicitacao() {
  if (!exigirAdmin()) return;
  const s = solicitacoesGlobal.find((x) => x.id === idSolicitacaoRevisao);
  if (!s) return;
  const observacao = document.getElementById("cad-observacao").value.trim();
  mostrarCarregando();
  const { error } = await supabaseClient
    .from("solicitacoes_musica")
    .update({ status: "rejeitada", observacao_admin: observacao || null, revisado_em: new Date().toISOString() })
    .eq("id", s.id);
  esconderCarregando();
  if (error) return mostrarToast("Erro ao rejeitar: " + error.message, "erro");
  fecharModal("modal-cadastro-musica");
  mostrarToast("Solicitação rejeitada.", "info");
  carregarSolicitacoes();
}
