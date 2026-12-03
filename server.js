require('dotenv').config();
const {iniciarJobsCarrinho} = require('./src/jobs/carrinhoJob');

const conexao = require('./src/config/database');
const app = require('./app');
const PORTA = process.env.PORT || 3000;

async function testarBanco() {
    try {
        await conexao.query('SELECT 1');

        console.log('MySQL conectado com sucesso!');
    } catch (erro) {
        console.error('Erro ao conectar ao MySQL:', erro.message);
        process.exit(1);
    }
}

async function iniciar(){
    await testarBanco();

    iniciarJobsCarrinho();
    
    app.listen(PORTA, ()=>{
        console.log(`Servidor rodando na porta ${PORTA}`);
    });
}

iniciar();
