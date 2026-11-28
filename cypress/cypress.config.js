const { defineConfig } = require('cypress');

// Carrega o .env (as credenciais do banco ficam nele) e reutiliza o mesmo pool do projeto
require('dotenv').config();
const pool = require('./src/config/database');

module.exports = defineConfig({
    e2e: {
        setupNodeEvents(on, config) {
            on('task', {
                // Executa um SQL no banco a partir dos testes: cy.task('db:query', { sql, valores })
                // ATENÇÃO: use somente em banco de teste ou de desenvolvimento.
                async 'db:query'({ sql, valores = [] }) {
                    const [resultado] = await pool.execute(sql, valores);

                    // SELECT devolve as linhas; UPDATE/DELETE/INSERT devolvem só o resumo.
                    // O JSON.parse/stringify garante que o retorno seja serializável pelo Cypress.
                    return JSON.parse(JSON.stringify(
                        Array.isArray(resultado) ? resultado : { affectedRows: resultado.affectedRows }
                    ));
                }
            });

            return config;
        }
    }
});