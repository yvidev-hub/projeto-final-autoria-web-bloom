// BLOOM - funções básicas do site

const $ = (seletor) => document.querySelector(seletor);
const $$ = (seletor) => document.querySelectorAll(seletor);

// Salvamos apenas tarefas, hábitos e notas em um único lugar.
const STORAGE_KEY = "bloom-dados";
let dados = { tarefas: [], habitos: [], notas: [] };
let sessoes = 0;

function carregarDados() {
    const dadosSalvos = localStorage.getItem(STORAGE_KEY);
    if (dadosSalvos) dados = JSON.parse(dadosSalvos);
}

function salvarDados() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dados));
}

function mostrarAviso(mensagem) {
    const aviso = $("#toast");
    aviso.textContent = mensagem;
    aviso.classList.add("show");
    setTimeout(() => aviso.classList.remove("show"), 1800);
}

function criarId() {
    return Date.now().toString();
}

function mostrarLista(elemento, itens, tipo) {
    if (itens.length === 0) {
        elemento.innerHTML = '<p class="empty">Nada por aqui ainda ♡</p>';
        return;
    }

    elemento.innerHTML = itens.map((item) => `
        <div class="item ${item.concluido ? "done" : ""}" data-id="${item.id}">
            <input type="checkbox" class="check" ${item.concluido ? "checked" : ""}>
            <span class="item-name">${escaparTexto(item.nome)}</span>
            <button class="delete" aria-label="Excluir">×</button>
        </div>
    `).join("");

    elemento.querySelectorAll(".item").forEach((linha) => {
        const id = linha.dataset.id;
        const checkbox = linha.querySelector(".check");

        checkbox.addEventListener("change", () => {
            const lista = dados[tipo];
            const item = lista.find((valor) => valor.id === id);
            item.concluido = checkbox.checked;
            salvarDados();
            atualizarSite();
        });

        linha.querySelector(".delete").addEventListener("click", () => {
            dados[tipo] = dados[tipo].filter((valor) => valor.id !== id);
            salvarDados();
            atualizarSite();
            mostrarAviso("Item excluído");
        });
    });
}

function escaparTexto(texto) {
    return texto.replace(/[&<>"']/g, (letra) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;",
        '"': "&quot;", "'": "&#039;"
    })[letra]);
}

function atualizarSite() {
    mostrarLista($("#today-tasks"), dados.tarefas.slice(0, 5), "tarefas");
    mostrarLista($("#all-tasks"), dados.tarefas, "tarefas");
    mostrarLista($("#today-habits"), dados.habitos, "habitos");
    mostrarLista($("#all-habits"), dados.habitos, "habitos");
    mostrarNotas();

    const concluidas = dados.tarefas.filter((tarefa) => tarefa.concluido).length;
    $("#task-stat").textContent = `${concluidas}/${dados.tarefas.length}`;
    $("#focus-stat").textContent = sessoes;
    $("#sessions").textContent = sessoes;
}

function adicionarItem(tipo, nome) {
    dados[tipo].push({ id: criarId(), nome: nome.trim(), concluido: false });
    salvarDados();
    atualizarSite();
    mostrarAviso("Adicionado com sucesso ♡");
}

$("#quick-form").addEventListener("submit", (evento) => {
    evento.preventDefault();
    const campo = $("#quick-task");
    if (campo.value.trim()) adicionarItem("tarefas", campo.value);
    campo.value = "";
});

$("#task-form").addEventListener("submit", (evento) => {
    evento.preventDefault();
    const campo = $("#task-input");
    if (campo.value.trim()) adicionarItem("tarefas", campo.value);
    campo.value = "";
});

$("#habit-form").addEventListener("submit", (evento) => {
    evento.preventDefault();
    const campo = $("#habit-input");
    if (campo.value.trim()) adicionarItem("habitos", campo.value);
    campo.value = "";
});

// Troca entre as páginas do menu.
$$("[data-page]").forEach((botao) => {
    botao.addEventListener("click", () => {
        const pagina = botao.dataset.page;
        $$(".page").forEach((secao) => secao.classList.toggle("active", secao.id === pagina));
        $$(".nav-btn").forEach((item) => item.classList.toggle("active", item.dataset.page === pagina));
    });
});

// Anotações
function mostrarNotas() {
    const lista = $("#notes-list");
    if (dados.notas.length === 0) {
        lista.innerHTML = '<p class="empty">Suas anotações aparecerão aqui.</p>';
        return;
    }

    lista.innerHTML = dados.notas.map((nota) => `
        <article class="note-card" data-id="${nota.id}">
            <h3>${escaparTexto(nota.titulo)}</h3>
            <p>${escaparTexto(nota.texto)}</p>
            <footer><button class="delete" aria-label="Excluir nota">×</button></footer>
        </article>
    `).join("");

    lista.querySelectorAll(".note-card").forEach((cartao) => {
        cartao.querySelector(".delete").addEventListener("click", () => {
            dados.notas = dados.notas.filter((nota) => nota.id !== cartao.dataset.id);
            salvarDados();
            atualizarSite();
        });
    });
}

$("#note-form").addEventListener("submit", (evento) => {
    evento.preventDefault();
    dados.notas.unshift({
        id: criarId(),
        titulo: $("#note-title").value.trim(),
        texto: $("#note-text").value.trim()
    });
    salvarDados();
    evento.target.reset();
    atualizarSite();
    mostrarAviso("Nota guardada ♡");
});

// Cronômetro simples de foco: 25 minutos.
let tempoRestante = 25 * 60;
let intervalo = null;

function atualizarCronometro() {
    const minutos = Math.floor(tempoRestante / 60);
    const segundos = tempoRestante % 60;
    $("#timer").textContent = `${String(minutos).padStart(2, "0")}:${String(segundos).padStart(2, "0")}`;
}

$("#timer-start").addEventListener("click", () => {
    if (intervalo) {
        clearInterval(intervalo);
        intervalo = null;
        $("#timer-start").textContent = "▶ continuar";
        return;
    }

    $("#timer-start").textContent = "Ⅱ pausar";
    intervalo = setInterval(() => {
        tempoRestante--;
        atualizarCronometro();

        if (tempoRestante <= 0) {
            clearInterval(intervalo);
            intervalo = null;
            tempoRestante = 25 * 60;
            sessoes++;
            atualizarCronometro();
            atualizarSite();
            $("#timer-start").textContent = "▶ iniciar";
            mostrarAviso("Sessão concluída! Faça uma pausa 🌱");
        }
    }, 1000);
});

$("#timer-reset").addEventListener("click", () => {
    clearInterval(intervalo);
    intervalo = null;
    tempoRestante = 25 * 60;
    $("#timer-start").textContent = "▶ iniciar";
    atualizarCronometro();
});

// Data de hoje e início do site.
$("#date").textContent = new Date().toLocaleDateString("pt-BR", {
    weekday: "short", day: "numeric", month: "short"
});

carregarDados();
atualizarSite();
atualizarCronometro();
