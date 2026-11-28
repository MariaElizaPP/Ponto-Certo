

const CORES = ['#6D5960', '#e63946', '#1d3557', '#2a9d8f', '#f4a261', '#6a4c93', '#8d99ae', '#06d6a0', '#ef476f'];
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

const ctx = document.getElementById('myChart').getContext('2d');
const erro = document.getElementById('erro');
const listaCategorias = document.getElementById('listaCategorias');
const todasOpcoes = document.getElementById('todas-opcoes');
let myChart = null;

function preencherAnos(idSelect) {
    const select = document.getElementById(idSelect);
    const anoAtual = new Date().getFullYear();
    for (let a = anoAtual; a >= anoAtual - 3; a--) {
        const opcao = document.createElement('option');
        opcao.value = String(a);
        opcao.textContent = a;
        select.appendChild(opcao);
    }
}
preencherAnos('anoInicio');
preencherAnos('anoFim');

function atualizarDias(sufixo) {
    const select = document.getElementById('dia' + sufixo);
    const mes = Number(document.getElementById('mes' + sufixo).value);
    const ano = Number(document.getElementById('ano' + sufixo).value) || 2024; 

    const totalDias = mes ? new Date(ano, mes, 0).getDate() : 31;
    const diaAnterior = select.value;

    select.innerHTML = '<option value="">Dia</option>';
    for (let d = 1; d <= totalDias; d++) {
        const opcao = document.createElement('option');
        opcao.value = String(d).padStart(2, '0');
        opcao.textContent = d;
        select.appendChild(opcao);
    }

    if (diaAnterior && Number(diaAnterior) <= totalDias) {
        select.value = diaAnterior;
    }
}

['Inicio', 'Fim'].forEach(sufixo => {
    document.getElementById('mes' + sufixo).addEventListener('change', () => atualizarDias(sufixo));
    document.getElementById('ano' + sufixo).addEventListener('change', () => atualizarDias(sufixo));
    atualizarDias(sufixo); 
});

function lerLado(sufixo) {
    return {
        dia: document.getElementById('dia' + sufixo).value,
        mes: document.getElementById('mes' + sufixo).value,
        ano: document.getElementById('ano' + sufixo).value
    };
}

function filtros() {
    const ini = lerLado('Inicio');
    const fim = lerLado('Fim');
    const params = new URLSearchParams();

    if ((ini.mes || ini.dia) && !ini.ano) {
        erro.textContent = 'Selecione o ano de início.';
        return null;
    }
    if ((fim.mes || fim.dia) && !fim.ano) {
        erro.textContent = 'Selecione o ano de fim.';
        return null;
    }
    if ((ini.dia && !ini.mes) || (fim.dia && !fim.mes)) {
        erro.textContent = 'Selecione o mês do dia escolhido.';
        return null;
    }
    if (ini.dia || fim.dia) {
        if (!ini.dia || !ini.mes || !ini.ano || !fim.dia || !fim.mes || !fim.ano) {
            erro.textContent = 'Para filtrar por dia, informe dia, mês e ano do início e do fim.';
            return null;
        }
    }

    if (ini.ano) {
        params.append('dataInicio', `${ini.ano}-${ini.mes || '01'}` + (ini.dia ? `-${ini.dia}` : ''));
    }
    if (fim.ano) {
        params.append('dataFinal', `${fim.ano}-${fim.mes || '12'}` + (fim.dia ? `-${fim.dia}` : ''));
    }

    const selecionadas = [...document.querySelectorAll('.cat-check:checked')].map(c => c.value);
    if (selecionadas.length) params.append('categorias', selecionadas.join(','));

    return params;
}

async function carregarCategorias() {
    const resp = await fetch(`http://localhost:3000/api/categorias`);
    const categorias = await resp.json();

    listaCategorias.innerHTML = categorias.map(c => `
    <div class="item-categoria">
        <input type="checkbox" class="cat-check" id="cat-${c.cat_id}" value="${c.cat_id}">
        <label for="cat-${c.cat_id}">${c.cat_nome}</label>
    </div>
`).join('');
}

// "Selecionar Tudo" marca/desmarca todas
todasOpcoes.addEventListener('change', () => {
    document.querySelectorAll('.cat-check').forEach(c => c.checked = todasOpcoes.checked);
});

// Mantém o "Selecionar Tudo" coerente quando se marca uma por uma
listaCategorias.addEventListener('change', () => {
    const todas = [...document.querySelectorAll('.cat-check')];
    todasOpcoes.checked = todas.length > 0 && todas.every(c => c.checked);
});

async function carregarGrafico() {
    erro.textContent = '';

    const params = filtros();
    if (!params) return;

    const resp = await fetch(`http://localhost:3000/api/dashboard?${params}`);
    const dados = await resp.json();

    if (!resp.ok) {
        erro.textContent = dados.mensagem;
        return;
    }

    const config = {
        type: 'line',
        data: {
            labels: dados.labels,
            datasets: dados.series.map((s, i) => ({
                label: s.categoria,
                data: s.valores,
                fill: false,
                borderColor: CORES[i % CORES.length],
                backgroundColor: CORES[i % CORES.length],
                tension: 0.1
            }))
        },
        options: {
            interaction: { mode: 'nearest', intersect: true },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: dados.granularidade === 'dia' ? 'Período (dia/mês/ano)' : 'Período (mês/ano)'
                    }
                },
                y: {
                    beginAtZero: true,
                    title: { display: true, text: 'Vendas (R$)' },
                    ticks: { callback: (valor) => brl.format(valor) }
                }
            },
            plugins: {
                legend: { position: 'bottom' },
                tooltip: {
                    callbacks: {
                        label: (item) => `${item.dataset.label}: ${brl.format(item.parsed.y)}`
                    }
                }
            }
        }
    };

    if (myChart) myChart.destroy();
    myChart = new Chart(ctx, config);
}

async function exportar() {
    erro.textContent = '';

    const params = filtros();
    if (!params) return;

    const resp = await fetch(`http://localhost:3000/api/exportacao/vendas?${params}`);
    if (!resp.ok) {
        const dados = await resp.json();
        erro.textContent = dados.mensagem;
        return;
    }

    const url = URL.createObjectURL(await resp.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = 'historico-vendas.csv';
    link.click();
    URL.revokeObjectURL(url);
}

document.getElementById('filtrar').addEventListener('click', carregarGrafico);
document.getElementById('exportar').addEventListener('click', exportar);

carregarCategorias();
carregarGrafico();