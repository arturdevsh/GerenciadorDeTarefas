# Deploy do Tarefas: passo a passo

Arquitetura em produção:

```
Navegador ──► Vercel (front React)  ──►  Render (API Express)  ──►  Neon (PostgreSQL)
              VITE_API_URL                CORS_ORIGIN, JWT_SECRET      connection string
                                          DATABASE_URL
```

- **Front:** https://gerenciador-de-tarefas-eta-smoky.vercel.app
- **Repositório:** https://github.com/arturdevsh/GerenciadorDeTarefas

---

## 1. Banco de dados: Neon

1. Entre em neon.tech com o GitHub e crie um projeto (região AWS São Paulo).
2. Clique em **Connect**, deixe **Connection pooling** ligado e copie a connection string (`postgresql://...-pooler...?sslmode=require`).
3. Guarde a string. **Nunca** cole em chat, print ou commit: ela contém a senha.

**Por quê:** o Neon é um Postgres gerenciado (backup, atualizações e disponibilidade ficam com ele). O *pooler* reaproveita conexões, o que é importante porque a API no plano grátis reinicia com frequência. O `sslmode=require` criptografa a conexão.

> As tabelas são criadas sozinhas: a API roda `CREATE TABLE IF NOT EXISTS` ao iniciar (`ensureDatabase` em `server/index.js`).

## 2. API: Render

O arquivo `render.yaml` na raiz do repositório é um *Blueprint*: ele descreve o serviço (pasta `server/`, `npm ci`, `node index.js`, plano free, health check em `/`).

1. Entre em render.com com o GitHub.
2. **+ New → Blueprint** → escolha `GerenciadorDeTarefas`.
3. **Blueprint Name:** `tarefas`. **Branch:** `master`. **Blueprint Path:** vazio.
4. Em *Review Blueprint configurations*, preencha:
   - `DATABASE_URL`: a connection string do Neon
   - `CORS_ORIGIN`: `https://gerenciador-de-tarefas-eta-smoky.vercel.app` (sem `/` no final)
5. **Deploy Blueprint** e espere o status **Live**.
6. Abra a URL do serviço: deve aparecer `{"status":"ok","message":"Tarefas API"}`.

Variáveis que o Blueprint já define: `JWT_SECRET` (gerado automaticamente), `DATABASE_SSL=true`, `TRUST_PROXY=true`, `NODE_VERSION=22`.

**Por quê:** segredos ficam só no back-end. A API se recusa a subir sem `DATABASE_URL` e sem um `JWT_SECRET` de 32+ caracteres (`server/config.js`). `TRUST_PROXY` faz o rate limit enxergar o IP real do usuário atrás do proxy do Render.

> No plano grátis a API dorme após 15 min sem uso; o primeiro acesso depois disso leva ~50 s.

## 3. Front: Vercel

1. Vercel → projeto → **Settings → Environment Variables**.
2. `VITE_API_URL` = URL do Render (sem `/` no final), ambiente **Production** (e Preview). Tipo **Config**, não Secret.
3. **Deployments → ⋯ → Redeploy**. Variáveis `VITE_` são embutidas no JavaScript na hora do build, então todo ajuste exige redeploy.
4. Abra o site, **Ctrl + Shift + R**, crie uma conta (senha 8+ caracteres) e adicione uma tarefa.

**Por quê:** tudo com prefixo `VITE_` vai para o navegador e qualquer um vê. Por isso ali só vai a URL pública da API, nunca senha ou chave. O `vercel.json` faz todas as rotas (ex.: `/tasks/2`) servirem o `index.html`, senão recarregar a página dá 404.

## 4. Trocar uma senha que vazou

1. Neon → **Roles → neondb_owner → Reset password** → copie a nova connection string.
2. Render → `tarefas-api` → **Environment → Edit** → substitua `DATABASE_URL` → **Save, rebuild, and deploy**.

---

## Problemas que encontramos (e a causa)

| Sintoma | Causa | Correção |
|---|---|---|
| Build quebrava na Vercel/AWS | `import Input from './input'` com arquivo `Input.jsx`; Linux diferencia maiúsculas | Corrigir o import |
| `ERR_CONNECTION_REFUSED` em `localhost:4000` | `VITE_API_URL` na Vercel estava `http://localhost:4000` | Trocar pela URL do Render e fazer redeploy |
| `F5` em `/tasks/2` dava 404 | Faltava rewrite de SPA | `vercel.json` |
| Senha do Postgres pública no GitHub | `server/.env` commitado | Remover do histórico, `.gitignore`, trocar a senha |
| Erro de CORS no navegador | `CORS_ORIGIN` diferente da URL do front (ex.: `/` no final) | Usar a URL exata |

## Checklist rápido

- [ ] Neon criado, connection string *pooled* copiada
- [ ] Render Live, `/` responde `status: ok`
- [ ] `CORS_ORIGIN` = URL exata da Vercel
- [ ] `VITE_API_URL` = URL do Render + redeploy na Vercel
- [ ] Cadastro, login e tarefas funcionando no site
- [ ] Nenhum `.env` commitado
