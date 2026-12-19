// ✨ Ao colar uma cifra que já traz uma linha "Tom: G" (formato comum de
// cifras copiadas de outros lugares), detecta e pré-seleciona o campo Tom
// automaticamente — só não sobrescreve se o usuário já escolheu o tom à mão.
const FLAT_PARA_SUSTENIDO = { C: "B", D: "C#", E: "D#", F: "E", G: "F#", A: "G#", B: "A#" };
function detectarTomAutomatico(texto) {
  if (cadTomTocadoManualmente || !texto) return;
  const m = texto.match(/\bTom\s*:\s*([A-G])\s*(#|b)?/i);
  if (!m) return;
  let tom = m[1].toUpperCase();
  if (m[2] === "b") tom = FLAT_PARA_SUSTENIDO[tom];
  else if (m[2] === "#") tom += "#";
  const select = document.getElementById("cad-tom");
  if ([...select.options].some((o) => o.value === tom)) {
    select.value = tom;
  }
}

// ✨ TinyMCE só é baixado/inicializado quando o modal de música é aberto
// pela 1ª vez (economiza ~1MB de JS/CSS no carregamento da página para
// quem só está lendo cifras). Enquanto não carrega, o `<textarea>` comum
// por trás do editor guarda o conteúdo normalmente (ver `tinymce.get`
// checado em toda leitura/escrita de `cad-conteudo`) e o TinyMCE lê esse
// valor como conteúdo inicial assim que termina de inicializar.
// ✨ Pincel de Formatação — mesmo comportamento do Word: seleciona um
// trecho já formatado, clica no pincel (um clique = usar uma vez; duplo
// clique = manter ativo pra aplicar em vários trechos até apertar Esc ou
// clicar de novo) e depois seleciona o trecho que deve receber a mesma
// formatação (negrito/itálico/sublinhado/tachado, cor do texto, cor de
// fundo, fonte, tamanho de fonte e alinhamento do parágrafo).
function configurarPincelDeFormatacao(editor) {
  const FORMATOS_INLINE = ["bold", "italic", "underline", "strikethrough"];
  const ALINHAMENTOS = ["alignleft", "aligncenter", "alignright", "alignjustify"];
  let formatoCopiado = null;
  let pincelAtivo = false;
  let pincelFixo = false;
  let ultimoCliqueEm = 0;

  function desativarPincel() {
    pincelAtivo = false;
    pincelFixo = false;
    editor.getBody().style.cursor = "";
  }

  function capturarFormato() {
    const node = editor.selection.getNode();
    const estilo = window.getComputedStyle(node);
    const formato = {
      fontFamily: estilo.fontFamily,
      fontSize: estilo.fontSize,
      color: estilo.color,
      backgroundColor: estilo.backgroundColor,
      alinhamento: ALINHAMENTOS.find((a) => editor.formatter.match(a)) || null,
    };
    FORMATOS_INLINE.forEach((f) => (formato[f] = editor.formatter.match(f)));
    return formato;
  }

  function aplicarFormato(formato) {
    if (!formato) return;
    editor.undoManager.transact(() => {
      FORMATOS_INLINE.forEach((f) => {
        const ativo = editor.formatter.match(f);
        if (formato[f] && !ativo) editor.formatter.apply(f);
        else if (!formato[f] && ativo) editor.formatter.remove(f);
      });
      editor.formatter.apply("forecolor", { value: formato.color });
      if (formato.backgroundColor && formato.backgroundColor !== "rgba(0, 0, 0, 0)" && formato.backgroundColor !== "transparent") {
        editor.formatter.apply("hilitecolor", { value: formato.backgroundColor });
      }
      editor.formatter.apply("fontname", { value: formato.fontFamily });
      editor.formatter.apply("fontsize", { value: formato.fontSize });
      if (formato.alinhamento) editor.formatter.apply(formato.alinhamento);
    });
  }

  editor.ui.registry.addToggleButton("pincelformatacao", {
    icon: "paste",
    tooltip: "Pincel de Formatação (clique: usar 1 vez · duplo clique: manter ativo)",
    onAction: () => {
      const agora = Date.now();
      const duploClique = agora - ultimoCliqueEm < 400;
      ultimoCliqueEm = agora;

      if (pincelAtivo) {
        if (duploClique) {
          pincelFixo = true;
          return;
        }
        desativarPincel();
        return;
      }
      if (editor.selection.isCollapsed()) {
        mostrarToast("Selecione um trecho da cifra para copiar a formatação.", "erro");
        return;
      }
      formatoCopiado = capturarFormato();
      pincelAtivo = true;
      editor.getBody().style.cursor = "copy";
    },
    onSetup: (api) => {
      const aoMudar = () => api.setActive(pincelAtivo);
      editor.on("NodeChange", aoMudar);
      return () => editor.off("NodeChange", aoMudar);
    },
  });

  editor.on("mouseup", () => {
    if (!pincelAtivo || editor.selection.isCollapsed()) return;
    aplicarFormato(formatoCopiado);
    if (!pincelFixo) desativarPincel();
  });

  editor.on("keydown", (e) => {
    if (pincelAtivo && e.key === "Escape") desativarPincel();
  });
}

// ✨ Alguns sites de cifra injetam um "watermark" no texto que vai para a
// área de transferência (proteção anticópia): cada linha de acorde perde
// seu último acorde (às vezes com lixo extra grudado, tipo "B )") e, logo
// depois, aparece uma linha só com `">resto` + a MESMA linha anterior
// repetida. Isso já vem pronto no clipboard (dá pra confirmar colando no
// Bloco de Notas) — não é HTML mal interpretado.
// Quando acha a marca seguida da duplicata exata, remove as duas e
// devolve o conteúdo recuperado ao fim da linha de acordes anterior (só
// age nesse caso exato, pra nunca arriscar apagar uma repetição de letra
// genuína, tipo refrão). Quando a marca aparece mas a duplicata não bate
// logo em seguida (o site às vezes intercala com outro trecho no meio),
// não arrisca apagar nada ao redor — só troca `">resto` por `resto`, pra
// nunca deixar o `">` literal visível na cifra.
function limparArtefatosDeColagem(texto) {
  const linhas = texto.split("\n");
  const resultado = [];
  let idxUltimaNaoVazia = -1;
  let idxPenultimaNaoVazia = -1;

  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i];
    const artefato = linha.trim().match(/^">(.+)$/);

    if (artefato) {
      const resto = artefato[1].trim();
      let j = i + 1;
      while (j < linhas.length && linhas[j].trim() === "") j++;
      const duplicaUltima =
        idxUltimaNaoVazia !== -1 &&
        j < linhas.length &&
        linhas[j].trim() === resultado[idxUltimaNaoVazia].trim();

      if (duplicaUltima) {
        if (idxPenultimaNaoVazia !== -1) {
          resultado[idxPenultimaNaoVazia] += "  " + resto;
        } else {
          // Não há linha de acordes anterior pra anexar (ex.: a marca é a
          // 1ª linha não-vazia do texto colado) — cria uma nova linha só
          // com o conteúdo recuperado, em vez de descartá-lo em silêncio.
          resultado.splice(idxUltimaNaoVazia, 0, resto);
          idxPenultimaNaoVazia = idxUltimaNaoVazia;
          idxUltimaNaoVazia += 1;
        }
        i = j; // pula a marca, as linhas em branco e a linha duplicada
        continue;
      }

      // Marca sem duplicata reconhecível logo depois: mantém o resto da
      // linha (sem o `">`) em vez de arriscar apagar algo ao redor.
      if (resto !== "") {
        resultado.push(resto);
        idxPenultimaNaoVazia = idxUltimaNaoVazia;
        idxUltimaNaoVazia = resultado.length - 1;
      }
      continue;
    }

    resultado.push(linha);
    if (linha.trim() !== "") {
      idxPenultimaNaoVazia = idxUltimaNaoVazia;
      idxUltimaNaoVazia = resultado.length - 1;
    }
  }

  return resultado.join("\n");
}

// ✨ Converte texto puro de cifra em HTML seguro para o TinyMCE: 1 <p> por
// linha, escapando &, < e >. Sem isso, anotações com "<" ou ">" (tablatura,
// bends, etc.) viram tags quebradas quando o TinyMCE lê o HTML — apagando
// trechos e deixando sobras como `">` no texto (ver uso abaixo).
function textoCifraParaHtml(texto) {
  return limparArtefatosDeColagem((texto || "").replace(/\r\n?/g, "\n"))
    .split("\n")
    .map((linha) => {
      const escapada = linha
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/ {2,}/g, (run) => "\u00A0".repeat(run.length));
      return `<p>${escapada || "&nbsp;"}</p>`;
    })
    .join("");
}
// Reconhece HTML que este app mesmo gerou, testando se o bloco raiz é uma
// das tags que o TinyMCE pode produzir (p, listas, títulos, tabela...), em
// vez de "existe uma tag em qualquer lugar do texto" — essa checagem mais
// ampla dá falso positivo com texto puro que só contenha "<algo...>" no meio.
function conteudoJaEhHtml(texto) {
  return /^\s*<(p|ul|ol|li|h[1-6]|div|table|blockquote)[\s>]/i.test(texto || "");
}

let _editorTextoCarregando = null;
function carregarEditorTexto() {
  if (typeof tinymce !== "undefined" && tinymce.get("cad-conteudo")) return Promise.resolve();
  if (_editorTextoCarregando) return _editorTextoCarregando;
  _editorTextoCarregando = new Promise((resolve) => {
    const iniciar = () => {
      // ✨ Fecha a "janela de corrida": entre o modal abrir e o TinyMCE
      // terminar de carregar (script do CDN), um paste nativo cai direto e
      // sem escapar no <textarea> de baixo (ver listener de fallback logo
      // depois desta função). O TinyMCE, ao inicializar, lê esse `.value`
      // como HTML — então, se sobrou texto puro não-escapado aqui, ele
      // corrompe o parser. Sanitiza antes de entregar pro tinymce.init.
      const campo = document.getElementById("cad-conteudo");
      if (campo && campo.value && !conteudoJaEhHtml(campo.value)) {
        campo.value = textoCifraParaHtml(campo.value);
      }
      tinymce.init({
        selector: "#cad-conteudo",
        plugins:
          "lists link preview searchreplace visualblocks code fullscreen table help wordcount",
        toolbar:
          "undo redo | formatselect | fontfamily fontsize lineheight | " +
          "bold italic underline | alignleft aligncenter " +
          "alignright alignjustify | outdent indent | " +
          "numlist bullist | forecolor backcolor | pincelformatacao | removeformat | code | help",
        menubar: false,
        height: 600,
        paste_as_text: true,
        paste_block_drop: false,
        smart_paste: false,
        lineheight_formats: '1 1.1 1.2 1.3 1.4 1.5 1.6 1.8 2 2.5 3',
        // Mesma fonte do visor: o alinhamento visto aqui é o que aparece ao tocar.
        font_css: "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Mono:wght@400..800&display=swap",
        content_style:
          "body { margin: 0; padding: 16px; box-sizing: border-box; font-family: 'Atkinson Hyperlegible Mono', Consolas, Menlo, 'Courier New', monospace; font-size: 16px; line-height: 1.5; white-space: pre-wrap; } " +
          "p, div, h1, h2, h3, h4, h5, h6, li { margin: 0; }",
        setup: (editor) => {
          // COLAR: sites/editores costumam entregar HTML cheio de <span> com
          // "mso-*", fontes/cores herdadas e espacos que o parser de HTML do
          // navegador colapsa - destruindo o alinhamento acorde+letra. Em vez
          // de deixar o TinyMCE interpretar esse HTML, pegamos sempre o texto
          // puro do clipboard e montamos o HTML nos mesmos, via
          // textoCifraParaHtml (mesmo formato usado ao carregar a cifra -
          // ver conteudoJaEhHtml/textoCifraParaHtml acima).
          editor.on("paste", (e) => {
            const clipboard = e.clipboardData || window.clipboardData;
            if (!clipboard) return; // sem clipboardData: deixa o comportamento padrao (paste_as_text) agir
            const texto = clipboard.getData("text/plain");
            if (texto === "" || texto == null) return;
            e.preventDefault();
            editor.insertContent(textoCifraParaHtml(texto));
            setTimeout(() => detectarTomAutomatico(editor.getContent({ format: "text" })), 50);
          });

          configurarPincelDeFormatacao(editor);
        },
        init_instance_callback: () => resolve(),
      });
    };
    if (typeof tinymce !== "undefined") {
      iniciar();
    } else {
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/tinymce/6.8.3/tinymce.min.js";
      script.referrerPolicy = "origin";
      script.onload = iniciar;
      document.head.appendChild(script);
    }
  });
  return _editorTextoCarregando;
}

// Fallback: enquanto o TinyMCE não carregou, o <textarea> comum recebe o paste direto.
document.getElementById("cad-conteudo").addEventListener("paste", () => {
  setTimeout(() => detectarTomAutomatico(document.getElementById("cad-conteudo").value), 50);
});
