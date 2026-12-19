// =========================================
// ✨ CONTROLE DE ACESSO (ADMIN / MINISTÉRIO)
// =========================================
// Quando o e-mail logado não está em `ministerios`, checa se há um
// pedido de acesso (auto-cadastro) em andamento pra dar uma mensagem
// mais precisa do que o genérico "fale com o administrador".
async function avisarStatusCadastro(email) {
  const { data } = await supabaseClient
    .from("solicitacoes_cadastro")
    .select("*")
    .ilike("email", email)
    .order("criado_em", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (data && data.status === "pendente") {
    mostrarToast("Seu cadastro está aguardando aprovação do administrador.", "info");
  } else if (data && data.status === "rejeitada") {
    mostrarToast(
      "Seu cadastro foi rejeitado." + (data.observacao_admin ? " Motivo: " + data.observacao_admin : ""),
      "erro",
    );
  } else {
    mostrarToast("Esta conta não está vinculada a nenhum ministério. Fale com o administrador.", "erro");
  }
}

// Depois de autenticar, descobre se o e-mail logado é o administrador
// ou está vinculado a um ministério (tabela `ministerios`).
async function resolverPapel(email) {
  ehAdmin = false;
  ehMinisterio = false;
  meuMinisterio = null;
  emailSessao = email || "";
  if (!email) return;
  if (email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    ehAdmin = true;
    return;
  }
  const { data, error } = await supabaseClient
    .from("ministerios")
    .select("*")
    .ilike("email", email)
    .maybeSingle();
  if (error) {
    // Falha de rede não é falta de permissão: mantém a sessão para a
    // pessoa só precisar recarregar quando a internet voltar.
    mostrarToast("Não deu para confirmar seu acesso. Verifique a internet e recarregue a página.", "erro", 6000);
    return;
  }
  if (data) {
    ehMinisterio = true;
    meuMinisterio = data;
  } else {
    emailSessao = "";
    await avisarStatusCadastro(email);
    await supabaseClient.auth.signOut();
  }
}

// Atualiza a interface conforme o papel do usuário logado.
function atualizarUIEditor() {
  document.body.classList.toggle("modo-logado", logado());
  document.body.classList.toggle("modo-admin", ehAdmin);
  document.getElementById("tela-bloqueio-acesso").style.display = logado() ? "none" : "";
  const nome = ehAdmin ? "Administrador" : meuMinisterio ? meuMinisterio.nome : "Conta";
  document.getElementById("profile-name").textContent = nome;
  document.getElementById("profile-role").textContent = ehAdmin
    ? "Você pode editar todo o acervo"
    : "Conectado como ministério";
  document.getElementById("profile-avatar").textContent =
    nome.replace(/^minist[ée]rio\s+(de\s+)?/i, "").charAt(0).toUpperCase();
  atualizarBadgeSolicitacoes();
}

// Clique no bloco de perfil: entra (se leitura) ou sai (se logado).

function abrirModalLogin() {
  // O formulário fica na própria tela de entrada, visível sempre que não há login.
  atualizarUIEditor();
  document.getElementById("login-email").focus();
}

async function entrar() {
  if (!supabaseClient) { mostrarToast("Sem conexão com o banco de dados. Recarregue a página.", "erro"); return; }
  const campoSenha = document.getElementById("login-senha");
  const email = document.getElementById("login-email").value.trim();
  const senha = campoSenha.value;
  if (!email || !senha) { mostrarToast("Digite e-mail e senha.", "erro"); return; }
  mostrarCarregando();
  const { error } = await supabaseClient.auth.signInWithPassword({ email, password: senha });
  if (error) {
    esconderCarregando();
    mostrarToast("E-mail ou senha incorretos.", "erro");
    return;
  }
  await resolverPapel(email);
  esconderCarregando();
  if (!logado()) return; // resolverPapel já mostrou o motivo
  campoSenha.value = "";
  atualizarUIEditor();
  carregarDadosAutenticados();
}

async function sair() {
  if (supabaseClient) await supabaseClient.auth.signOut();
  ehAdmin = false;
  ehMinisterio = false;
  meuMinisterio = null;
  emailSessao = "";
  limparCaches(); // num aparelho emprestado, nada fica para o próximo
  // Sem sessão o RLS não libera leitura nenhuma; limpa localmente em vez
  // de recarregar do banco.
  acervoGlobal = [];
  repertoriosGlobal = [];
  dicionarioGlobal = [];
  solicitacoesGlobal = [];
  ministeriosGlobal = [];
  cadastrosPendentesGlobal = [];
  acervoCarregado = false;
  repertoriosCarregados = false;
  repertorioSelecionadoId = null;
  atualizarUIEditor();
  mudarAmbiente("repertorios");
  mostrarToast("Você saiu do sistema.", "info");
}

// =========================================
// ✨ AUTO-CADASTRO DE MINISTÉRIO
// =========================================
function abrirModalCadastroMinisterio() {
  document.querySelectorAll("#modal-cadastro-ministerio input").forEach((el) => (el.value = ""));
  document.getElementById("modal-cadastro-ministerio").style.display = "flex";
}

// Cria a conta de login de verdade (auth.signUp funciona só com a chave
// anônima), mas ela só passa a funcionar no sistema depois que o admin
// aprovar o pedido em `solicitacoes_cadastro` — por isso desloga na hora.
async function cadastrarMinisterioSolicitacao() {
  if (!supabaseClient) { mostrarToast("Banco de dados não conectado.", "erro"); return; }
  const nomeMinisterio = document.getElementById("cadmin-nome-ministerio").value.trim();
  const responsavelNome = document.getElementById("cadmin-responsavel-nome").value.trim();
  const responsavelSobrenome = document.getElementById("cadmin-responsavel-sobrenome").value.trim();
  const email = document.getElementById("cadmin-email").value.trim();
  const senha = document.getElementById("cadmin-senha").value;

  if (!nomeMinisterio || !responsavelNome || !responsavelSobrenome || !email || !senha)
    return mostrarToast("Preencha todos os campos.", "erro");
  if (senha.length < 6)
    return mostrarToast("A senha precisa ter pelo menos 6 caracteres.", "erro");

  mostrarCarregando();
  const { error: erroCadastro } = await supabaseClient.auth.signUp({ email, password: senha });
  if (erroCadastro) {
    esconderCarregando();
    return mostrarToast("Erro ao criar conta: " + erroCadastro.message, "erro");
  }

  const { error: erroSolicitacao } = await supabaseClient.from("solicitacoes_cadastro").insert([{
    nome_ministerio: nomeMinisterio,
    responsavel_nome: responsavelNome,
    responsavel_sobrenome: responsavelSobrenome,
    email,
  }]);
  await supabaseClient.auth.signOut();
  esconderCarregando();

  if (erroSolicitacao) {
    const duplicado = erroSolicitacao.message.toLowerCase().includes("duplicate");
    return mostrarToast(
      duplicado
        ? "Já existe um cadastro pendente para este e-mail."
        : "Erro ao enviar cadastro: " + erroSolicitacao.message,
      "erro",
    );
  }

  fecharModal("modal-cadastro-ministerio");
  mostrarToast("Cadastro enviado! Aguarde a aprovação do administrador.", "sucesso");
}

// =========================================
// ✨ RECUPERAÇÃO DE SENHA
// =========================================
async function recuperarSenha() {
  if (!supabaseClient) { mostrarToast("Banco de dados não conectado.", "erro"); return; }
  const emailAtual = document.getElementById("login-email").value.trim();
  const email = prompt("Digite o e-mail cadastrado para receber o link de redefinição de senha:", emailAtual);
  if (!email) return;
  mostrarCarregando();
  await supabaseClient.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + window.location.pathname,
  });
  esconderCarregando();
  mostrarToast("Se esse e-mail estiver cadastrado, você vai receber um link para redefinir a senha.", "info");
}

function abrirModalNovaSenha() {
  document.getElementById("nova-senha-1").value = "";
  document.getElementById("nova-senha-2").value = "";
  document.getElementById("modal-nova-senha").style.display = "flex";
}

// Chamado depois que a pessoa clica no link do e-mail de recuperação:
// o Supabase já deixa uma sessão de "recovery" ativa, então só falta
// trocar a senha e seguir o mesmo caminho de um login normal.
async function confirmarNovaSenha() {
  const senha1 = document.getElementById("nova-senha-1").value;
  const senha2 = document.getElementById("nova-senha-2").value;
  if (senha1.length < 6) return mostrarToast("A senha precisa ter pelo menos 6 caracteres.", "erro");
  if (senha1 !== senha2) return mostrarToast("As senhas não coincidem.", "erro");

  mostrarCarregando();
  const { data, error } = await supabaseClient.auth.updateUser({ password: senha1 });
  esconderCarregando();
  if (error) return mostrarToast("Erro ao definir nova senha: " + error.message, "erro");

  fecharModal("modal-nova-senha");
  history.replaceState(null, "", window.location.pathname);
  mostrarToast("Senha atualizada! Você já está logado.", "sucesso");

  await resolverPapel(data.user.email);
  atualizarUIEditor();
  carregarDadosAutenticados();
}

// Recarrega todos os dados no contexto autenticado (permite gravar via
// RLS) — usado após login, troca de senha e restauração de sessão.
function carregarDadosAutenticados() {
  carregarMinisterios(); // primeiro: os nomes aparecem já na cópia local das listas
  carregarAcervo();
  carregarRepertorios();
  carregarDicionario();
  carregarSolicitacoes();
  if (ehAdmin) carregarCadastrosPendentes();
}

// Bloqueia ações de escrita quando não há ninguém logado (defesa extra;
// a regra que realmente protege os dados é o RLS no Supabase).
function exigirLogado() {
  if (logado()) return true;
  mostrarToast("Entre para fazer alterações.", "erro");
  abrirModalLogin();
  return false;
}

// Bloqueia ações exclusivas do administrador.
function exigirAdmin() {
  if (ehAdmin) return true;
  mostrarToast(logado() ? "Só o administrador pode fazer isso." : "Entre como administrador para fazer alterações.", "erro");
  if (!logado()) abrirModalLogin();
  return false;
}

// Restaura a sessão (admin ou ministério) caso já exista (ex.: recarregou a página).
async function verificarSessaoEditor() {
  // Se a rede travar, mostra o login mesmo assim.
  const limite = setTimeout(() => document.body.classList.remove("verificando-sessao"), 8000);
  try {
    if (!supabaseClient) return;
    const { data } = await supabaseClient.auth.getSession();
    if (data && data.session) await resolverPapel(data.session.user.email);
  } catch (e) {
    ehAdmin = false;
    ehMinisterio = false;
    meuMinisterio = null;
  } finally {
    clearTimeout(limite);
    atualizarUIEditor();
    document.body.classList.remove("verificando-sessao");
  }
  if (logado()) {
    carregarDadosAutenticados();
    abrirTelaDoEndereco();
  }
}

// =========================================
// ✨ MINISTÉRIOS
// =========================================
async function carregarMinisterios() {
  if (!supabaseClient) { ministeriosGlobal = []; return; }
  const copia = !ministeriosGlobal.length && lerCache("ministerios");
  if (copia) ministeriosGlobal = copia;
  const { data, error } = await supabaseClient.from("ministerios").select("*").order("nome");
  if (error) { if (!copia) mostrarToast("Erro ao carregar ministérios.", "erro"); return; }
  ministeriosGlobal = data || [];
  if (!gravarCache("ministerios", ministeriosGlobal) && copia) return; // nada mudou
  renderizarListaMinisterios();
  renderizarTabelaRepertorios();
  renderizarTabelaSolicitacoes();
}

function renderizarListaMinisterios() {
  const container = document.getElementById("lista-ministerios");
  if (!container) return;
  if (ministeriosGlobal.length === 0) {
    container.innerHTML = `<p class="texto-apoio">Nenhum ministério cadastrado ainda.</p>`;
    return;
  }
  container.innerHTML = ministeriosGlobal.map((m) => `
    <div class="item">
      <span class="item-textos"><strong>${escaparHtml(m.nome)}</strong><small>${escaparHtml(m.email)}</small></span>
      <button type="button" class="btn-icone btn-icone-perigo" onclick="removerMinisterio('${m.id}')" aria-label="Remover ${escaparHtml(m.nome)}"><i class="fa-solid fa-trash"></i></button>
    </div>`).join("");
}

// Usado tanto pelo "Adicionar" manual quanto por aprovar um auto-cadastro.
async function criarMinisterio(nome, email) {
  return supabaseClient.from("ministerios").insert([{ nome, email: email.toLowerCase() }]);
}

async function adicionarMinisterio() {
  if (!exigirAdmin()) return;
  const nome = document.getElementById("cfg-ministerio-nome").value.trim();
  const email = document.getElementById("cfg-ministerio-email").value.trim();
  if (!nome || !email) return mostrarToast("Preencha nome e e-mail do ministério.", "erro");
  mostrarCarregando();
  const { error } = await criarMinisterio(nome, email);
  esconderCarregando();
  if (error) return mostrarToast("Erro ao adicionar ministério: " + error.message, "erro");
  document.getElementById("cfg-ministerio-nome").value = "";
  document.getElementById("cfg-ministerio-email").value = "";
  mostrarToast("Ministério cadastrado!", "sucesso");
  carregarMinisterios();
}

async function removerMinisterio(id) {
  if (!exigirAdmin()) return;
  if (!confirm("Remover este ministério? Os repertórios dele viram \"Geral\" e o histórico de solicitações dele é apagado.")) return;
  mostrarCarregando();
  const { error } = await supabaseClient.from("ministerios").delete().eq("id", id);
  esconderCarregando();
  if (error) return mostrarToast("Erro ao remover: " + error.message, "erro");
  mostrarToast("Ministério removido.", "sucesso");
  carregarMinisterios();
}

// =========================================
// ✨ CADASTROS PENDENTES (auto-cadastro de ministério)
// =========================================
async function carregarCadastrosPendentes() {
  if (!supabaseClient || !ehAdmin) { cadastrosPendentesGlobal = []; atualizarBadgeCadastros(); return; }
  const { data, error } = await supabaseClient
    .from("solicitacoes_cadastro")
    .select("*")
    .eq("status", "pendente")
    .order("criado_em");
  if (error) { mostrarToast("Erro ao carregar cadastros pendentes.", "erro"); return; }
  cadastrosPendentesGlobal = data || [];
  renderizarListaCadastrosPendentes();
  atualizarBadgeCadastros();
}

function atualizarBadgeCadastros() {
  const badge = document.getElementById("badge-cadastros-pendentes");
  const qtd = cadastrosPendentesGlobal.length;
  badge.textContent = String(qtd);
  badge.style.display = ehAdmin && qtd > 0 ? "" : "none";
}

function renderizarListaCadastrosPendentes() {
  const grupo = document.getElementById("grupo-cadastros-pendentes");
  const container = document.getElementById("lista-cadastros-pendentes");
  if (!container || !grupo) return;
  grupo.style.display = cadastrosPendentesGlobal.length > 0 ? "block" : "none";
  container.innerHTML = cadastrosPendentesGlobal.map((c) => `
    <div class="item">
      <span class="item-textos">
        <strong>${escaparHtml(c.nome_ministerio)}</strong>
        <small>${escaparHtml(c.responsavel_nome)} ${escaparHtml(c.responsavel_sobrenome)}, em ${formatarData(c.criado_em)}<br>${escaparHtml(c.email)}</small>
      </span>
      <button type="button" class="btn btn-principal" onclick="aprovarCadastro('${c.id}')">Aprovar</button>
      <button type="button" class="btn" onclick="rejeitarCadastro('${c.id}')">Rejeitar</button>
    </div>`).join("");
}

async function aprovarCadastro(id) {
  if (!exigirAdmin()) return;
  const c = cadastrosPendentesGlobal.find((x) => x.id === id);
  if (!c) return;
  const nome = prompt("Nome do ministério (pode ajustar antes de aprovar):", c.nome_ministerio);
  if (!nome) return;
  mostrarCarregando();
  const { error: erroMinisterio } = await criarMinisterio(nome, c.email);
  if (erroMinisterio) {
    esconderCarregando();
    return mostrarToast("Erro ao criar ministério: " + erroMinisterio.message, "erro");
  }
  const { error } = await supabaseClient
    .from("solicitacoes_cadastro")
    .update({ status: "aprovada", revisado_em: new Date().toISOString() })
    .eq("id", id);
  esconderCarregando();
  if (error) return mostrarToast("Ministério criado, mas houve erro ao atualizar o pedido: " + error.message, "erro");
  mostrarToast("Cadastro aprovado!", "sucesso");
  carregarCadastrosPendentes();
  carregarMinisterios();
}

async function rejeitarCadastro(id) {
  if (!exigirAdmin()) return;
  const observacao = prompt("Motivo da rejeição (opcional):", "");
  if (observacao === null) return;
  mostrarCarregando();
  const { error } = await supabaseClient
    .from("solicitacoes_cadastro")
    .update({ status: "rejeitada", observacao_admin: observacao || null, revisado_em: new Date().toISOString() })
    .eq("id", id);
  esconderCarregando();
  if (error) return mostrarToast("Erro ao rejeitar: " + error.message, "erro");
  mostrarToast("Cadastro rejeitado.", "info");
  carregarCadastrosPendentes();
}
