const botaoAbrir = document.getElementById('abrir-chatbot');
const botaoFechar = document.getElementById('fechar-chatbot');
const chatbot = document.getElementById('chatbot');

const campoMensagem = document.getElementById('campo-mensagem');
const listaMensagens = document.getElementById('lista-mensagens');
const botaoEnviar = document.getElementById('botao-enviar');

const clienteId = localStorage.getItem('clienteId');

let sessaoId = null; 

botaoAbrir.addEventListener('click', function () {
    chatbot.classList.add('aberto');
});

botaoFechar.addEventListener('click', function () {
    chatbot.classList.remove('aberto');
});

const URL_PRODUTO = 'https://pontocertoweb.netlify.app/detalhes.html?id=';

function renderizarMarkdown(texto) {
    // troca (produto:12) pela URL real ANTES de sanitizar
    const comLinks = texto.replace(/\]\(produto:(\d+)\)/g, `](${URL_PRODUTO}$1)`);
    return DOMPurify.sanitize(marked.parse(comLinks, { breaks: true }));
}

function adicionarMensagemUsuario(texto) {
    const novaMensagem = document.createElement('li');
    novaMensagem.classList.add('mensagem', 'mensagem-usuario');

    const p = document.createElement('p');
    p.textContent = texto; // textContent evita XSS na mensagem do usuário

    novaMensagem.appendChild(p);
    listaMensagens.appendChild(novaMensagem);
    listaMensagens.scrollTop = listaMensagens.scrollHeight;
}

function adicionarMensagemBot(texto, mensagemId) {
    const novaMensagem = document.createElement('li');
    novaMensagem.classList.add('mensagem', 'mensagem-bot');

    let htmlFeedback = '';
    if (mensagemId) {
        htmlFeedback = `
            <div class="feedback-container" data-msg-id="${mensagemId}">
                <span>Esta resposta foi útil?</span>
                <div class="feedback-acoes">
                    <button type="button" class="btn-feedback" onclick="enviarFeedback(${mensagemId}, 'util', this)">👍 Sim</button>
                    <button type="button" class="btn-feedback" onclick="enviarFeedback(${mensagemId}, 'nao_util', this)">👎 Não</button>
                </div>
            </div>
        `;
    }

    novaMensagem.innerHTML = `
    <div class="conteudo-bot">
        <div class="texto-bot">${renderizarMarkdown(texto)}</div>
        ${htmlFeedback}
    </div>
`;
 
    listaMensagens.appendChild(novaMensagem);
    listaMensagens.scrollTop = listaMensagens.scrollHeight;
}

async function enviarFeedback(mensagemId, feedback, elementoBotao) {
    const cliId = Number(clienteId);

    if (!cliId) {
        alert('Faça login para avaliar a resposta.');
        return;
    }

    try {
        const resposta = await fetch('http://localhost:3000/api/chat/feedback', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                cliId,
                mensagemId,
                feedback
            })
        });

        const dados = await resposta.json();

        if (resposta.ok) {
            const container = elementoBotao.closest('.feedback-container');
            container.innerHTML = `<span class="feedback-sucesso">✔ Feedback (${feedback === 'util' ? 'Útil' : 'Não útil'}) registrado com sucesso!</span>`;
        } else {
            alert('Erro ao registrar feedback: ' + dados.mensagem);
        }
    } catch (error) {
        console.error('Erro de rede ao enviar feedback:', error);
        alert('Erro de conexão ao enviar feedback.');
    }
}

async function enviarMensagem() {
    const textoDigitado = campoMensagem.value.trim();

    if (textoDigitado === '') {
        return; 
    }

    adicionarMensagemUsuario(textoDigitado);
    campoMensagem.value = ''; 

    const idCarregando = 'carregando-' + Date.now();
    const liCarregando = document.createElement('li');
    liCarregando.id = idCarregando;
    liCarregando.classList.add('mensagem', 'mensagem-bot');
    liCarregando.innerHTML = `<p><em>Pontinho está digitando...</em></p>`;
    listaMensagens.appendChild(liCarregando);
    listaMensagens.scrollTop = listaMensagens.scrollHeight;

    try {
        const respostaServidor = await fetch('http://localhost:3000/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                cliId: clienteId, 
                sessaoId: sessaoId, 
                mensagem: textoDigitado
            })
        });

        if (document.getElementById(idCarregando)) {
            document.getElementById(idCarregando).remove();
        }

        if (!respostaServidor.ok) {
            throw new Error('Erro ao processar a mensagem no servidor.');
        }

        const dados = await respostaServidor.json();

        sessaoId = dados.sessaoId;
        adicionarMensagemBot(dados.texto, dados.mensagemId);

    } catch (error) {
        console.error('Erro:', error);
        if (document.getElementById(idCarregando)) {
            document.getElementById(idCarregando).remove();
        }
        adicionarMensagemBot('Desculpe, ocorreu um erro ao conectar com o assistente. Tente novamente mais tarde.');
    }
}



botaoEnviar.addEventListener('click', enviarMensagem);

campoMensagem.addEventListener('keydown', function (evento) {
    if (evento.key === 'Enter' && !evento.shiftKey) {
        evento.preventDefault();
        enviarMensagem();
    }
});