const pool = require('../config/database');

const STATUS_CONTABILIZADOS = ['APROVADA', 'EM TRANSPORTE', 'ENTREGUE'];

class ChatModel {

    async obterOuCriarSessao(cliId, sessaoId) {
        if (sessaoId) {
            const [rows] = await pool.query(
                `SELECT ses_id AS id
               FROM chat_sessao
              WHERE ses_id = ? AND ses_cli_id = ?`,
                [sessaoId, cliId]
            );
            if (rows.length) return rows[0];
        }

        const [resultado] = await pool.query(
            'INSERT INTO chat_sessao (ses_cli_id) VALUES (?)',
            [cliId]
        );
        return { id: resultado.insertId };
    }

    async salvarMensagem(sessaoId, remetente, conteudo, produtoIds = null) {
        const [resultado] = await pool.query(
            `INSERT INTO chat_mensagem (msg_ses_id, msg_remetente, msg_conteudo, msg_produtos)
             VALUES (?, ?, ?, ?)`,
            [sessaoId, remetente, conteudo, produtoIds ? JSON.stringify(produtoIds) : null]
        );
        return resultado.insertId;
    }
    

    async buscarPedidosRecentes(cliId, limite) {
        const limiteInt = parseInt(limite, 10) || 10;

        const [rows] = await pool.query(
            `SELECT pr.prd_id AS id,
                    pr.prd_nome AS nome,
                    GROUP_CONCAT(DISTINCT c.cat_nome SEPARATOR ', ') AS categoria
               FROM pedidos p
               JOIN status_pedidos sp     ON sp.stp_id = p.ped_stp_id
               JOIN item_pedido ip        ON ip.itm_ped_id = p.ped_id
               JOIN variacao_produto v    ON v.vpr_id = ip.itm_vpr_id
               JOIN produtos pr           ON pr.prd_id = v.vpr_prd_id
               LEFT JOIN produto_categoria pc ON pc.prc_prd_id = pr.prd_id
               LEFT JOIN categorias c         ON c.cat_id = pc.prc_cat_id
              WHERE p.ped_cli_id = ?
                AND sp.stp_status IN (?)
              GROUP BY pr.prd_id, pr.prd_nome
              ORDER BY MAX(p.ped_realizadoEm) DESC
              LIMIT ?`,
            [cliId, STATUS_CONTABILIZADOS, limiteInt]
        );
        return rows;
    }

    async buscarProdutosPorTermos(termos, limite) {
        if (!termos || !termos.length) return [];

        const limiteInt = parseInt(limite, 10) || 10;

        const condicoes = termos
            .map(() => '(pr.prd_nome LIKE ? OR c.cat_nome LIKE ?)')
            .join(' OR ');
        const parametros = termos.flatMap(t => [`%${t}%`, `%${t}%`]);

        const [rows] = await pool.query(
            `SELECT pr.prd_id AS id,
                    pr.prd_nome AS nome,
                    MIN(pr.prd_preco) AS preco,
                    GROUP_CONCAT(DISTINCT c.cat_nome SEPARATOR ', ') AS categoria
               FROM produtos pr
               JOIN variacao_produto v ON v.vpr_prd_id = pr.prd_id
               LEFT JOIN produto_categoria pc ON pc.prc_prd_id = pr.prd_id
               LEFT JOIN categorias c         ON c.cat_id = pc.prc_cat_id
              WHERE ${condicoes}
              GROUP BY pr.prd_id, pr.prd_nome
              LIMIT ?`,
            [...parametros, limiteInt]
        );
        return rows;
    }

    async buscarHistoricoMensagens(sessaoId) {
        const [rows] = await pool.query(
            `SELECT msg_remetente AS remetente, msg_conteudo AS conteudo
                FROM chat_mensagem
                WHERE msg_ses_id = ?
                ORDER BY msg_id DESC
                LIMIT 10`,
            [sessaoId]
        );
        return rows.reverse();
    }

    async salvarFeedback(mensagemId, cliId, feedback) {
        const [resultado] = await pool.query(
            `UPDATE chat_mensagem m
           JOIN chat_sessao s ON s.ses_id = m.msg_ses_id
            SET m.msg_feedback = ?, m.msg_feedbackEm = NOW(), m.msg_feedback_mdv_id = NULL
          WHERE m.msg_id = ? AND s.ses_cli_id = ? AND m.msg_remetente = 'bot'`,
            [feedback, mensagemId, cliId]
        );
        return resultado.affectedRows > 0;
    }

    async buscarRecomendacoes(cliId, limite) {
        const [rows] = await pool.query(
            `SELECT pr.prd_id AS id, pr.prd_nome AS nome, MIN(pr.prd_preco) AS preco
           FROM recomendacao_cliente r
           JOIN produtos pr         ON pr.prd_id = r.rec_prd_id
           JOIN variacao_produto v  ON v.vpr_prd_id = pr.prd_id
          WHERE r.rec_cli_id = ?
            AND r.rec_mdv_id = (SELECT MAX(mdv_id) FROM modelo_versao)
          GROUP BY pr.prd_id, pr.prd_nome, r.rec_score
          ORDER BY r.rec_score DESC
          LIMIT ?`,
            [cliId, limite]
        );
        return rows;
    }

    async buscarVariacoesPorProdutos(produtoIds) {
        if (!produtoIds || !produtoIds.length) return [];

        const [rows] = await pool.query(
            `SELECT v.vpr_prd_id AS produtoId,
                v.vpr_id AS id,
                v.vpr_cor AS cor,
                v.vpr_tamanho AS tamanho,
                e.est_quantidade AS estoque
           FROM variacao_produto v
           JOIN estoque e on est_vpr_id = v.vpr_id
          WHERE v.vpr_prd_id IN (?)
          ORDER BY v.vpr_prd_id, v.vpr_id`,
            [produtoIds]
        );
        return rows;
    }


}

module.exports = { ChatModel };