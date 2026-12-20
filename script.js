
"use strict";

// ==========================================
// CONTROLE360 - VERSÃO 4.0
// ==========================================

const elemento = id => document.getElementById(id);

const CATEGORIAS = {
    entrada: ["Vendas", "Serviços", "Salários", "Outros"],
    saida: [
        "Alimentação",
        "Transporte",
        "Moradia",
        "Assinaturas",
        "Marketing",
        "Equipamentos",
        "Impostos",
        "Outros"
    ]
};

let assinaturas = [];
let movimentacoes = [];
let assinaturaEmEdicao = null;

// ==========================================
// FUNÇÕES AUXILIARES
// ==========================================

function dinheiro(valor) {
    return Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

function escapar(texto) {
    return String(texto).replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[c]);
}

function valorValido(valor) {
    return (
        (typeof valor === "number" ||
            (typeof valor === "string" && valor.trim() !== "")) &&
        Number.isFinite(Number(valor)) &&
        Number(valor) > 0
    );
}

function dataLocal(data) {
    if (
        typeof data !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(data)
    ) return null;

    const [ano, mes, dia] = data.split("-").map(Number);

    if (ano < 1000 || mes < 1 || mes > 12 || dia < 1 || dia > 31) {
        return null;
    }

    const resultado = new Date(0);
    resultado.setFullYear(ano, mes - 1, dia);
    resultado.setHours(0, 0, 0, 0);

    if (
        resultado.getFullYear() !== ano ||
        resultado.getMonth() !== mes - 1 ||
        resultado.getDate() !== dia
    ) return null;

    return resultado;
}

function dataHoje() {
    const hoje = new Date();

    return [
        hoje.getFullYear(),
        String(hoje.getMonth() + 1).padStart(2, "0"),
        String(hoje.getDate()).padStart(2, "0")
    ].join("-");
}

function formatarData(data) {
    const convertida = dataLocal(data);

    return convertida
        ? convertida.toLocaleDateString("pt-BR")
        : "Data inválida";
}

function diferencaDias(inicial, final) {
    if (!dataLocal(inicial) || !dataLocal(final)) return null;

    const converter = data => {
        const [ano, mes, dia] = data.split("-").map(Number);
        return Date.UTC(ano, mes - 1, dia);
    };

    return Math.round(
        (converter(final) - converter(inicial)) / 86400000
    );
}

function novoId(lista) {
    const maior = lista.reduce((max, item) => {
        return Number.isSafeInteger(item.id)
            ? Math.max(max, item.id)
            : max;
    }, 0);

    return Math.max(Date.now(), maior + 1);
}

// ==========================================
// VALIDAÇÃO E CARREGAMENTO
// ==========================================

function carregarDados(chave) {
    try {
        const dados = JSON.parse(localStorage.getItem(chave) || "[]");
        return Array.isArray(dados) ? dados : [];
    } catch (erro) {
        console.error("Erro ao carregar:", chave, erro);
        return [];
    }
}

function validarAssinaturas(dados) {
    const ids = new Set();

    return dados.filter(item => {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
            return false;
        }

        const id = Number(item.id);

        const valido =
            Number.isSafeInteger(id) &&
            id > 0 &&
            !ids.has(id) &&
            typeof item.nome === "string" &&
            item.nome.trim() !== "" &&
            valorValido(item.valor) &&
            dataLocal(item.data) !== null;

        if (valido) ids.add(id);
        return valido;
    }).map(item => ({
        ...item,
        id: Number(item.id),
        nome: item.nome.trim(),
        valor: Number(item.valor)
    }));
}

function validarMovimentacoes(dados) {
    const ids = new Set();

    return dados.filter(item => {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
            return false;
        }

        const id = Number(item.id);

        const valido =
            Number.isSafeInteger(id) &&
            id > 0 &&
            !ids.has(id) &&
            typeof item.descricao === "string" &&
            item.descricao.trim() !== "" &&
            valorValido(item.valor) &&
            ["entrada", "saida"].includes(item.tipo) &&
            ["empresa", "pessoal"].includes(item.conta) &&
            dataLocal(item.data) !== null;

        if (valido) ids.add(id);
        return valido;
    }).map(item => ({
        ...item,
        id: Number(item.id),
        descricao: item.descricao.trim(),
        valor: Number(item.valor),
        categoria: CATEGORIAS[item.tipo].includes(item.categoria)
            ? item.categoria
            : "Outros"
    }));
}

assinaturas = validarAssinaturas(carregarDados("assinaturas"));
movimentacoes = validarMovimentacoes(carregarDados("movimentacoes"));

// ==========================================
// SALVAMENTO SEGURO
// ==========================================

function salvarDados() {
    let antigoA;
    let antigoM;

    try {
        antigoA = localStorage.getItem("assinaturas");
        antigoM = localStorage.getItem("movimentacoes");

        localStorage.setItem("assinaturas", JSON.stringify(assinaturas));
        localStorage.setItem("movimentacoes", JSON.stringify(movimentacoes));

        return true;
    } catch (erro) {
        console.error("Erro ao salvar:", erro);

        try {
            if (antigoA === null) localStorage.removeItem("assinaturas");
            else if (antigoA !== undefined) {
                localStorage.setItem("assinaturas", antigoA);
            }

            if (antigoM === null) localStorage.removeItem("movimentacoes");
            else if (antigoM !== undefined) {
                localStorage.setItem("movimentacoes", antigoM);
            }
        } catch (erroRestauracao) {
            console.error("Erro ao recuperar dados:", erroRestauracao);
        }

        alert("Não foi possível salvar os dados. Verifique o armazenamento.");
        return false;
    }
}

// ==========================================
// NAVEGAÇÃO
// ==========================================

const botoesMenu = document.querySelectorAll("[data-page]");
const paginas = document.querySelectorAll(".pagina");

botoesMenu.forEach(botao => {
    botao.addEventListener("click", () => {
        const destino = botao.dataset.page;

        paginas.forEach(pagina => {
            pagina.hidden = pagina.id !== `pagina-${destino}`;
        });

        botoesMenu.forEach(item => {
            item.classList.remove("menu-ativo");
            item.removeAttribute("aria-current");
        });

        botao.classList.add("menu-ativo");
        botao.setAttribute("aria-current", "page");

        window.scrollTo({ top: 0, behavior: "smooth" });
    });
});

// ==========================================
// CATEGORIAS
// ==========================================

function preencherCategorias() {
    const tipo = elemento("tipoMovimentacao").value;
    const select = elemento("categoriaMovimentacao");

    const anterior = select.value;

    select.innerHTML = CATEGORIAS[tipo].map(categoria =>
        `<option value="${escapar(categoria)}">${escapar(categoria)}</option>`
    ).join("");

    if (CATEGORIAS[tipo].includes(anterior)) {
        select.value = anterior;
    }
}

function preencherFiltroCategorias() {
    const filtro = elemento("filtroCategoria");
    if (!filtro) return;

    const anterior = filtro.value;

    const todas = [...CATEGORIAS.entrada, ...CATEGORIAS.saida];
    const unicas = [...new Set(todas)];

    filtro.innerHTML =
        '<option value="todas">Todas as categorias</option>' +
        unicas.map(categoria =>
            `<option value="${escapar(categoria)}">${escapar(categoria)}</option>`
        ).join("");

    if (unicas.includes(anterior)) filtro.value = anterior;
}

elemento("tipoMovimentacao").addEventListener("change", preencherCategorias);

// ==========================================
// VISÃO GERAL
// ==========================================

function atualizarVisaoGeral() {
    const total = assinaturas.reduce(
        (soma, assinatura) => soma + assinatura.valor,
        0
    );

    elemento("total").textContent = dinheiro(total);
    elemento("quantidade").textContent = assinaturas.length;
}

// ==========================================
// SALDOS
// ==========================================

function atualizarSaldos() {
    let empresa = 0;
    let pessoal = 0;

    movimentacoes.forEach(m => {
        const impacto = m.tipo === "entrada" ? m.valor : -m.valor;

        if (m.conta === "empresa") empresa += impacto;
        if (m.conta === "pessoal") pessoal += impacto;
    });

    elemento("saldoEmpresa").textContent = dinheiro(empresa);
    elemento("saldoPessoal").textContent = dinheiro(pessoal);
}

// ==========================================
// REGISTRAR MOVIMENTAÇÃO
// ==========================================

elemento("formMovimentacao").addEventListener("submit", evento => {
    evento.preventDefault();

    const descricao = elemento("descricao").value.trim();
    const valor = Number(elemento("valorMovimentacao").value);
    const tipo = elemento("tipoMovimentacao").value;
    const categoria = elemento("categoriaMovimentacao").value;
    const conta = elemento("origemDinheiro").value;
    const data = elemento("dataMovimentacao").value;

    if (
        !descricao ||
        descricao.length > 100 ||
        !valorValido(valor) ||
        !Number.isFinite(Math.round(valor * 100)) ||
        !["entrada", "saida"].includes(tipo) ||
        !CATEGORIAS[tipo].includes(categoria) ||
        !["empresa", "pessoal"].includes(conta) ||
        !dataLocal(data)
    ) {
        alert("Dados inválidos. Confira todos os campos.");
        return;
    }

    const movimento = {
        id: novoId(movimentacoes),
        descricao,
        valor,
        tipo,
        categoria,
        conta,
        data
    };

    movimentacoes.push(movimento);

    if (!salvarDados()) {
        movimentacoes.pop();
        return;
    }

    evento.target.reset();
    preencherCategorias();
    atualizarSistema();
});

// ==========================================
// HISTÓRICO E FILTROS
// ==========================================

function atualizarHistorico() {
    const lista = elemento("listaMovimentacoes");

    const pesquisa = elemento("pesquisaMovimentacao").value
        .trim()
        .toLocaleLowerCase("pt-BR");

    const tipo = elemento("filtroTipo").value;
    const categoria = elemento("filtroCategoria").value;
    const conta = elemento("filtroConta").value;

    const filtradas = movimentacoes.filter(m => {
        return (
            m.descricao.toLocaleLowerCase("pt-BR").includes(pesquisa) &&
            (tipo === "todos" || m.tipo === tipo) &&
            (categoria === "todas" || m.categoria === categoria) &&
            (conta === "todas" || m.conta === conta)
        );
    });

    if (!filtradas.length) {
        lista.textContent = "Nenhuma movimentação encontrada.";
        return;
    }

    filtradas.sort((a, b) => {
        return b.data.localeCompare(a.data) || b.id - a.id;
    });

    lista.innerHTML = filtradas.map(m => `
        <article class="movimento-item ${m.tipo}">
            <h3>${escapar(m.descricao)}</h3>
            <p class="${m.tipo === "entrada" ? "valor-entrada" : "valor-saida"}">
                ${m.tipo === "entrada" ? "+" : "-"} ${dinheiro(m.valor)}
            </p>
            <p>Categoria: ${escapar(m.categoria)}</p>
            <p>Tipo: ${m.tipo === "entrada" ? "Entrada" : "Saída"}</p>
            <p>Conta: ${m.conta === "empresa" ? "Empresa" : "Pessoal"}</p>
            <p>Data: ${formatarData(m.data)}</p>
            <button type="button" class="btn-excluir"
                data-excluir-movimento="${m.id}">
                Excluir movimentação
            </button>
        </article>
    `).join("");
}

elemento("pesquisaMovimentacao").addEventListener("input", atualizarHistorico);
elemento("filtroTipo").addEventListener("change", atualizarHistorico);
elemento("filtroCategoria").addEventListener("change", atualizarHistorico);
elemento("filtroConta").addEventListener("change", atualizarHistorico);

// ==========================================
// ASSINATURAS
// ==========================================

elemento("formulario").addEventListener("submit", evento => {
    evento.preventDefault();

    const nome = elemento("nome").value.trim();
    const valor = Number(elemento("valor").value);
    const data = elemento("data").value;

    if (!nome || nome.length > 100 || !valorValido(valor) || !dataLocal(data)) {
        alert("Dados inválidos. Confira nome, valor e data.");
        return;
    }

    if (assinaturaEmEdicao !== null) {
        const assinatura = assinaturas.find(a => a.id === assinaturaEmEdicao);

        if (!assinatura) {
            assinaturaEmEdicao = null;
            alert("Assinatura não encontrada.");
            return;
        }

        const anterior = { ...assinatura };

        Object.assign(assinatura, { nome, valor, data });

        if (!salvarDados()) {
            Object.assign(assinatura, anterior);
            return;
        }

        assinaturaEmEdicao = null;
        elemento("btnSalvarAssinatura").textContent = "Adicionar assinatura";

    } else {
        assinaturas.push({
            id: novoId(assinaturas),
            nome,
            valor,
            data
        });

        if (!salvarDados()) {
            assinaturas.pop();
            return;
        }
    }

    evento.target.reset();
    atualizarSistema();
});

// ==========================================
// LISTA DE ASSINATURAS
// ==========================================

function atualizarAssinaturas() {
    const lista = elemento("assinaturas");

    if (!assinaturas.length) {
        lista.textContent = "Nenhuma assinatura cadastrada.";
        return;
    }

    lista.innerHTML = assinaturas.map(a => `
        <article class="assinatura-item">
            <h3>${escapar(a.nome)}</h3>
            <p>Mensalidade: ${dinheiro(a.valor)}</p>
            <p>Renovação: ${formatarData(a.data)}</p>
            <button type="button" class="btn-editar"
                data-editar-assinatura="${a.id}">Editar</button>
            <button type="button" class="btn-excluir"
                data-excluir-assinatura="${a.id}">Excluir</button>
        </article>
    `).join("");
}

// ==========================================
// EDIÇÃO E EXCLUSÃO
// ==========================================

document.addEventListener("click", evento => {
    if (!(evento.target instanceof Element)) return;

    const botao = evento.target.closest("button");
    if (!botao) return;

    if (botao.dataset.editarAssinatura) {
        const id = Number(botao.dataset.editarAssinatura);
        const assinatura = assinaturas.find(a => a.id === id);

        if (!assinatura) return;

        elemento("nome").value = assinatura.nome;
        elemento("valor").value = assinatura.valor;
        elemento("data").value = assinatura.data;

        assinaturaEmEdicao = id;
        elemento("btnSalvarAssinatura").textContent = "Salvar alterações";

        document.querySelector('[data-page="assinaturas"]').click();

        elemento("formulario").scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    }

    if (botao.dataset.excluirAssinatura) {
        const id = Number(botao.dataset.excluirAssinatura);

        if (!confirm("Deseja excluir esta assinatura?")) return;

        const anterior = assinaturas;
        assinaturas = assinaturas.filter(a => a.id !== id);

        if (!salvarDados()) {
            assinaturas = anterior;
            return;
        }

        if (assinaturaEmEdicao === id) {
            assinaturaEmEdicao = null;
            elemento("formulario").reset();
            elemento("btnSalvarAssinatura").textContent = "Adicionar assinatura";
        }

        atualizarSistema();
    }

    if (botao.dataset.excluirMovimento) {
        const id = Number(botao.dataset.excluirMovimento);

        if (!confirm("Deseja excluir esta movimentação?")) return;

        const anterior = movimentacoes;
        movimentacoes = movimentacoes.filter(m => m.id !== id);

        if (!salvarDados()) {
            movimentacoes = anterior;
            return;
        }

        atualizarSistema();
    }
});

// ==========================================
// ALERTAS DE RENOVAÇÃO
// ==========================================

function atualizarAlertas() {
    const lista = elemento("alertas");
    const hoje = dataHoje();

    const alertas = assinaturas.map(a => ({
        ...a,
        diferenca: diferencaDias(hoje, a.data)
    })).filter(a => a.diferenca !== null && a.diferenca <= 7);

    if (!alertas.length) {
        lista.textContent = "Nenhum alerta no momento.";
        return;
    }

    alertas.sort((a, b) => a.diferenca - b.diferenca);

    lista.innerHTML = alertas.map(a => {
        const mensagem = a.diferenca < 0
            ? "Renovação atrasada!"
            : a.diferenca === 0
                ? "Renovação hoje!"
                : `Renovação em ${a.diferenca} dia(s).`;

        return `
            <div class="${a.diferenca < 0 ? "atrasado" : ""}">
                <strong>${escapar(a.nome)}</strong> — ${mensagem}
            </div>
        `;
    }).join("");
}

// ==========================================
// FILTRO DE RELATÓRIOS
// ==========================================

function mesAtual() {
    const hoje = new Date();

    return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}`;
}

elemento("filtroPeriodo").value = mesAtual();
elemento("filtroPeriodo").addEventListener("change", atualizarRelatorios);

// ==========================================
// RELATÓRIOS FINANCEIROS
// ==========================================

function atualizarRelatorios() {
    const periodo = elemento("filtroPeriodo").value;

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(periodo)) return;

    const [ano, mes] = periodo.split("-").map(Number);

    const movimentos = movimentacoes.filter(m => {
        return (
            m.conta === "empresa" &&
            m.data.startsWith(periodo)
        );
    });

    const entradas = movimentos
        .filter(m => m.tipo === "entrada")
        .reduce((soma, m) => soma + m.valor, 0);

    const saidas = movimentos
        .filter(m => m.tipo === "saida")
        .reduce((soma, m) => soma + m.valor, 0);

    elemento("entradasMes").textContent = dinheiro(entradas);
    elemento("saidasMes").textContent = dinheiro(saidas);
    elemento("resultadoMes").textContent = dinheiro(entradas - saidas);

    const maior = movimentos.reduce((atual, m) => {
        return !atual || m.valor > atual.valor ? m : atual;
    }, null);

    elemento("contaDestaque").textContent = maior
        ? `${maior.descricao} — ${dinheiro(maior.valor)}`
        : "Nenhuma";

    const total = entradas + saidas;
    const percentualEntrada = total ? entradas / total * 100 : 0;
    const percentualSaida = total ? saidas / total * 100 : 0;

    elemento("barraEntradas").style.width = `${percentualEntrada}%`;
    elemento("barraSaidas").style.width = `${percentualSaida}%`;

    elemento("percentualEntradas").textContent = `${Math.round(percentualEntrada)}%`;
    elemento("percentualSaidas").textContent = `${Math.round(percentualSaida)}%`;

    atualizarRelatorioCategorias(movimentos);
}

// ==========================================
// RELATÓRIO POR CATEGORIA
// ==========================================

function atualizarRelatorioCategorias(movimentos) {
    const saidas = movimentos.filter(m => m.tipo === "saida");
    const agrupadas = {};

    saidas.forEach(m => {
        agrupadas[m.categoria] = (agrupadas[m.categoria] || 0) + m.valor;
    });

    const categorias = Object.entries(agrupadas)
        .sort((a, b) => b[1] - a[1]);

    const total = saidas.reduce((soma, m) => soma + m.valor, 0);

    const maior = categorias[0];

    elemento("maiorCategoria").textContent = maior
        ? `Maior gasto: ${maior[0]} — ${dinheiro(maior[1])}`
        : "Nenhum gasto registrado neste mês.";

    const lista = elemento("relatorioCategorias");

    if (!categorias.length) {
        lista.textContent = "Nenhuma categoria com gastos.";
        return;
    }

    lista.innerHTML = categorias.map(([nome, valor]) => {
        const percentual = total ? valor / total * 100 : 0;

        return `
            <div class="categoria-item">
                <strong>${escapar(nome)}</strong>
                <span>${dinheiro(valor)} — ${percentual.toFixed(1).replace(".", ",")}%</span>
                <div class="categoria-barra">
                    <span style="width:${percentual}%"></span>
                </div>
            </div>
        `;
    }).join("");
}

// ==========================================
// ATUALIZAÇÃO GERAL
// ==========================================

function atualizarSistema() {
    atualizarVisaoGeral();
    atualizarSaldos();
    atualizarHistorico();
    atualizarAssinaturas();
    atualizarAlertas();
    atualizarRelatorios();
}

// ==========================================
// INICIALIZAÇÃO
// ==========================================

preencherCategorias();
preencherFiltroCategorias();
atualizarSistema();

// Atualiza as telas caso os dados mudem em outra aba.
window.addEventListener("storage", evento => {
    if (evento.key === "assinaturas" || evento.key === "movimentacoes") {
        assinaturas = validarAssinaturas(carregarDados("assinaturas"));
        movimentacoes = validarMovimentacoes(carregarDados("movimentacoes"));
        atualizarSistema();
    }
});
