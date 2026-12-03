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

  renderizarDesafios(data);
}

carregarDesafios();

// =========================================
// RENDERIZAR CARTÕES DOS DESAFIOS
// =========================================

function renderizarDesafios(desafios) {
  const container = document.getElementById("desafios-cartoes");

  if (!container) return;

  // Mantém a mensagem de estado vazio
  if (desafios.length === 0) return;

  container.innerHTML = desafios.map(desafio => {
    const nome = escaparHTML(desafio.nome);
    const descricao = escaparHTML(desafio.descricao || "");
    const imagem = desafio.imagem_url
      ? `<img src="${escaparHTML(desafio.imagem_url)}" alt="">`
      : `<i data-lucide="target"></i>`;

    return `
      <article class="desafio-card">
        <div class="desafio-card-imagem">
          ${imagem}
        </div>

        <div class="desafio-card-conteudo">
          <h3>${nome}</h3>
          <p>${descricao || "Acompanhe seu progresso neste desafio."}</p>

          <div class="desafio-card-info">
            <span>0 de 0 jogos concluídos</span>
            <strong>0%</strong>
          </div>

          <div class="desafio-card-barra">
            <div class="desafio-card-progresso" style="width: 0%"></div>
          </div>
        </div>
      </article>
    `;
  }).join("");

  if (window.lucide) {
    window.lucide.createIcons();
  }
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

  const novoDesafio = {
    nome: nome,
    descricao: descricao || null,
    imagem_url: imagemUrl || null
  };

  const botaoSalvar = formularioDesafio.querySelector('button[type="submit"]');

  botaoSalvar.disabled = true;
  botaoSalvar.innerText = "Salvando...";

  const { data, error } = await bancoDesafios
    .from("desafios")
    .insert([novoDesafio])
    .select();

  botaoSalvar.disabled = false;
  botaoSalvar.innerHTML = '<i data-lucide="save"></i><span>Salvar desafio</span>';

  if (window.lucide) {
    window.lucide.createIcons();
  }

  if (error) {
    console.error("Erro ao salvar desafio:", error);
    alert("Não foi possível salvar o desafio. Confira o Console.");
    return;
  }

  console.log("Desafio cadastrado:", data);

  fecharModalDesafio();

  await carregarDesafios();

  alert("Desafio cadastrado com sucesso!");
});

