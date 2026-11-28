# Ponto Certo

Sistema e-commerce especializado em aviamentos e produtos de artesanato, com foco em tricô e crochê.

## Objetivo

O **Ponto Certo** é uma plataforma de e-commerce voltada à venda de aviamentos e insumos artesanais, oferecendo uma experiência prática, rápida e intuitiva tanto para artesãos de diferentes níveis quanto para os gestores do sistema.

A aplicação atende ao público de crochê e tricô que busca facilidade no acesso a materiais específicos e kits direcionados para seus projetos, ao mesmo tempo em que permite ao administrador gerenciar o catálogo, os pedidos e a operação da plataforma de forma centralizada.

## Arquitetura e Funcionalidades

O sistema combina uma aplicação web full-stack com um assistente virtual integrado à IA generativa e um motor de recomendação versionado em banco de dados:

- **Catálogo e variações de produtos:** navegação por itens, variações e disponibilidade no catálogo.
- **Pedidos e regras de negócio:** fluxo de compra, controle de status de pedidos e regras de validação.
- **Assistente virtual com IA:** chatbot integrado à API do Google Gemini para apoiar buscas, dúvidas e sugestões no contexto do e-commerce, mantendo o histórico recente da sessão e o registro de feedback.
- **Recomendação personalizada:** geração de ranking de produtos por cliente com base em histórico de compras válidas e feedbacks, além do cálculo de ranking de cliente a partir do perfil de compra.
- **Gestão administrativa:** administração centralizada de pedidos, trocas e análise de vendas.

## Stack Tecnológica

- **Back-end:** Node.js e Express
- **Banco de dados:** MySQL 
- **Inteligência Artificial:** API do Google Gemini
- **Recomendação / Scripts:** Python (`NumPy`, `PyMySQL`)
- **Testes automatizados:** Cypress

## Representação Arquitetural do Projeto

<img width="1227" height="727" alt="image" src="https://github.com/user-attachments/assets/392b7966-237a-4eff-8001-5cb73c4d0853" />

A aplicação segue uma arquitetura em camadas no fluxo View → Route → Controller → Service → Model. O front-end (View, em HTML, CSS e JavaScript) envia requisições HTTP para a Route, que direciona a chamada ao Controller. Este coordena o fluxo junto à camada de Service, onde ficam as regras de negócio, enquanto o Model realiza a leitura e escrita no banco de dados. Os dados processados retornam em JSON pelo caminho inverso até serem renderizados pela View.

