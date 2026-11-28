describe('Revalidação do estoque na finalização da compra (RN0032)', () => {

    let vprId;           
    let estoqueOriginal;   

    function consultar(sql, valores = []) {
        return cy.task('db:query', { sql, valores });
    }

    beforeEach(() => {
        vprId = undefined;
        estoqueOriginal = undefined;

        // Estado limpo: sem itens nos carrinhos e sem unidades bloqueadas
        consultar('DELETE FROM item_carrinho');
        consultar('UPDATE carrinho SET crr_expiraEm = NULL, crr_avisadoEm = NULL');
        consultar('UPDATE estoque SET est_bloqueado = 0');

        cy.visit('https://pontocertoweb.netlify.app/login');
        cy.get('#btn-entrar').click();
        cy.url().should('not.include', '/login');
    });

    // Devolve o estoque ao valor original e recalcula o bloqueio
    afterEach(() => {
        if (vprId !== undefined && estoqueOriginal !== undefined) {
            consultar('UPDATE estoque SET est_quantidade = ? WHERE est_vpr_id = ?', [estoqueOriginal, vprId]);
        }
        consultar('UPDATE estoque SET est_bloqueado = 0');
    });

    // Adiciona o primeiro produto, vai ao carrinho, aumenta para 2 unidades
    // e guarda a variação e o estoque original
    function prepararCarrinhoComDuasUnidades() {
        cy.visit('https://pontocertoweb.netlify.app');
        cy.get('.card-produto').eq(0).within(() => {
            cy.get('img[alt="detalhes"]').click();
        });
        cy.get('#seletor-cor-atual').click();
        cy.get('#seletor-cor-lista').invoke('css', 'display', 'flex');
        cy.get('.seletor-cor-item').first().click();
        cy.get('#seletor-cor-lista').invoke('css', 'display', 'none');
        cy.get('.adicionar').click();
        cy.get('.btn-modal-abrir').click();
        cy.get('.btn-modal-fechar').click();
        cy.get('.comprar').click();
        cy.url().should('include', '/carrinho');

        cy.get('.produto-linha').first().find('.botao-aumentar').click();
        cy.get('.produto-linha').first().find('.quantidade-valor').should('have.text', '2');

        cy.get('.produto-linha').first().invoke('attr', 'data-vpr-id').then((id) => {
            vprId = Number(id);
        });

        // cy.then adia a leitura de vprId para o momento em que o comando roda
        cy.then(() => consultar('SELECT est_quantidade FROM estoque WHERE est_vpr_id = ?', [vprId]))
            .then((linhas) => {
                estoqueOriginal = linhas[0].est_quantidade;
            });
    }

    function definirEstoque(quantidade) {
        cy.then(() => consultar('UPDATE estoque SET est_quantidade = ? WHERE est_vpr_id = ?', [quantidade, vprId]));
    }

    function finalizarCompra() {
        cy.get('.botao-continuar').click();

        cy.get('.linha-enderecos').eq(0).within(() => {
            cy.get('input[type="radio"]').check();
        });

        cy.get('#lista-cartoes').eq(0).within(() => {
            cy.get('input[type="checkbox"]').check();
        });

        cy.get('.btn-modal-abrir').click();
    }

    function bloqueadoNoBanco() {
        return cy.then(() => consultar('SELECT est_bloqueado FROM estoque WHERE est_vpr_id = ?', [vprId]))
            .then((linhas) => Number(linhas[0].est_bloqueado));
    }

    it('Ajusta a quantidade e alerta o cliente quando o estoque diminui (RN0032)', () => {
        prepararCarrinhoComDuasUnidades();

        // O estoque cai de 2 para 1 depois de o item entrar no carrinho
        definirEstoque(1);

        finalizarCompra();

        // O cliente volta ao carrinho com o alerta e a quantidade corrigida
        cy.url({ timeout: 10000 }).should('include', '/carrinho');
        cy.get('#toast', { timeout: 10000 }).should('contain.text', 'ajustada de 2 para 1');
        cy.get('.produto-linha').should('have.length', 1)
            .first().find('.quantidade-valor').should('have.text', '1');

        // O que sobrou do bloqueio corresponde à nova quantidade
        bloqueadoNoBanco().should('eq', 1);
    });

    it('Remove o item indisponível e alerta o cliente (RN0032)', () => {
        prepararCarrinhoComDuasUnidades();

        // O produto fica indisponível depois de entrar no carrinho
        definirEstoque(0);

        finalizarCompra();

        cy.url({ timeout: 10000 }).should('include', '/carrinho');
        cy.get('#toast', { timeout: 10000 }).should('contain.text', 'ficou indisponível e foi removido');
        cy.get('.produto-linha').should('not.exist');
        cy.contains('.mensagem-vazio', 'Seu carrinho está vazio.');

        // Todo o bloqueio do item foi devolvido
        bloqueadoNoBanco().should('eq', 0);
    });

    it('Segue normalmente quando o estoque não mudou', () => {
        prepararCarrinhoComDuasUnidades();

        finalizarCompra();

        cy.contains('Compra realizada com sucesso!', { timeout: 10000 }).should('be.visible');
    });

});