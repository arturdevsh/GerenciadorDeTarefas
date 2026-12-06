import { config } from './config.js' // precisa vir primeiro: valida as variáveis de ambiente
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import fs from 'fs'
import https from 'https'

import { query } from './db.js'
import tasksRoutes from './routes/tasks.js'
import authRoutes from './routes/auth.js'

const app = express()

if (config.trustProxy) {
    // Atrás de um proxy (Render, Nginx), o IP real vem no cabeçalho X-Forwarded-For
    app.set('trust proxy', 1)
}

// Cabeçalhos HTTP de segurança (HSTS, X-Content-Type-Options, etc.)
app.use(helmet())

// Só as origens configuradas podem chamar a API pelo navegador
app.use(
    cors({
        origin(origin, callback) {
            // Requisições sem Origin (curl, health check) não são de navegador
            if (!origin || config.corsOrigins.includes(origin)) {
                return callback(null, true)
            }
            return callback(null, false)
        },
    })
)

// Limita o tamanho do corpo para evitar payloads gigantes
app.use(express.json({ limit: '10kb' }))

// Redireciona HTTP -> HTTPS quando pedido (sem repetir a porta interna na URL)
if (config.redirectToHttps) {
    app.use((req, res, next) => {
        if (req.secure) return next()
        const host = (req.headers.host || 'localhost').split(':')[0]
        return res.redirect(301, `https://${host}${req.originalUrl}`)
    })
}

// Freia ataques de força bruta em login e cadastro
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Muitas tentativas. Tente novamente em alguns minutos.' },
})

app.use('/auth', authLimiter, authRoutes)
app.use('/tasks', tasksRoutes)

app.get('/', (req, res) => {
    res.send({ status: 'ok', message: 'Tarefas API' })
})

app.use((req, res) => {
    res.status(404).json({ error: 'Rota não encontrada' })
})

// Tratamento central de erros: nunca devolve stack trace para o cliente
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'JSON inválido' })
    }
    if (err.type === 'entity.too.large') {
        return res.status(413).json({ error: 'Corpo da requisição muito grande' })
    }
    console.error(err)
    res.status(500).json({ error: 'Erro interno' })
})

// Garante que as tabelas existam (ajuda a iniciar o projeto sem precisar rodar SQL manualmente)
async function ensureDatabase() {
    await query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `)

    await query(`
    CREATE TABLE IF NOT EXISTS tasks (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT,
      completed BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `)

    await query(
        `CREATE INDEX IF NOT EXISTS tasks_user_id_idx ON tasks(user_id)`
    )
}

ensureDatabase()
    .then(() => {
        if (config.https) {
            try {
                const key = fs.readFileSync(config.sslKeyPath)
                const cert = fs.readFileSync(config.sslCertPath)

                https.createServer({ key, cert }, app).listen(config.port, () => {
                    console.log(`API rodando em https://localhost:${config.port}`)
                })
            } catch (err) {
                console.error('Erro ao iniciar servidor HTTPS:', err)
                process.exit(1)
            }
        } else {
            app.listen(config.port, () => {
                console.log(`API rodando na porta ${config.port}`)
            })
        }
    })
    .catch((err) => {
        console.error('Erro ao inicializar banco de dados:', err)
        process.exit(1)
    })
