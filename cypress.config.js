const { defineConfig } = require('cypress');

require('dotenv').config();
const pool = require('./src/config/database');

module.exports = defineConfig({
    e2e: {
        setupNodeEvents(on, config) {
            on('task', {
              
                async 'db:query'({ sql, valores = [] }) {
                    const [resultado] = await pool.execute(sql, valores);

                    return JSON.parse(JSON.stringify(
                        Array.isArray(resultado) ? resultado : { affectedRows: resultado.affectedRows }
                    ));
                }
            });

            return config;
        }
    }
});