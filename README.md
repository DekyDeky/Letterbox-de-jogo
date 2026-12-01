# API – ShelfBox

Documentação dos endpoints da API do **ShelfBox**, sistema de gerenciamento de biblioteca de jogos, com cadastro de usuários, autenticação e gerenciamento de logs de jogos.

## 📋 Sumário

- [Modelos de Dados](#-modelos-de-dados)
- [Usuários e Autenticação](#-usuários-e-autenticação)
  - [Listar Usuários](#1-listar-usuários)
  - [Cadastrar Usuário](#2-cadastrar-usuário)
  - [Login](#3-login)
  - [Logout](#4-logout)
  - [Usuário Autenticado](#5-usuário-autenticado)
- [Logs de Jogos](#-logs-de-jogos)
  - [Listar Todos os Logs](#1-listar-todos-os-logs)
  - [Cadastrar Log](#2-cadastrar-log-de-jogo)
  - [Buscar Log por ID](#3-buscar-log-por-id)
  - [Atualizar Log](#4-atualizar-log-por-id)
  - [Excluir Log](#5-excluir-log-por-id)
  - [Listar Logs por Usuário](#6-listar-logs-por-usuário)
  - [Listar Logs de Outros Usuários](#7-listar-logs-de-outros-usuários)

---

## 📦 Modelos de Dados

### Usuário (User)

| Campo | Tipo | Descrição |
|---|---|---|
| id | number | Identificador único do usuário (`id_user` no banco) |
| username | string | Apelido do usuário (máximo de 50 caracteres) |
| birth | string | Data de nascimento (`YYYY-MM-DD`) |
| email | string | E-mail do usuário (máximo de 255 caracteres) |
| password | string | Senha criptografada (máximo de 255 caracteres |
| data_criacao | DateTime | Data e Hora que a conta foi criada |
| foto | string | Caminho da foto do usuário no sistema |

### Autenticação do Usuário (user_mfa)
| Campo | Tipo | Descrição |
|---|---|---|
| id_user | number | Identificador único do usuário (fk da tabela usuário) |
| segredo | string | token de verificação do MFA |
| ultimo_passo | big int | última informação da janela de tempo para autenticação  |
| falhas | int | quantidades de falhas até bloquear a conta |
| inicio_janela | big int | tempo para desbloqueio da conta |


### Log de Jogo (Logs)

| Campo | Tipo | Descrição |
|---|---|---|
| id | number | Identificador único (`log_id` no banco) |
| jogo | string | Nome do jogo (máximo de 255 caracteres) |
| ultima_vez | string | Data da última vez que jogou (`YYYY-MM-DD`) |
| data_termino | string \| null | Data de término (`YYYY-MM-DD`), opcional |
| analise | string | Análise ou resenha do jogo (máximo de 500 caracteres) |
| nota | number | Nota inteira atribuída ao jogo |
| status | string | Situação atual do jogo |
| id_user | number | ID do usuário proprietário do registro |

**Valores aceitos para `status`:**

- `jogando`
- `finalizado`
- `100`
- `desisti`

### Log com Usuário (LogWithUser)

Estende todos os campos do modelo `Logs`, acrescentando:

| Campo | Tipo | Descrição |
|---|---|---|
| username | string \| null | Apelido do usuário proprietário do registro, obtido através de um `LEFT JOIN` com a tabela `users`. |

---

# 👤 Usuários e Autenticação

## 1. Listar Usuários

Retorna todos os usuários cadastrados, sem expor o campo `password`, ordenados pelo identificador em ordem decrescente.

| Informação | Valor |
|---|---|
| Método | `GET` |
| Rota | `/api/user` |
| Arquivo | `src/app/api/user/route.ts` |

### Resposta – 200 OK

```json
[
  {
    "id": 1,
    "username": "jogador1",
    "birth": "2000-05-10T00:00:00.000Z",
    "email": "jogador1@exemplo.com"
  }
]
```

### Resposta – 500 Internal Server Error

```json
{
  "error": "unhe"
}
```

---

## 2. Cadastrar Usuário

Cria um novo usuário após validar os campos obrigatórios, o formato do e-mail e a confirmação da senha.

A senha é armazenada utilizando hash com **bcrypt**.

| Informação | Valor |
|---|---|
| Método | `POST` |
| Rota | `/api/user/cadastrar` |
| Arquivo | `src/app/api/user/cadastrar/route.ts` |

### Corpo da Requisição

Content-Type: `application/json`

| Campo | Tipo | Obrigatório | Validação |
|---|---|---|---|
| username | string | Sim | Não pode estar vazio após `trim()` |
| birth | string | Sim | Data no formato `YYYY-MM-DD` |
| email | string | Sim | Formato de e-mail válido |
| password | string | Sim | Não pode estar vazio após `trim()` |
| confPassword | string | Sim | Deve ser igual a `password` após `trim()` |
| foto | string | Não | Se existe e é um arquivo válido |

### Exemplo de Requisição

```json
{
  "username": "nome",
  "birth": "2001-01-01",
  "email": "nome@exemplo.com",
  "password": "senha",
  "confPassword": "senha"
}
```

### Resposta – 200 OK

```json
{
  "mensagem": "Usuário cadastrado!"
}
```

### Respostas de Erro

**400 Bad Request**

```json
{
  "erro": "Preencha os campos corretamente."
}
```

```json
{
  "erro": "Email inválido!"
}
```

```json
{
  "erro": "Senhas não conhecidem!"
}
```

**500 Internal Server Error**

```json
{
  "erro": "Não foi possivel realizar Cadastro!"
}
```

---

## 3. Login

Realiza a autenticação do usuário através de `username` e `password`, utilizando autenticação em duas etapas (MFA/TOTP).

O processo utiliza códigos TOTP de 6 dígitos, com período de validade de 30 segundos, armazenando as configurações de autenticação na tabela `user_mfa`.

Após a validação das credenciais e do código, a API gera um cookie de sessão contendo um JWT.

**Configuração necessária:**

A variável de ambiente `MFA_ENCRYPTION_KEY` deve estar configurada com uma chave de 32 bytes em formato hexadecimal.

| Informação | Valor |
|---|---|
| Método | `POST` |
| Rota | `/api/user/login` |
| Arquivo | `src/app/api/user/login/route.ts` |

### Corpo da Requisição

Content-Type: `application/json`

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| username | string | Sim | Nome de usuário |
| password | string | Sim | Senha do usuário |
| codigo | string | Não | Código TOTP de 6 dígitos, obrigatório na segunda etapa |
| cadastro | string | Não | Token JWE de cadastro, obrigatório na confirmação do primeiro cadastro MFA |

O campo `cadastro` aceita até 2048 caracteres e representa um token JWE retornado na etapa de cadastro, válido por 10 minutos.

### Primeira Etapa – Autenticação

```json
{
  "username": "jogador1",
  "password": "minhaSenha123"
}
```

### Resposta – Primeiro Acesso ao MFA

Quando o usuário ainda não possui MFA cadastrado:

**200 OK**

```json
{
  "etapa": "cadastro",
  "chave": "JBSWY3DPEHPK3PXP...",
  "cadastro": "<token_jwe>"
}
```

A resposta fornece a chave Base32 para configuração do autenticador e um token JWE para confirmar o cadastro.

### Resposta – Solicitação de Código

Quando o usuário já possui MFA cadastrado e não envia o campo `codigo`:

**200 OK**

```json
{
  "etapa": "codigo"
}
```

### Segunda Etapa – Verificação TOTP

```json
{
  "username": "jogador1",
  "password": "minhaSenha123",
  "codigo": "123456",
  "cadastro": "<token_se_primeiro_acesso>"
}
```

O campo `cadastro` deve ser enviado quando necessário para confirmar o primeiro cadastro de MFA.

### Resposta – Login Concluído

**200 OK**

```json
{
  "etapa": "concluido",
  "mensagem": "Login feito com sucesso!"
}
```

Após o login, é definido o cookie:

| Propriedade | Valor |
|---|---|
| Nome | `session` |
| Conteúdo | Token JWT |
| HttpOnly | Sim |
| Path | `/` |
| MaxAge | `604800` (7 dias) |
| SameSite | `Lax` |
| Secure | Sim, em produção |

As respostas do fluxo MFA incluem o header:

```http
Cache-Control: no-store
```

### Respostas de Erro

**400 Bad Request**

```json
{
  "erro": "Preencha os campos corretamente."
}
```

```json
{
  "erro": "Informe o código de 6 dígitos."
}
```

```json
{
  "erro": "Configuração do autenticador inválida."
}
```

```json
{
  "erro": "Configuração inválida ou expirada. Volte e inicie novamente."
}
```

**401 Unauthorized**

```json
{
  "erro": "Usuário ou senha incorretos."
}
```

```json
{
  "erro": "Código inválido ou já usado. Confira o código atual no aplicativo."
}
```

**429 Too Many Requests**

Retornado após 3 tentativas incorretas em uma janela de 300 segundos.

```json
{
  "erro": "Muitas tentativas. Tente novamente em alguns minutos."
}
```

**500 Internal Server Error**

```json
{
  "erro": "500: Não foi possível realizar Login"
}
```

---

## 4. Logout

Remove o cookie `session` do navegador, encerrando a sessão autenticada.

| Informação | Valor |
|---|---|
| Método | `POST` |
| Rota | `/api/user/logout` |
| Arquivo | `src/app/api/user/logout/route.ts` |

### Resposta – 200 OK

```json
{
  "mensagem": "Logout realizado."
}
```

---

## 5. Usuário Autenticado

Verifica o cookie `session` e retorna os dados básicos do usuário extraídos do token JWT.

| Informação | Valor |
|---|---|
| Método | `GET` |
| Rota | `/api/user/me` |
| Arquivo | `src/app/api/user/me/route.ts` |

### Resposta – 200 OK

```json
{
  "logado": true,
  "usuario": {
    "id": 1,
    "username": "jogador1"
  }
}
```

### Resposta – 401 Unauthorized

Retornada quando o cookie está ausente, expirado ou inválido.

```json
{
  "logado": false
}
```

---

## 6. Deletar Usuário

Deleta a conta do usuário e todos os seus Logs. Por questões de segurança ele não recebe um id como parametro, apenas o pega nos cookies da sessão.

| Informação | Valor |
|---|---|
| Método | `DELETE` |
| Rota | `/api/user/` |
| Arquivo | `src/app/api/user/route.ts` |

### Resposta – 200 OK

```json
{
  mensagem: "Conta excluída com sucesso!"
}
```

### Resposta – 401 Unauthorized

Retornada quando o usuário não esta logado.

```json
{
  "mensagem": "Você precisa estar logado."
}
```

Retornada quando o cookie está ausente, expirado ou inválido.

```json
{
  "erro": "Sessão inválida."
}
```

Retornado quando informado a senha incorreta.

```json
{
  "erro": "Senha incorreta."
}
```


### Resposta – 400 Bad Request

Usuário não informou uma senha

```json
{
  "erro": "Informe sua senha."
}
```

### Resposta – 404 Bad Request

Usuário não encontrado no banco de dados

```json
{
  "erro": "Usuário não encontrado."
}
```

**500 Internal Server Error**

```json
{
  "erro": "Não foi possível excluir a conta."
}
```

---



# 🎮 Logs de Jogos

## 1. Listar Todos os Logs

Retorna todos os registros cadastrados na tabela `log`, incluindo o campo `ultima_vez`.

Os registros são ordenados pelo identificador `log_id` em ordem decrescente.

| Informação | Valor |
|---|---|
| Método | `GET` |
| Rota | `/api/logs` |
| Arquivo | `src/app/api/logs/route.ts` |

### Resposta – 200 OK

```json
[
  {
    "id": 9,
    "jogo": "Kenshi",
    "ultima_vez": "2026-11-10T00:00:00.000Z",
    "data_termino": "2026-11-10T00:00:00.000Z",
    "analise": "Foda",
    "nota": 10,
    "status": "100",
    "id_user": 1
  }
]
```

### Resposta – 500 Internal Server Error

```json
{
  "error": "Não foi possivel retornar todos os usuários?"
}
```

---

## 2. Cadastrar Log de Jogo

Cria um novo registro de jogo na estante do usuário.

| Informação | Valor |
|---|---|
| Método | `POST` |
| Rota | `/api/logs` |
| Arquivo | `src/app/api/logs/route.ts` |

### Corpo da Requisição

Content-Type: `application/json`

| Campo | Tipo | Obrigatório | Validação |
|---|---|---|---|
| jogo | string | Sim | Não pode estar vazio após `trim()` |
| ultima_vez | string | Sim | Data no formato `YYYY-MM-DD` |
| data_termino | string \| null | Não | Data no formato `YYYY-MM-DD` ou `null` |
| analise | string | Sim | Não pode estar vazio após `trim()` |
| nota | number | Sim | Deve ser um número inteiro |
| status | string | Sim | Deve ser um dos valores aceitos |
| id_user | number | Sim | Deve ser um número inteiro |

### Exemplo de Requisição

```json
{
  "jogo": "Kenshi",
  "ultima_vez": "2026-12-12",
  "data_termino": "2026-12-12",
  "analise": "Foda",
  "nota": 10,
  "status": "100",
  "id_user": 1
}
```

### Resposta – 200 OK

```json
{
  "mensagem": "Jogo cadastrado!"
}
```

### Resposta – 400 Bad Request

```json
{
  "erro": "Preencha os campos corretamente."
}
```

### Resposta – 500 Internal Server Error

```json
{
  "erro": "Não foi possível cadastrar o jogo."
}
```

---

## 3. Buscar Log por ID

Retorna um registro específico utilizando o identificador `log_id`.

| Informação | Valor |
|---|---|
| Método | `GET` |
| Rota | `/api/logs/:id` |
| Arquivo | `src/app/api/logs/[id]/route.ts` |

### Parâmetros de Rota

| Parâmetro | Tipo | Descrição |
|---|---|---|
| id | number | Identificador do log (`log_id`) |

### Exemplo de Requisição

```http
GET /api/logs/9
```

### Resposta – 200 OK

Retorna o objeto encontrado ou `null` caso o registro não exista.

```json
{
  "id": 9,
  "jogo": "Kenshi",
  "ultima_vez": "2026-11-10T00:00:00.000Z",
  "data_termino": "2026-11-10T00:00:00.000Z",
  "analise": "Foda",
  "nota": 10,
  "status": "100",
  "id_user": 1
}
```

### Resposta – 500 Internal Server Error

```json
{
  "error": {}
}
```

---

## 4. Atualizar Log por ID

Atualiza todos os campos editáveis de um registro existente.

As datas `ultima_vez` e `data_termino` são normalizadas utilizando `.split("T")[0]`. A data de término recebe `null` quando ausente.

O campo `nota` é convertido utilizando `Number()`.

| Informação | Valor |
|---|---|
| Método | `PUT` |
| Rota | `/api/logs/:id` |
| Arquivo | `src/app/api/logs/[id]/route.ts` |

### Parâmetros de Rota

| Parâmetro | Tipo | Descrição |
|---|---|---|
| id | number | Identificador do log (`log_id`) |

### Corpo da Requisição

```json
{
  "jogo": "Kenshi 2",
  "ultima_vez": "2026-11-15",
  "data_termino": null,
  "analise": "Rebolando Slow",
  "nota": 10,
  "status": "jogando"
}
```

### Resposta – 200 OK

```json
{
  "message": "Atualizado com sucesso"
}
```

### Resposta – 500 Internal Server Error

```json
{
  "error": "Erro ao atualizar"
}
```

---

## 5. Excluir Log por ID

Remove um registro específico utilizando o identificador `log_id`.

| Informação | Valor |
|---|---|
| Método | `DELETE` |
| Rota | `/api/logs/:id` |
| Arquivo | `src/app/api/logs/[id]/route.ts` |

### Parâmetros de Rota

| Parâmetro | Tipo | Descrição |
|---|---|---|
| id | number | Identificador do log (`log_id`) |

### Exemplo de Requisição

```http
DELETE /api/logs/9
```

### Resposta – 200 OK

```json
{
  "message": "Deletado com sucesso"
}
```

### Resposta – 400 Bad Request

```json
{
  "error": "ID não fornecido"
}
```

### Resposta – 500 Internal Server Error

```json
{
  "error": "Erro ao deletar"
}
```

---

## 6. Listar Logs por Usuário

Retorna todos os registros associados a um usuário específico, utilizando o campo `id_user`.

**Observação:** Esta consulta não inclui o campo `id_user` nos objetos retornados.

| Informação | Valor |
|---|---|
| Método | `GET` |
| Rota | `/api/logs/user/:id` |
| Arquivo | `src/app/api/logs/user/[id]/route.ts` |

### Parâmetros de Rota

| Parâmetro | Tipo | Descrição |
|---|---|---|
| id | number | Identificador do usuário (`id_user`) |

### Exemplo de Requisição

```http
GET /api/logs/user/1
```

### Resposta – 200 OK

```json
[
  {
    "id": 9,
    "jogo": "Kenshi",
    "ultima_vez": "2026-11-10T00:00:00.000Z",
    "data_termino": "2026-11-10T00:00:00.000Z",
    "analise": "Foda",
    "nota": 10,
    "status": "100"
  }
]
```

### Resposta – 500 Internal Server Error

```json
{
  "error": {}
}
```

---

## 7. Listar Logs de Outros Usuários

Retorna os 5 logs mais recentes cadastrados por outros usuários, excluindo os registros pertencentes ao usuário informado.

Os resultados são ordenados pelo campo `log_id` em ordem decrescente.

A consulta utiliza `LEFT JOIN` com a tabela `users` para incluir o nome do usuário responsável por cada registro.

| Informação | Valor |
|---|---|
| Método | `GET` |
| Rota | `/api/logs/others/:id` |
| Arquivo | `src/app/api/logs/others/[id]/route.ts` |

### Parâmetros de Rota

| Parâmetro | Tipo | Descrição |
|---|---|---|
| id | number | Identificador do usuário atual (`id_user`) a ser excluído da busca |

### Exemplo de Requisição

```http
GET /api/logs/others/1
```

### Resposta – 200 OK

```json
[
  {
    "id": 9,
    "jogo": "Kenshi",
    "ultima_vez": "2026-11-10T00:00:00.000Z",
    "data_termino": "2026-11-10T00:00:00.000Z",
    "analise": "Foda",
    "nota": 10,
    "status": "100",
    "id_user": 2,
    "username": "jogador2"
  }
]
```

### Resposta – 500 Internal Server Error

```json
{
  "error": "Não foi possivel ler os Logs"
}
```

---

## 📌 Considerações Finais

Esta documentação descreve os modelos de dados e os endpoints disponibilizados pela API do ShelfBox, contemplando operações de gerenciamento de usuários, autenticação e gerenciamento de registros de jogos.

Os exemplos de requisição e resposta representam os formatos documentados para cada endpoint.
