/* =========================================
   FRANKENSTEIN GAMER — DESAFIOS
   CONEXÃO COM SUPABASE
========================================= */

const DESAFIOS_SUPABASE_URL =
  "https://awoqcufqlsruqnmjobmq.supabase.co";

const DESAFIOS_SUPABASE_KEY =
  "sb_publishable_so1o1Qll9zQ1jEGUx33FEQ_wMDRKtiX";

const bancoDesafios = window.supabase.createClient(
  DESAFIOS_SUPABASE_URL,
  DESAFIOS_SUPABASE_KEY
);

console.log("Módulo Desafios conectado ao Supabase!");
// =========================================
// VERIFICAR ADMINISTRADOR
// =========================================

const ID_ADMINISTRADOR = "0dc6a9a3-14e3-4e28-be5b-eb6d21500806";

let administradorDesafios = false;

async function verificarAdministradorDesafios() {
    const { data, error } = await bancoDesafios.auth.getUser();

    administradorDesafios =
        !error && data.user?.id === ID_ADMINISTRADOR;

    document.getElementById("adicionar-desafio").hidden =
        !administradorDesafios;

    document.getElementById("adicionar-jogo-desafio").hidden =
        !administradorDesafios;
}

// =========================================
// CARREGAR DESAFIOS
// =========================================

async function carregarDesafios() {
  const { data, error } = await bancoDesafios
    .from("desafios")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Erro ao carregar desafios:", error);
    return;
  }

    const { data: jogosDesafios, error: erroJogos } = await bancoDesafios
    .from("desafio_jogos")
    .select("desafio_id, jogo_id");

  if (erroJogos) {
    console.error("Erro ao carregar jogos dos desafios:", erroJogos);
    return;
  }

  renderizarDesafios(data, jogosDesafios);
}

// =========================================
// CARREGAR JOGOS DO CADASTRO PRINCIPAL
// =========================================

async function carregarJogosExistentes() {
  const seletor = document.getElementById("jogo-existente");

  const { data, error } = await bancoDesafios
    .from("jogos")
    .select("id, nome, plataforma")
    .order("nome", { ascending: true });

  if (error) {
    console.error("Erro ao carregar jogos existentes:", error);
    return;
  }

  seletor.innerHTML = '<option value="">Selecione um jogo...</option>';

  data.forEach(jogo => {
    const opcao = document.createElement("option");

    opcao.value = jogo.id;

    opcao.textContent = `${jogo.nome} — ${jogo.plataforma || "Sem plataforma"}`;

    seletor.appendChild(opcao);
  });

  console.log("Jogos disponíveis para associação:", data.length);
}

verificarAdministradorDesafios();
carregarDesafios();
carregarJogosExistentes();

// =========================================
// RENDERIZAR CARTÕES DOS DESAFIOS
// =========================================

function renderizarDesafios(desafios, jogosDesafios) {
  const container = document.getElementById("desafios-cartoes");

  if (!container) return;

  if (desafios.length === 0) return;

  container.innerHTML = desafios.map(desafio => {

    const nome = escaparHTML(desafio.nome);
    const descricao = escaparHTML(desafio.descricao || "");

    const imagem = desafio.imagem_url
      ? `<img src="${escaparHTML(desafio.imagem_url)}" alt="">`
      : `<i data-lucide="target"></i>`;

    // Buscar os jogos pertencentes a este desafio
    const jogos = jogosDesafios.filter(
      jogo => jogo.desafio_id === desafio.id
    );

    // Calcular progresso
    const totalJogos = jogos.length;

    const jogosConcluidos = jogos.filter(
      jogo => jogo.jogo_id !== null
    ).length;

    const percentual = totalJogos > 0
      ? Math.round((jogosConcluidos / totalJogos) * 100)
      : 0;

    return `
      <article
        class="desafio-card"
        data-desafio-id="${escaparHTML(desafio.id)}"
        role="button"
        tabindex="0"
      >
        <div class="desafio-card-imagem">
          ${imagem}
        </div>

        <div class="desafio-card-conteudo">
          <h3>${nome}</h3>
          <p>${descricao || "Acompanhe seu progresso neste desafio."}</p>

          <div class="desafio-card-info">
            <span>${jogosConcluidos} de ${totalJogos} jogos concluídos</span>
            <strong>${percentual}%</strong>
          </div>

          <div class="desafio-card-barra">
            <div
              class="desafio-card-progresso"
              style="width: ${percentual}%"
            ></div>
          </div>
        </div>
      </article>
    `;
  }).join("");

  // Ativar seleção dos cartões
  container.querySelectorAll(".desafio-card").forEach(card => {
    card.addEventListener("click", () => {
      const desafio = desafios.find(
        item => item.id === card.dataset.desafioId
      );

      if (desafio) {
        abrirDesafio(desafio);
      }
    });

    card.addEventListener("keydown", evento => {
      if (evento.key === "Enter" || evento.key === " ") {
        evento.preventDefault();
        card.click();
      }
    });
  });

  if (window.lucide) {
    window.lucide.createIcons();
  }
}

// Desafio atualmente selecionado
let desafioSelecionado = null;

// ID do desafio em edição.
// null significa que estamos cadastrando um novo desafio.
let desafioEditandoId = null;

// =========================================
// ABRIR DETALHES DO DESAFIO
// =========================================

function abrirDesafio(desafio) {
    // Guardar desafio atualmente selecionado
  desafioSelecionado = desafio;

    // Exibir botão somente para o administrador
  document.getElementById("adicionar-jogo-desafio").hidden =
    !administradorDesafios;
  const resumo = document.getElementById("desafio-resumo");

  if (!resumo) return;

  const nome = escaparHTML(desafio.nome);
  const descricao = escaparHTML(desafio.descricao || "");

  const imagem = desafio.imagem_url
    ? `<img src="${escaparHTML(desafio.imagem_url)}" alt="">`
    : `<i data-lucide="target"></i>`;

  resumo.classList.remove("desafio-sem-selecao");

    resumo.innerHTML = `
    <div class="desafio-detalhe-banner">
      ${imagem}

      <div class="desafio-detalhe-conteudo">
        <h2>${nome}</h2>
        <p>${descricao || "Acompanhe seu progresso neste desafio."}</p>
      </div>

      ${administradorDesafios ? `
        <div class="desafio-banner-acoes">
          <button type="button" id="editar-desafio" title="Editar desafio">
            <i data-lucide="pencil"></i>
          </button>

          <button type="button" id="excluir-desafio" title="Excluir desafio">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      ` : ""}
    </div>

    <div class="desafio-estatisticas">
      <div class="desafio-estatistica">
        <span>Jogos</span>
        <strong id="desafio-total-jogos">0</strong>
      </div>

      <div class="desafio-estatistica">
        <span>Concluídos</span>
        <strong id="desafio-jogos-concluidos">0</strong>
      </div>

      <div class="desafio-estatistica">
        <span>Progresso</span>
        <strong id="desafio-percentual">0%</strong>
      </div>
    </div>

    <div class="desafio-progresso-geral">
      <div id="desafio-progresso-barra" style="width: 0%"></div>
    </div>
  `;

   // Abrir modal para editar o desafio
  const botaoEditarDesafio = document.getElementById("editar-desafio");

  if (botaoEditarDesafio) {
    botaoEditarDesafio.addEventListener("click", () => {
      desafioEditandoId = desafio.id;

      document.getElementById("desafio-nome").value = desafio.nome;
      document.getElementById("desafio-descricao").value =
        desafio.descricao || "";
      document.getElementById("desafio-imagem").value =
        desafio.imagem_url || "";

      modalDesafio.querySelector(".modal-header h2").textContent =
        "Editar desafio";

      formularioDesafio.querySelector('button[type="submit"] span').textContent =
        "Salvar alterações";

      modalDesafio.classList.add("ativo");
    });
  }

     // Excluir desafio
  const botaoExcluirDesafio = document.getElementById("excluir-desafio");

  if (botaoExcluirDesafio) {
    botaoExcluirDesafio.addEventListener("click", async () => {

      const confirmar = confirm(
        `Tem certeza que deseja excluir o desafio "${desafio.nome}"?\n\nTodos os jogos adicionados a este desafio também serão removidos.`
      );

      if (!confirmar) return;

      const { error } = await bancoDesafios
        .from("desafios")
        .delete()
        .eq("id", desafio.id);

      if (error) {
        console.error("Erro ao excluir desafio:", error);
        alert("Não foi possível excluir o desafio. Confira o Console.");
        return;
      }

      desafioSelecionado = null;

      await carregarDesafios();

      const resumo = document.getElementById("desafio-resumo");

      resumo.classList.add("desafio-sem-selecao");

      resumo.innerHTML = `
        <div class="desafio-vazio">
          <i data-lucide="target"></i>
          <h2>Nenhum desafio selecionado</h2>
          <p>
            Selecione um desafio na lista ao lado para visualizar
            seus jogos e acompanhar seu progresso.
          </p>
        </div>
      `;

      document.getElementById("desafio-jogos-lista").innerHTML = "";

      document.getElementById("adicionar-jogo-desafio").hidden = true;

      if (window.lucide) window.lucide.createIcons();

      alert("Desafio excluído com sucesso!");
    });
  }

  // Destacar o cartão selecionado
  document.querySelectorAll(".desafio-card").forEach(card => {
    card.classList.toggle(
      "selecionado",
      card.dataset.desafioId === desafio.id
    );
  });

  if (window.lucide) {
    window.lucide.createIcons();
  }

  console.log("Desafio selecionado:", desafio);
    carregarJogosDoDesafio(desafio.id);
}

// =========================================
// CARREGAR JOGOS DE UM DESAFIO
// =========================================

async function carregarJogosDoDesafio(desafioId) {
  const container = document.getElementById("desafio-jogos-lista");

  const { data, error } = await bancoDesafios
    .from("desafio_jogos")
    .select("id, jogo_id, jogo_nome, plataforma, capa_url, jogos(capa)")
    .eq("desafio_id", desafioId)
    .order("ordem", { ascending: true });

  if (error) {
    console.error("Erro ao carregar jogos do desafio:", error);
    return;
  }

    // Calcular estatísticas do desafio
  const totalJogos = data.length;

  const jogosConcluidos = data.filter(
    jogo => jogo.jogo_id !== null
  ).length;

  const percentual = totalJogos > 0
    ? Math.round((jogosConcluidos / totalJogos) * 100)
    : 0;

  // Atualizar indicadores
  document.getElementById("desafio-total-jogos").textContent = totalJogos;

  document.getElementById("desafio-jogos-concluidos").textContent = jogosConcluidos;

  document.getElementById("desafio-percentual").textContent = `${percentual}%`;

  // Atualizar barra de progresso
  document.getElementById("desafio-progresso-barra").style.width = `${percentual}%`;

  if (data.length === 0) {
    container.innerHTML = `
      <div class="desafios-vazio">
        <i data-lucide="gamepad-2"></i>
        <h3>Nenhum jogo adicionado</h3>
        <p>Clique em Adicionar jogo para começar.</p>
      </div>
    `;

    if (window.lucide) window.lucide.createIcons();
    return;
  }

  container.innerHTML = data.map(jogo => {
    const nome = escaparHTML(jogo.jogo_nome);
    const plataforma = escaparHTML(jogo.plataforma || "Não informada");

    const concluido = jogo.jogo_id !== null;

    const urlOriginal = jogo.jogos?.capa || jogo.capa_url;

    let capa = "";

    try {
        const url = new URL(urlOriginal);

        if (["http:", "https:"].includes(url.protocol)) {
            capa = escaparHTML(url.href);
        }
    } catch {
        capa = "";
    }

    const imagemCapa = capa
        ? `<img class="desafio-jogo-capa" src="${capa}" alt="Capa de ${nome}">`
        : `<div class="desafio-jogo-capa-vazia">
             <i data-lucide="gamepad-2"></i>
           </div>`;

        return `
      <div class="desafio-jogo-item">
       ${imagemCapa}
        <div class="desafio-jogo-info">
          <h3>${nome}</h3>
          <span>${plataforma}</span>
        </div>

        <div class="desafio-jogo-status ${concluido ? "concluido" : "pendente"}">
          <i data-lucide="${concluido ? "check-circle" : "clock"}"></i>
          ${concluido ? "Zerado" : "Pendente"}
        </div>

        ${administradorDesafios && !concluido ? `
          <button
            type="button"
            class="btn-associar-jogo"
            data-jogo-desafio-id="${escaparHTML(jogo.id)}">
            <i data-lucide="link"></i>
            Associar ao cadastro principal
          </button>
        ` : ""}

        ${administradorDesafios ? `
          <div class="desafio-jogo-acoes">

            ${!concluido ? `
              <button
                type="button"
                class="btn-editar-jogo-desafio"
                data-jogo-desafio-id="${escaparHTML(jogo.id)}"
                title="Editar jogo">
                <i data-lucide="pencil"></i>
              </button>
            ` : ""}

            <button
              type="button"
              class="btn-excluir-jogo-desafio"
              data-jogo-desafio-id="${escaparHTML(jogo.id)}"
              title="Remover jogo">
              <i data-lucide="trash-2"></i>
            </button>

          </div>
        ` : ""}
      </div>
    `;
  }).join("");

  if (window.lucide) window.lucide.createIcons();

  console.log("Jogos do desafio carregados:", data.length);
}

// =========================================
// PROTEGER TEXTO INSERIDO NO HTML
// =========================================

function escaparHTML(texto) {
  return String(texto).replace(/[&<>"']/g, caractere => {
    const entidades = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entidades[caractere];
  });
}
// =========================================
// CONTROLE DO MODAL DE DESAFIOS
// =========================================

const modalDesafio = document.getElementById("modal-desafio");

const botaoNovoDesafio = document.getElementById("adicionar-desafio");
const botaoFecharModal = document.getElementById("fechar-modal-desafio");
const botaoCancelarDesafio = document.getElementById("cancelar-desafio");

const formularioDesafio = document.getElementById("form-desafio");

// Abrir modal
botaoNovoDesafio.addEventListener("click", () => {
  modalDesafio.classList.add("ativo");
});

// Fechar modal
function fecharModalDesafio() {
  modalDesafio.classList.remove("ativo");
  formularioDesafio.reset();

  // Limpar o modo de edição
  desafioEditandoId = null;

  // Restaurar o título e o botão do cadastro
  modalDesafio.querySelector(".modal-header h2").textContent =
    "Novo desafio";

  formularioDesafio.querySelector('button[type="submit"] span').textContent =
    "Salvar desafio";
}

botaoFecharModal.addEventListener("click", fecharModalDesafio);

botaoCancelarDesafio.addEventListener("click", fecharModalDesafio);

// =========================================
// SALVAR NOVO DESAFIO NO SUPABASE
// =========================================

formularioDesafio.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const nome = document.getElementById("desafio-nome").value.trim();
  const descricao = document.getElementById("desafio-descricao").value.trim();
  const imagemUrl = document.getElementById("desafio-imagem").value.trim();

  if (!nome) {
    alert("Informe o nome do desafio.");
    return;
  }

  const dadosDesafio = {
    nome: nome,
    descricao: descricao || null,
    imagem_url: imagemUrl || null
  };

  const botaoSalvar = formularioDesafio.querySelector('button[type="submit"]');

  botaoSalvar.disabled = true;
  botaoSalvar.innerText = "Salvando...";

  let error;

  if (desafioEditandoId) {
    // Atualizar desafio existente
    const resultado = await bancoDesafios
      .from("desafios")
      .update(dadosDesafio)
      .eq("id", desafioEditandoId);

    error = resultado.error;

  } else {
    // Cadastrar novo desafio
    const resultado = await bancoDesafios
      .from("desafios")
      .insert([dadosDesafio]);

    error = resultado.error;
  }

  botaoSalvar.disabled = false;

  botaoSalvar.innerHTML = `
    <i data-lucide="save"></i>
    <span>${desafioEditandoId ? "Salvar alterações" : "Salvar desafio"}</span>
  `;

  if (window.lucide) {
    window.lucide.createIcons();
  }

  if (error) {
    console.error("Erro ao salvar desafio:", error);
    alert("Não foi possível salvar o desafio. Confira o Console.");
    return;
  }

  const estavaEditando = Boolean(desafioEditandoId);

  // Atualizar os dados do desafio selecionado
  if (estavaEditando && desafioSelecionado) {
    desafioSelecionado = {
      ...desafioSelecionado,
      ...dadosDesafio
    };
  }

  fecharModalDesafio();

  await carregarDesafios();

  if (estavaEditando && desafioSelecionado) {
    abrirDesafio(desafioSelecionado);
    alert("Desafio atualizado com sucesso!");
  } else {
    alert("Desafio cadastrado com sucesso!");
  }
});

// =========================================
// ALTERNAR MODOS DE ADIÇÃO DE JOGOS
// =========================================

const painelJogoExistente = document.getElementById("painel-jogo-existente");
const painelJogoManual = document.getElementById("painel-jogo-manual");

const botaoModoExistente = document.getElementById("modo-jogo-existente");
const botaoModoManual = document.getElementById("modo-jogo-manual");

function selecionarModoJogo(modo) {

  const existente = modo === "existente";

  painelJogoExistente.hidden = !existente;
  painelJogoManual.hidden = existente;

  botaoModoExistente.classList.toggle("ativo", existente);
  botaoModoManual.classList.toggle("ativo", !existente);

  document.getElementById("jogo-existente").required = existente;

  document.getElementById("jogo-manual-nome").required = !existente;
}

botaoModoExistente.addEventListener("click", () => {
  selecionarModoJogo("existente");
});

botaoModoManual.addEventListener("click", () => {
  selecionarModoJogo("manual");
});

// =========================================
// CONTROLE DO MODAL ADICIONAR JOGO
// =========================================

const modalJogoDesafio = document.getElementById("modal-jogo-desafio");

const botaoAdicionarJogo = document.getElementById("adicionar-jogo-desafio");
const botaoFecharModalJogo = document.getElementById("fechar-modal-jogo");
const botaoCancelarJogo = document.getElementById("cancelar-jogo-desafio");

const formularioJogoDesafio = document.getElementById("form-jogo-desafio");
let jogoDesafioEditandoId = null;

// Abrir modal
botaoAdicionarJogo.addEventListener("click", () => {
  if (!desafioSelecionado) return;

  selecionarModoJogo("existente");
  formularioJogoDesafio.reset();

  modalJogoDesafio.classList.add("ativo");
});

// Fechar modal
function fecharModalJogoDesafio() {
  modalJogoDesafio.classList.remove("ativo");
  formularioJogoDesafio.reset();
  selecionarModoJogo("existente");

  jogoDesafioEditandoId = null;

  modalJogoDesafio.querySelector(".modal-header h2").textContent =
    "Adicionar jogo";

  formularioJogoDesafio.querySelector('button[type="submit"] span').textContent =
    "Adicionar jogo";
}

botaoFecharModalJogo.addEventListener("click", fecharModalJogoDesafio);

botaoCancelarJogo.addEventListener("click", fecharModalJogoDesafio);

// Fechar ao clicar fora da janela
modalJogoDesafio.addEventListener("click", (evento) => {
  if (evento.target === modalJogoDesafio) {
    fecharModalJogoDesafio();
  }
});

// ===== ADICIONAR JOGO EXISTENTE AO DESAFIO =====

formularioJogoDesafio.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    if (!desafioSelecionado) {
        alert("Selecione um desafio primeiro.");
        return;
    }

    // Por enquanto, vamos implementar apenas jogos existentes.
    const modoExistente = document
        .getElementById("modo-jogo-existente")
        .classList.contains("ativo");

        // Adicionar jogo manualmente (ainda não zerado)
    if (!modoExistente) {
              // Atualizar jogo manual existente
        if (jogoDesafioEditandoId) {

            const nomeManual = document
                .getElementById("jogo-manual-nome")
                .value.trim();

                        const plataformaManual = document
                .getElementById("jogo-manual-plataforma")
                .value.trim();

            const capaManual = document
                .getElementById("jogo-manual-capa")
                .value.trim();

            if (!nomeManual) {
                alert("Informe o nome do jogo.");
                return;
            }

            const { error } = await bancoDesafios
                .from("desafio_jogos")
                .update({
                    jogo_nome: nomeManual,
                    plataforma: plataformaManual || null,
                    capa_url: capaManual || null
                })
                .eq("id", jogoDesafioEditandoId);

            if (error) {
                console.error("Erro ao editar jogo:", error);
                alert("Não foi possível atualizar o jogo. Confira o Console.");
                return;
            }

            fecharModalJogoDesafio();

            await carregarJogosDoDesafio(desafioSelecionado.id);

            alert("Jogo atualizado com sucesso!");

            return;
        }
        const nomeManual = document
            .getElementById("jogo-manual-nome")
            .value.trim();

                const plataformaManual = document
            .getElementById("jogo-manual-plataforma")
            .value.trim();

        const capaManual = document
            .getElementById("jogo-manual-capa")
            .value.trim();

        if (!nomeManual) {
            alert("Informe o nome do jogo.");
            return;
        }

        const { error } = await bancoDesafios
            .from("desafio_jogos")
            .insert([{
                desafio_id: desafioSelecionado.id,
                jogo_id: null,
                jogo_nome: nomeManual,
                plataforma: plataformaManual || null,
                capa_url: capaManual || null
            }]);

        if (error) {
            console.error("Erro ao adicionar jogo manualmente:", error);
            alert("Não foi possível adicionar o jogo. Confira o Console.");
            return;
        }

        fecharModalJogoDesafio();

        await carregarJogosDoDesafio(desafioSelecionado.id);

        alert("Jogo adicionado como pendente!");

        return;
    }

    const jogoId = document.getElementById("jogo-existente").value;

    if (!jogoId) {
        alert("Selecione um jogo da lista.");
        return;
    }

    // Buscar os dados do jogo selecionado.
    const { data: jogo, error: erroJogo } = await bancoDesafios
        .from("jogos")
        .select("id, nome, plataforma")
        .eq("id", jogoId)
        .single();

    if (erroJogo) {
        console.error("Erro ao buscar jogo:", erroJogo);
        alert("Não foi possível localizar o jogo.");
        return;
    }

    // Salvar o jogo dentro do desafio selecionado.
    const { error } = await bancoDesafios
        .from("desafio_jogos")
        .insert([{
            desafio_id: desafioSelecionado.id,
            jogo_id: jogo.id,
            jogo_nome: jogo.nome,
            plataforma: jogo.plataforma || null
        }]);

    if (error) {
        console.error("Erro ao adicionar jogo:", error);

        if (error.code === "23505") {
            alert("Esse jogo já foi adicionado a este desafio.");
        } else {
            alert("Não foi possível adicionar o jogo. Verifique o console.");
        }

        return;
    }

    fecharModalJogoDesafio();

    await carregarJogosDoDesafio(desafioSelecionado.id);

    alert("Jogo adicionado ao desafio com sucesso!");
});

// =========================================
// ABRIR MODAL DE ASSOCIAÇÃO DE JOGO
// =========================================

const modalAssociarJogo = document.getElementById("modal-associar-jogo");

const seletorAssociarJogo = document.getElementById("jogo-associar-existente");

const botaoFecharAssociar = document.getElementById("fechar-modal-associar");

const botaoCancelarAssociar = document.getElementById("cancelar-associar-jogo");

const formularioAssociarJogo = document.getElementById("form-associar-jogo");

let jogoDesafioParaAssociar = null;


// Identificar clique no botão de editar jogo
document.getElementById("desafio-jogos-lista").addEventListener("click", async (evento) => {

  const botao = evento.target.closest(".btn-editar-jogo-desafio");

  if (!botao) return;

  const jogoId = botao.dataset.jogoDesafioId;

  const { data: jogo, error } = await bancoDesafios
    .from("desafio_jogos")
    .select("id, jogo_nome, plataforma, jogo_id, capa_url")
    .eq("id", jogoId)
    .single();

  if (error) {
    console.error("Erro ao buscar jogo para edição:", error);
    alert("Não foi possível carregar os dados do jogo.");
    return;
  }

  if (jogo.jogo_id !== null) {
    alert("Somente jogos cadastrados manualmente podem ser editados aqui.");
    return;
  }

  jogoDesafioEditandoId = jogo.id;

  formularioJogoDesafio.reset();

  selecionarModoJogo("manual");

  document.getElementById("jogo-manual-nome").value =
    jogo.jogo_nome;

  document.getElementById("jogo-manual-plataforma").value =
    jogo.plataforma || "";

    document.getElementById("jogo-manual-capa").value =
    jogo.capa_url || "";

  modalJogoDesafio.querySelector(".modal-header h2").textContent =
    "Editar jogo";

  formularioJogoDesafio.querySelector('button[type="submit"] span').textContent =
    "Salvar alterações";

  modalJogoDesafio.classList.add("ativo");

});

// Identificar clique no botão de excluir jogo
document.getElementById("desafio-jogos-lista").addEventListener("click", async (evento) => {

  const botao = evento.target.closest(".btn-excluir-jogo-desafio");

  if (!botao) return;

  const jogoId = botao.dataset.jogoDesafioId;

  const confirmar = confirm(
    "Tem certeza que deseja remover este jogo do desafio?\n\nO jogo continuará no cadastro principal, caso esteja associado."
  );

  if (!confirmar) return;

  const { error } = await bancoDesafios
    .from("desafio_jogos")
    .delete()
    .eq("id", jogoId);

  if (error) {
    console.error("Erro ao remover jogo do desafio:", error);
    alert("Não foi possível remover o jogo. Confira o Console.");
    return;
  }

  await carregarJogosDoDesafio(desafioSelecionado.id);

  await carregarDesafios();

  alert("Jogo removido do desafio com sucesso!");

});

// Identificar clique no botão de associação
document.getElementById("desafio-jogos-lista").addEventListener("click", async (evento) => {

    const botao = evento.target.closest(".btn-associar-jogo");

    if (!botao) return;

    jogoDesafioParaAssociar = botao.dataset.jogoDesafioId;

    // Buscar todos os jogos do cadastro principal
    const { data, error } = await bancoDesafios
        .from("jogos")
        .select("id, nome, plataforma")
        .order("nome", { ascending: true });

    if (error) {
        console.error("Erro ao carregar jogos para associação:", error);
        alert("Não foi possível carregar os jogos do cadastro principal.");
        return;
    }

    // Preencher o seletor
    seletorAssociarJogo.innerHTML = `
        <option value="">Selecione um jogo...</option>
    `;

    data.forEach(jogo => {
        const opcao = document.createElement("option");

        opcao.value = jogo.id;
        opcao.textContent = `${jogo.nome} — ${jogo.plataforma || "Sem plataforma"}`;

        seletorAssociarJogo.appendChild(opcao);
    });

    // Abrir modal
    modalAssociarJogo.classList.add("ativo");

    if (window.lucide) window.lucide.createIcons();
});


// Fechar modal
function fecharModalAssociarJogo() {
    modalAssociarJogo.classList.remove("ativo");
    formularioAssociarJogo.reset();
    jogoDesafioParaAssociar = null;
}

botaoFecharAssociar.addEventListener("click", fecharModalAssociarJogo);

botaoCancelarAssociar.addEventListener("click", fecharModalAssociarJogo);

modalAssociarJogo.addEventListener("click", (evento) => {
    if (evento.target === modalAssociarJogo) {
        fecharModalAssociarJogo();
    }
});

// =========================================
// SALVAR ASSOCIAÇÃO DO JOGO
// =========================================

formularioAssociarJogo.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const jogoId = seletorAssociarJogo.value;

    if (!jogoId) {
        alert("Selecione um jogo do cadastro principal.");
        return;
    }

    if (!jogoDesafioParaAssociar) {
        alert("Não foi possível identificar o jogo do desafio.");
        return;
    }

    const desafioIdAtual = desafioSelecionado.id;

    // Atualizar o vínculo no Supabase
    const { error } = await bancoDesafios
        .from("desafio_jogos")
        .update({
            jogo_id: jogoId
        })
        .eq("id", jogoDesafioParaAssociar);

    if (error) {
        console.error("Erro ao associar jogo:", error);

        if (error.code === "23505") {
            alert("Esse jogo já está associado a este desafio.");
        } else {
            alert("Não foi possível associar o jogo. Confira o Console.");
        }

        return;
    }

    fecharModalAssociarJogo();

    await carregarJogosDoDesafio(desafioIdAtual);

    alert("Jogo associado com sucesso!");
});