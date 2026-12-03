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

<img width="1227" height="727" alt="Diagrama da arquitetura do Ponto Certo" src="https://github.com/user-attachments/assets/392b7966-237a-4eff-8001-5cb73c4d0853" />

A aplicação segue uma arquitetura em camadas no fluxo View → Route → Controller → Service → Model. O front-end (View, em HTML, CSS e JavaScript) envia requisições HTTP para a Route, que direciona a chamada ao Controller. Este coordena o fluxo junto à camada de Service, onde ficam as regras de negócio, enquanto o Model realiza a leitura e escrita no banco de dados. Os dados processados retornam em JSON pelo caminho inverso até serem renderizados pela View.

---

## Guia de Instalação e Execução

### Pré-requisitos

- [Node.js](https://nodejs.org/) 18 ou superior (exigido pelo Express 5) e npm
- [MySQL](https://www.mysql.com/) instalado e em execução
- [Python 3](https://www.python.org/) (para os scripts de recomendação)
- [Git](https://git-scm.com/)
- Chave de API do Google Gemini (obtida no [Google AI Studio](https://aistudio.google.com/))

### 1. Obter o código

```bash
git clone https://github.com/MariaElizaPP/Ponto-Certo.git
cd LES_Ponto_Certo
```

### 2. Instalar as dependências

**Node.js:**

```bash
npm install
```

**Python (scripts de recomendação):**

```bash
pip install numpy pymysql
```

<details>
<summary>Dependências do projeto Node.js</summary>

| Tipo | Pacote | Versão |
|---|---|---|
| dependencies | `@google/genai` | ^2.32.0 |
| dependencies | `bcrypt` | ^6.0.0 |
| dependencies | `cors` | ^2.8.6 |
| dependencies | `decimal.js` | ^10.6.0 |
| dependencies | `dotenv` | ^17.4.2 |
| dependencies | `express` | ^5.2.1 |
| dependencies | `mysql2` | ^3.24.2 |
| dependencies | `node-cron` | ^4.6.0 |
| devDependencies | `cypress` | ^16.0.0 |
| devDependencies | `nodemon` | ^3.1.14 |

</details>

### 3. Criar e popular o banco de dados

**Passo 1 – Criar o banco:**

```sql
CREATE DATABASE ponto_certo CHARACTER SET utf8mb4;
```

**Passo 2 – Criar as tabelas:** execute os scripts de criação das tabelas no banco `ponto_certo`.

**Passo 3 – Popular o banco:** execute os scripts de carga de dados.

> Execute os scripts de criação antes dos de carga, pois as cargas dependem das tabelas já existentes.

### 4. Configurar variáveis de ambiente e chaves de API

Crie o arquivo `.env` na raiz do back-end. Ele **não deve ser versionado**: inclua `.env` e `node_modules` no `.gitignore`.

```env
# Servidor
PORT=3000

# Banco de dados
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=sua_senha
DB_NAME=ponto_certo

# Carrinho
# Tempo, em minutos, que os itens ficam bloqueados no carrinho
CARRINHO_TEMPO_BLOQUEIO_MIN=30
# Quanto tempo (em segundos) antes da expiração o cliente é avisado
CARRINHO_AVISO_SEGUNDOS=300

# Google Gemini (assistente virtual)
GEMINI_API_KEY=sua_chave_de_api
```

| Variável | Descrição |
|---|---|
| `PORT` | Porta em que o back-end será executado |
| `DB_HOST` | Endereço do servidor MySQL |
| `DB_USER` | Usuário do MySQL |
| `DB_PASSWORD` | Senha do MySQL |
| `DB_NAME` | Nome do banco de dados (`ponto_certo`) |
| `CARRINHO_TEMPO_BLOQUEIO_MIN` | Tempo, em minutos, de bloqueio dos itens no carrinho |
| `CARRINHO_AVISO_SEGUNDOS` | Antecedência, em segundos, do aviso de expiração do carrinho |
| `GEMINI_API_KEY` | Chave de API do Google Gemini usada pelo assistente virtual |

### 5. Executar o back-end

```bash
npm run dev
```

O servidor ficará disponível em `http://localhost:3000` (ou na porta definida em `PORT`).

### 6. Executar os testes (opcional)

```bash
npx cypress open
```

---

## Publicação (Deploy)

O front-end está publicado no Netlify:

🔗 **https://pontocertoweb.netlify.app/**

Para utilizar a aplicação publicada:

1. Acesse o endereço acima.
2. Execute o back-end localmente, seguindo os passos 1 a 5 deste guia.
3. Mantenha o back-end em execução enquanto utiliza o site.
