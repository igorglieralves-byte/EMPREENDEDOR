
"use strict";

// ==========================================
// CONTROLE360 - BACKUP E RESTAURAÇÃO
// VERSÃO 2.0
// ==========================================

const btnExportar = document.getElementById("btnExportar");
const btnImportar = document.getElementById("btnImportar");
const arquivoBackup = document.getElementById("arquivoBackup");
const statusBackup = document.getElementById("statusBackup");

const categoriasBackup = {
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

function mostrarStatus(mensagem) {
    if (statusBackup) statusBackup.textContent = mensagem;
}

// ==========================================
// VALIDADORES
// ==========================================

function dataValidaBackup(data) {
    if (
        typeof data !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(data)
    ) return false;

    const [ano, mes, dia] = data.split("-").map(Number);

    if (ano < 1000 || mes < 1 || mes > 12 || dia < 1 || dia > 31) {
        return false;
    }

    const convertida = new Date(0);
    convertida.setFullYear(ano, mes - 1, dia);

    return (
        convertida.getFullYear() === ano &&
        convertida.getMonth() === mes - 1 &&
        convertida.getDate() === dia
    );
}

function valorValidoBackup(valor) {
    return (
        (typeof valor === "number" ||
            (typeof valor === "string" && valor.trim() !== "")) &&
        Number.isFinite(Number(valor)) &&
        Number(valor) > 0
    );
}

// ==========================================
// PREPARAR REGISTROS
// ==========================================

function prepararAssinaturasBackup(dados) {
    if (!Array.isArray(dados)) {
        throw new Error("Lista de assinaturas inválida.");
    }

    const ids = new Set();
    const resultado = [];

    dados.forEach((item, indice) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
            throw new Error(`Assinatura ${indice + 1}: registro inválido.`);
        }

        const id = Number(item.id);

        if (
            !Number.isSafeInteger(id) ||
            id <= 0 ||
            ids.has(id) ||
            typeof item.nome !== "string" ||
            !item.nome.trim() ||
            item.nome.trim().length > 100 ||
            !valorValidoBackup(item.valor) ||
            !Number.isFinite(Math.round(Number(item.valor) * 100)) ||
            !dataValidaBackup(item.data)
        ) {
            throw new Error(`Assinatura ${indice + 1}: dados inválidos.`);
        }

        ids.add(id);

        resultado.push({
            ...item,
            id,
            nome: item.nome.trim(),
            valor: Number(item.valor)
        });
    });

    return resultado;
}

function prepararMovimentacoesBackup(dados) {
    if (!Array.isArray(dados)) {
        throw new Error("Lista de movimentações inválida.");
    }

    const ids = new Set();
    const resultado = [];

    dados.forEach((item, indice) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
            throw new Error(`Movimentação ${indice + 1}: registro inválido.`);
        }

        const id = Number(item.id);

        if (
            !Number.isSafeInteger(id) ||
            id <= 0 ||
            ids.has(id) ||
            typeof item.descricao !== "string" ||
            !item.descricao.trim() ||
            item.descricao.trim().length > 100 ||
            !valorValidoBackup(item.valor) ||
            !Number.isFinite(Math.round(Number(item.valor) * 100)) ||
            !["entrada", "saida"].includes(item.tipo) ||
            !["empresa", "pessoal"].includes(item.conta) ||
            !dataValidaBackup(item.data)
        ) {
            throw new Error(`Movimentação ${indice + 1}: dados inválidos.`);
        }

        ids.add(id);

        // Backups antigos não possuíam categoria.
        // Registros sem categoria passam para Outros.
        const categoria = categoriasBackup[item.tipo].includes(item.categoria)
            ? item.categoria
            : "Outros";

        resultado.push({
            ...item,
            id,
            descricao: item.descricao.trim(),
            valor: Number(item.valor),
            categoria
        });
    });

    return resultado;
}

// ==========================================
// EXPORTAR
// ==========================================

function exportarBackup() {
    try {
        const assinaturas = prepararAssinaturasBackup(
            JSON.parse(localStorage.getItem("assinaturas") || "[]")
        );

        const movimentacoes = prepararMovimentacoesBackup(
            JSON.parse(localStorage.getItem("movimentacoes") || "[]")
        );

        const backup = {
            aplicativo: "Controle360",
            versaoBackup: 2,
            dataExportacao: new Date().toISOString(),
            assinaturas,
            movimentacoes
        };

        const arquivo = new Blob(
            [JSON.stringify(backup, null, 2)],
            { type: "application/json" }
        );

        const url = URL.createObjectURL(arquivo);
        const link = document.createElement("a");

        link.href = url;
        link.download =
            `controle360-backup-${new Date().toISOString().slice(0, 10)}.json`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

        mostrarStatus("Backup versão 2.0 exportado com sucesso!");

    } catch (erro) {
        console.error("Erro ao exportar:", erro);
        mostrarStatus(`Erro ao exportar: ${erro.message}`);
    }
}

// ==========================================
// RESTAURAR
// ==========================================

async function importarBackup() {
    const arquivo = arquivoBackup?.files?.[0];

    if (!arquivo) {
        mostrarStatus("Selecione um arquivo primeiro.");
        return;
    }

    if (
        arquivo.size === 0 ||
        arquivo.size > 2 * 1024 * 1024 ||
        !arquivo.name.toLowerCase().endsWith(".json")
    ) {
        mostrarStatus("Arquivo inválido ou maior que 2 MB.");
        return;
    }

    try {
        const dados = JSON.parse(await arquivo.text());

        if (
            !dados ||
            typeof dados !== "object" ||
            dados.aplicativo !== "Controle360" ||
            ![1, 2].includes(dados.versaoBackup) ||
            !Array.isArray(dados.assinaturas) ||
            !Array.isArray(dados.movimentacoes)
        ) {
            throw new Error("Formato de backup não reconhecido.");
        }

        const novasAssinaturas = prepararAssinaturasBackup(
            dados.assinaturas
        );

        const novasMovimentacoes = prepararMovimentacoesBackup(
            dados.movimentacoes
        );

        const confirmou = confirm(
            "Atenção! A restauração substituirá os dados atuais.\n\n" +
            "Recomendamos baixar um backup dos dados atuais antes.\n\n" +
            `Assinaturas: ${novasAssinaturas.length}\n` +
            `Movimentações: ${novasMovimentacoes.length}\n\n` +
            "Deseja continuar?"
        );

        if (!confirmou) {
            mostrarStatus("Restauração cancelada.");
            return;
        }

        const antigoA = localStorage.getItem("assinaturas");
        const antigoM = localStorage.getItem("movimentacoes");

        try {
            localStorage.setItem(
                "assinaturas",
                JSON.stringify(novasAssinaturas)
            );

            localStorage.setItem(
                "movimentacoes",
                JSON.stringify(novasMovimentacoes)
            );

        } catch (erro) {
            try {
                if (antigoA === null) localStorage.removeItem("assinaturas");
                else localStorage.setItem("assinaturas", antigoA);

                if (antigoM === null) localStorage.removeItem("movimentacoes");
                else localStorage.setItem("movimentacoes", antigoM);
            } catch (erroRestauracao) {
                console.error("Falha ao recuperar os dados anteriores:", erroRestauracao);
            }

            throw erro;
        }

        mostrarStatus("Backup restaurado com sucesso. Atualizando...");

        window.location.reload();

    } catch (erro) {
        console.error("Erro ao restaurar:", erro);
        mostrarStatus(`Não foi possível restaurar: ${erro.message}`);
    }
}

// ==========================================
// EVENTOS
// ==========================================

if (btnExportar) {
    btnExportar.addEventListener("click", exportarBackup);
}

if (btnImportar) {
    btnImportar.addEventListener("click", importarBackup);
}
