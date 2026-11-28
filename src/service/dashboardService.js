const { DashboardModel } = require('../models/dashboardModel');
const { CategoriaService } = require('./categoriaService');


const pad = (n) => String(n).padStart(2, '0');

function lerData(texto, ehFim) {
    const partes = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(texto);
    if (!partes) return null;

    const ano = Number(partes[1]);
    const mes = Number(partes[2]);
    if (mes < 1 || mes > 12) return null;

    const ultimoDia = new Date(ano, mes, 0).getDate();
    const dia = partes[3] ? Number(partes[3]) : (ehFim ? ultimoDia : 1);
    if (dia < 1 || dia > ultimoDia) return null;

    return {
        ano, mes, dia,
        temDia: Boolean(partes[3]),
        timestamp: new Date(ano, mes - 1, dia).getTime()
    };
}

const formatarData = (ano, mes, dia) => `${ano}-${pad(mes)}-${pad(dia)}`;

class DashboardService {

    async vendas({ categorias, dataInicio, dataFinal }) {
        const hoje = new Date();
        const anoAtual = hoje.getFullYear();
        const mesAtual = hoje.getMonth() + 1;

        let inicio = null;
        let fim = null;

        if (dataInicio) {
            inicio = lerData(dataInicio, false);
            if (!inicio) throw { status: 400, mensagem: 'Data de início inválida.' };
        }
        if (dataFinal) {
            fim = lerData(dataFinal, true);
            if (!fim) throw { status: 400, mensagem: 'Data de fim inválida.' };
        }


        const porDia = Boolean((inicio && inicio.temDia) || (fim && fim.temDia));

        if (!inicio && !fim) {
            const d = new Date(anoAtual, mesAtual - 1 - 11, 1);
            inicio = lerData(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`, false);
            fim = lerData(`${anoAtual}-${pad(mesAtual)}`, true);
        } else if (!fim) {
            const d = new Date(inicio.ano, inicio.mes - 1 + 11, 1);   
            fim = lerData(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`, true);
        } else if (!inicio) {
            const d = new Date(fim.ano, fim.mes - 1 - 11, 1);         
            inicio = lerData(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`, false);
        }
        const qtdMeses = (fim.ano - inicio.ano) * 12 + (fim.mes - inicio.mes) + 1;
        if (qtdMeses < 1 || qtdMeses > 24) {
            throw { status: 400, mensagem: 'O período deve ter entre 1 e 24 meses.' };
        }


        const todasCategorias = await new CategoriaService().listar();
        const nomeCategoria = new Map(todasCategorias.map(c => [c.cat_id, c.cat_nome]));

        let ids = String(categorias || '').split(',').map(Number).filter(id => nomeCategoria.has(id));
        if (!ids.length) {
            ids = todasCategorias.map(c => c.cat_id);
        }
        if (!ids.length) {
            return { granularidade: porDia ? 'dia' : 'mes', labels: [], series: [] };
        }

        const diaSeguinte = new Date(fim.ano, fim.mes - 1, fim.dia + 1);

        const model = new DashboardModel();
        const rows = await model.vendas({
            categorias: ids,
            dataInicio: formatarData(inicio.ano, inicio.mes, inicio.dia),
            dataFimExclusiva: formatarData(
                diaSeguinte.getFullYear(), diaSeguinte.getMonth() + 1, diaSeguinte.getDate()
            ),
            agrupamento: porDia ? 'dia' : 'mes'
        });

        const periodos = [];
        if (porDia) {
            const d = new Date(inicio.ano, inicio.mes - 1, inicio.dia);
            while (d.getTime() <= fim.timestamp) {
                periodos.push({
                    chave: formatarData(d.getFullYear(), d.getMonth() + 1, d.getDate()),
                    rotulo: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
                });
                d.setDate(d.getDate() + 1);
            }
        } else {
            let a = inicio.ano, m = inicio.mes;
            while (a < fim.ano || (a === fim.ano && m <= fim.mes)) {
                periodos.push({ chave: `${a}-${pad(m)}`, rotulo: `${pad(m)}/${a}` });
                m++;
                if (m > 12) { m = 1; a++; }
            }
        }

        const mapa = new Map(rows.map(r => [`${r.cat_id}|${r.periodo}`, Number(r.total)]));

        const series = ids.map(id => ({
            categoriaId: id,
            categoria: nomeCategoria.get(id),
            valores: periodos.map(p => mapa.get(`${id}|${p.chave}`) || 0)
        }));

        return {
            granularidade: porDia ? 'dia' : 'mes',
            labels: periodos.map(p => p.rotulo),
            series
        };
    }
}

module.exports = { DashboardService };