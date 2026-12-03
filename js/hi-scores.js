/* =========================================
   HI-SCORES — CONEXÃO COM SUPABASE
========================================= */

const HISCORES_SUPABASE_URL = "https://awoqcufqlsruqnmjobmq.supabase.co";

const HISCORES_SUPABASE_KEY = "sb_publishable_so1o1Qll9zQ1jEGUx33FEQ_wMDRKtiX";

const bancoHiScores = window.supabase.createClient(
  HISCORES_SUPABASE_URL,
  HISCORES_SUPABASE_KEY
);


/* =========================================
   HI-SCORES — FORMATAÇÃO
========================================= */

// 1250000 -> "1.250.000"
function formatarPontos(valor) {
  return Number(valor).toLocaleString("pt-BR");
}

// "2026-11-29" -> "29/11/2026"
function formatarDataHiScore(dataIso) {
  if (!dataIso) return "—";

  const [ano, mes, dia] = dataIso.split("-");
  return `${dia}/${mes}/${ano}`;
}



/* =========================================
   HI-SCORES — CARREGAR E LISTAR
========================================= */

async function carregarHiScores() {

  const corpoTabela = document.querySelector("#hiscores-corpo");

  const { data, error } = await bancoHiScores
    .from("hi_scores")
    .select("*")
    .order("jogo", { ascending: true })
    .order("hi_score", { ascending: false });

  if (error) {
    console.error("Erro ao carregar Hi-Scores:", error);
    corpoTabela.innerHTML =
      '<tr><td colspan="4">Erro ao carregar hi-scores.</td></tr>';
    return;
  }

  corpoTabela.innerHTML = "";

  if (data.length === 0) {
    corpoTabela.innerHTML =
      '<tr><td colspan="4">Nenhum hi-score cadastrado ainda.</td></tr>';
    return;
  }

  data.forEach(registro => {

    const linha = document.createElement("tr");


    // Células com textContent para evitar HTML indevido
    const adicionarCelula = (texto) => {
      const celula = document.createElement("td");
      celula.textContent = texto ?? "";
      linha.appendChild(celula);
    };

    adicionarCelula(registro.jogo);
    adicionarCelula(formatarPontos(registro.hi_score));
    adicionarCelula(formatarDataHiScore(registro.data));

        // Coluna Ações (somente para o administrador)
    const celulaAcoes = document.createElement("td");

    if (!botaoAdicionarHiScore.hidden) {

      const containerAcoes = document.createElement("div");
      containerAcoes.className = "backlog-acoes";

      // Botão excluir
      const botaoExcluir = document.createElement("button");
      botaoExcluir.type = "button";
      botaoExcluir.title = "Excluir hi-score";
      botaoExcluir.setAttribute("aria-label", `Excluir ${registro.jogo}`);
      botaoExcluir.innerHTML = '<i data-lucide="trash-2"></i>';

      botaoExcluir.addEventListener("click", () => {
        excluirHiScore(registro);
      });

      containerAcoes.appendChild(botaoExcluir);
      celulaAcoes.appendChild(containerAcoes);
    }

    linha.appendChild(celulaAcoes);

        corpoTabela.appendChild(linha);
  });

  if (window.lucide) {
    window.lucide.createIcons();
  }
}

// Carregar a lista ao abrir a página
carregarHiScores();



/* =========================================
   HI-SCORES — JANELA DE CADASTRO
========================================= */

const modalHiScore = document.querySelector("#modal-hiscore");
const botaoAdicionarHiScore = document.querySelector("#adicionar-hiscore");
const formularioHiScore = document.querySelector("#form-hiscore");

function abrirModalHiScore() {
  if (botaoAdicionarHiScore.hidden) return;

  modalHiScore.classList.add("aberto");
  modalHiScore.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";

  document.querySelector("#hiscore-jogo").focus();
}

function fecharModalHiScore() {
  modalHiScore.classList.remove("aberto");
  modalHiScore.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

botaoAdicionarHiScore.addEventListener("click", () => {
  formularioHiScore.reset();
  abrirModalHiScore();
});

document.querySelector("#fechar-modal-hiscore")

  .addEventListener("click", fecharModalHiScore);

document.querySelector("#cancelar-hiscore")
  .addEventListener("click", fecharModalHiScore);

// Fechar clicando fora da janela
modalHiScore.addEventListener("click", (evento) => {
  if (evento.target === modalHiScore) fecharModalHiScore();
});

// Fechar com ESC
document.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape" && modalHiScore.classList.contains("aberto")) {
    fecharModalHiScore();
  }
});


/* =========================================
   HI-SCORES — VERIFICAR AUTENTICAÇÃO
========================================= */

async function verificarAdministradorHiScores() {

  // Manter oculto até confirmar a sessão
  botaoAdicionarHiScore.hidden = true;

  const { data, error } = await bancoHiScores.auth.getUser();

  if (error || !data.user) {
    console.log("Hi-Scores: visitante não autenticado.");
    return;

  }

    console.log("Hi-Scores: usuário autenticado.");
  botaoAdicionarHiScore.hidden = false;

  // Recarregar a lista para mostrar os botões de ação
  await carregarHiScores();
}

verificarAdministradorHiScores();


/* =========================================
   HI-SCORES — CADASTRAR NO SUPABASE
========================================= */

formularioHiScore.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  // Confirmar autenticação antes de salvar
  const { data: usuario, error: erroLogin } =
    await bancoHiScores.auth.getUser();

  if (erroLogin || !usuario.user) {
    alert("É necessário estar autenticado para cadastrar hi-scores.");
    return;
  }

  // Capturar os campos do formulário
  const dadosHiScore = {
    jogo: document.querySelector("#hiscore-jogo").value.trim(),
    hi_score: Number(document.querySelector("#hiscore-pontos").value),
    data: document.querySelector("#hiscore-data").value
  };


  // Impedir cliques repetidos durante o salvamento
  const botaoSalvar = formularioHiScore.querySelector('button[type="submit"]');
  botaoSalvar.disabled = true;
  botaoSalvar.textContent = "Salvando...";

  try {
    const { data: salvos, error } = await bancoHiScores
      .from("hi_scores")
      .insert(dadosHiScore)
      .select("id");

    if (error) {
      console.error("Erro ao cadastrar hi-score:", error);
      alert("Não foi possível cadastrar o hi-score. Confira o Console.");
      return;
    }

    if (!salvos || salvos.length === 0) {
      alert("O hi-score não foi salvo. Verifique as permissões.");
      return;
    }

    // Limpar, fechar e atualizar a tabela
    formularioHiScore.reset();
    fecharModalHiScore();
    await carregarHiScores();

    alert("Hi-score cadastrado com sucesso!");

  } finally {
    botaoSalvar.disabled = false;
    botaoSalvar.textContent = "Salvar hi-score";

  }
});



/* =========================================
   HI-SCORES — EXCLUIR
========================================= */

async function excluirHiScore(registro) {

  // Verificar se o usuário está autenticado
  const { data, error: erroLogin } = await bancoHiScores.auth.getUser();

  if (erroLogin || !data.user) {
    alert("É necessário estar autenticado para excluir hi-scores.");
    return;
  }

  // Confirmar antes de excluir
  const confirmado = confirm(
    `Deseja realmente excluir o hi-score de "${registro.jogo}"?`
  );

  if (!confirmado) return;

  // Excluir do Supabase
  const { data: excluidos, error } = await bancoHiScores
    .from("hi_scores")
    .delete()
    .eq("id", registro.id)
    .select("id");

  if (error) {
    console.error("Erro ao excluir hi-score:", error);

    alert("Não foi possível excluir o hi-score.");
    return;
  }

  if (!excluidos || excluidos.length === 0) {
    alert("O hi-score não foi excluído. Verifique as permissões.");
    return;
  }

  // Atualizar a tabela
  await carregarHiScores();

  alert("Hi-score excluído com sucesso!");
}