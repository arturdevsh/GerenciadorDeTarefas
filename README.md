# Tarefas

Lista de tarefas com cadastro e login. Cada usuário só vê as próprias tarefas.

- **Front:** React 18 + Vite + Tailwind + React Router + Axios
- **API:** Node.js + Express + PostgreSQL (`pg`)
- **Autenticação:** senha com bcrypt e token JWT (HS256, expira em 7 dias)
- **Segurança:** helmet, CORS restrito, rate limit no login, validação de entrada, queries parametrizadas

**No ar:** https://gerenciador-de-tarefas-eta-smoky.vercel.app · Passo a passo do deploy: [docs/DEPLOY.md](docs/DEPLOY.md)

## Rodando localmente

```bash
# API
cd server
cp .env.example .env   # preencha DATABASE_URL e JWT_SECRET
npm install
npm run dev

# Front (em outro terminal, na raiz)
cp .env.example .env
npm install
npm run dev
```

## Variáveis de ambiente

| Onde | Variável | Para quê |
|------|----------|----------|
| API | `DATABASE_URL` | Conexão com o Postgres |
| API | `DATABASE_SSL` | `true` em bancos gerenciados (Neon, Supabase, RDS) |
| API | `JWT_SECRET` | Segredo do token, 32+ caracteres aleatórios |
| API | `CORS_ORIGIN` | URLs do front autorizadas, separadas por vírgula |
| API | `TRUST_PROXY` | `true` atrás de proxy (Render, Nginx) |
| Front | `VITE_API_URL` | URL pública da API |

## Endpoints

| Método | Rota | Auth |
|--------|------|------|
| POST | `/auth/signup` | não |
| POST | `/auth/login` | não |
| GET | `/tasks` | sim |
| GET | `/tasks/:id` | sim |
| POST | `/tasks` | sim |
| PUT | `/tasks/:id` | sim |
| DELETE | `/tasks/:id` | sim |
