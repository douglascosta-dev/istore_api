# iStore API

> ⚠️ **Projeto em construção** — esta API está em desenvolvimento ativo. Funcionalidades, contratos de endpoints e estrutura do banco podem mudar sem aviso até a primeira versão estável.

API REST para gestão de e-commerce de eletrônicos, construída com [NestJS](https://nestjs.com/), [TypeORM](https://typeorm.io/) e PostgreSQL.

## Status

🚧 Em desenvolvimento — ainda não recomendado para uso em produção.

## Sumário

- [Stack](#stack)
- [Funcionalidades](#funcionalidades)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Pré-requisitos](#pré-requisitos)
- [Instalação](#instalação)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Banco de dados](#banco-de-dados)
- [Executando o projeto](#executando-o-projeto)
- [Documentação da API](#documentação-da-api)
- [Testes](#testes)
- [Scripts disponíveis](#scripts-disponíveis)

## Stack

- **Runtime / Framework:** Node.js + NestJS 11
- **Linguagem:** TypeScript
- **ORM:** TypeORM
- **Banco de dados:** PostgreSQL
- **Autenticação:** JWT (Passport) + estratégia local
- **Validação:** class-validator / class-transformer
- **Documentação:** Swagger (OpenAPI)
- **E-mail:** Nodemailer
- **Hash de senha:** bcrypt

## Funcionalidades

- Autenticação com JWT (login, refresh token, esqueci/redefinir senha, alterar senha)
- Controle de acesso baseado em **roles** (`admin`, `team`, `client`) e **permissions** granulares (`create:user`, `read:user`, etc.)
- Guards de JWT e de permissões, com decorator `@Public()` para rotas abertas
- CRUD de usuários, endereços, telefones, roles, permissions e role-permissions
- Gestão de categorias com ordenação, status e vínculo de imagem
- Upload de imagens únicas e em lote (`multipart/form-data`) para categorias, produtos e tickets
- Cadastro público de cliente (`POST /users/client`)
- Paginação padronizada via helper e DTOs reutilizáveis
- Migrations e seeds via TypeORM CLI
- Envio de e-mail (recuperação de senha)

## Estrutura do projeto

```
src/
├── app.module.ts
├── main.ts
├── common/
│   ├── constants/        # Listas de permissões por role (admin, team, seller, client, dev)
│   ├── decorators/       # @Public, @RequirePermissions
│   ├── dto/              # PaginationDTO, PaginationMetaDTO
│   ├── guards/           # JwtGuard, PermissionGuard
│   ├── helpers/          # paginação, role-permission
│   ├── interfaces/       # PaginatedResponse, PaginationMeta
│   └── services/         # EmailService
├── database/
│   ├── data-source.ts
│   ├── migrations/
│   └── seeds/            # roles, permissions, role-permission, runner (seed.ts)
└── modules/
    ├── auth/             # login, refresh, change/forget/reset password
    ├── users/
    ├── roles/
    ├── permissions/
    ├── role_permissions/
    ├── categories/
    ├── cellphones/
    ├── address/
    └── images/           # upload de imagens única e em lote
```

## Pré-requisitos

- Node.js 20+
- npm 10+
- PostgreSQL 14+

## Instalação

```bash
git clone <repo-url>
cd istore_api
npm install
```

## Variáveis de ambiente

Copie o arquivo de exemplo e preencha com seus valores:

```bash
cp .env.example .env
```

Variáveis utilizadas:

| Variável       | Descrição                                            |
| -------------- | ---------------------------------------------------- |
| `DB_HOST`      | Host do PostgreSQL                                   |
| `DB_PORT`      | Porta do PostgreSQL (ex.: `5432`)                    |
| `DB_USERNAME`  | Usuário do banco                                     |
| `DB_PASSWORD`  | Senha do banco                                       |
| `DB_NAME`      | Nome do banco                                        |
| `JWT_SECRET`   | Segredo usado para assinar os tokens JWT             |
| `JWT_ACCESS`   | Tempo de expiração do access token (ex.: `15m`)      |
| `JWT_REFRESH`  | Tempo de expiração do refresh token (ex.: `7d`)      |
| `EMAIL_USER`   | Usuário SMTP usado pelo Nodemailer                   |
| `EMAIL_PASS`   | Senha/App password SMTP                              |
| `PORT`         | (opcional) Porta da API. Padrão: `3000`              |

## Banco de dados

O projeto usa migrations e seeds. `synchronize` está desabilitado — sempre rode as migrations.

```bash
# Gerar uma nova migration a partir das entidades
npm run migration:generate --name=NomeDaMigration

# Aplicar as migrations pendentes
npm run migration:run

# Reverter a última migration
npm run migration:revert

# Popular tabelas iniciais (roles, permissions, role-permissions)
npm run seed
```

## Executando o projeto

```bash
# desenvolvimento
npm run start

# desenvolvimento com hot-reload
npm run start:dev

# debug
npm run start:debug

# produção (após npm run build)
npm run build
npm run start:prod
```

A API sobe por padrão em `http://localhost:3000`.

## Documentação da API

### Swagger / OpenAPI (Interativo)

A documentação interativa gerada pelo Swagger com todos os endpoints, DTOs, schemas e códigos de retorno HTTP fica disponível em:

```
http://localhost:3000/api
```

#### Como testar endpoints protegidos no Swagger UI:
> ℹ️ O acesso à página do Swagger é livre e público para consulta. A autenticação abaixo é necessária apenas ao executar requisições em rotas protegidas diretamente pela interface.

1. Realize o login em `POST /auth/login` informando e-mail e senha para obter o `accessToken`.
2. Clique no botão **Authorize** (com ícone de cadeado no canto superior direito da página do Swagger).
3. No campo de valor, insira o token JWT gerado e confirme clicando em **Authorize**.
4. Agora você pode clicar em **"Try it out"** e testar as rotas protegidas com seu token ativo.

---

### Requisições REST Client (.http)

A pasta [http/](http/) também contém arquivos `.http` para testes rápidos via extensão REST Client do VS Code:

- [http/auth/auth.http](http/auth/auth.http)
- [http/users/user.http](http/users/user.http)
- [http/roles/role.http](http/roles/role.http)
- [http/permissions/permission.http](http/permissions/permission.http)
- [http/role_permissions/role_permission.http](http/role_permissions/role_permission.http)
- [http/categories/categories.http](http/categories/categories.http)
- [http/cellphones/cellphones.http](http/cellphones/cellphones.http)
- [http/address/address.http](http/address/address.http)

## Testes

A suíte usa Jest. Execute os comandos na raiz do projeto após instalar as
dependências.

### Testes unitários

Os arquivos `src/**/*.spec.ts` testam os serviços com dependências simuladas,
como os repositórios do TypeORM. Os testes unitários rodam sem PostgreSQL e sem
iniciar a API.

```bash
# Executar a suíte unitária
npm run test

# Reexecutar os testes conforme os arquivos mudam
npm run test:watch

# Gerar o relatório de cobertura dos testes unitários
npm run test:cov

# Executar apenas os testes unitários de autenticação
npm run test -- --runTestsByPath src/modules/auth/auth.service.spec.ts
```

O relatório de cobertura fica em `coverage/`.

### Testes end-to-end

Os arquivos `test/*.e2e-spec.ts` enviam requisições HTTP com Supertest para uma
instância NestJS conectada a um PostgreSQL real. Eles exercitam rotas,
validação, autenticação, permissões e persistência. O Jest inicia e encerra
a aplicação durante a execução.

Antes de rodar a suíte, confirme os requisitos do PostgreSQL.

- O servidor deve estar em execução e o comando `psql` deve estar disponível no
  PATH.
- Configure `DB_HOST`, `DB_PORT`, `DB_USERNAME` e `DB_PASSWORD` no `.env`. O
  usuário de `DB_USERNAME` deve existir e será o proprietário do banco de teste.
- O `psql` precisa conectar ao banco administrativo `postgres` no mesmo servidor,
  com uma conta capaz de criar e remover bancos e atribuir sua propriedade a
  `DB_USERNAME`. Por padrão, o runner usa o usuário `postgres` e a conexão local
  padrão do `psql`. Se necessário, ajuste `PGUSER`, `PGHOST` e `PGPORT`. Como a
  conexão é feita sem prompt, configure a autenticação previamente, por exemplo
  em `.pgpass`.

```bash
# Conferir a conexão que o runner usa para criar o banco
psql -X -w -U "${PGUSER:-postgres}" -d postgres -c 'SELECT current_user;'

# Executar todos os testes e2e
npm run test:e2e

# Executar somente os testes e2e de autenticação
npm run test:e2e -- --runTestsByPath test/auth.e2e-spec.ts
```

Cada execução cria um banco `istore_e2e_*`, aplica as migrations, roda os seeds
e gera chaves JWT para os testes. Ao final da suíte, o Jest remove o banco
temporário. Durante a execução, a aplicação usa o nome desse banco no lugar
de `DB_NAME`, preservando o banco de desenvolvimento.

## Scripts disponíveis

| Script                  | Descrição                                  |
| ----------------------- | ------------------------------------------ |
| `npm run start`         | Inicia a aplicação                         |
| `npm run start:dev`     | Inicia em modo watch                       |
| `npm run start:prod`    | Executa o build de produção                |
| `npm run build`         | Compila o projeto                          |
| `npm run lint`          | Executa o ESLint com `--fix`               |
| `npm run format`        | Formata o código com Prettier              |
| `npm run migration:run` | Aplica migrations pendentes                |
| `npm run seed`          | Roda os seeds do banco                     |
| `npm run test`          | Roda os testes unitários                   |
| `npm run test:watch`    | Reexecuta os testes unitários durante a edição |
| `npm run test:cov`      | Gera o relatório de cobertura unitária     |
| `npm run test:e2e`      | Roda os testes HTTP em um PostgreSQL temporário |
