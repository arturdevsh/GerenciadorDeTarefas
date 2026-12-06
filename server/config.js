import dotenv from 'dotenv'

dotenv.config()

// Falha logo na inicialização se faltar algo essencial.
// É melhor o servidor não subir do que subir inseguro (ex.: com um segredo JWT padrão).
const required = ['DATABASE_URL', 'JWT_SECRET']
const missing = required.filter((name) => !process.env[name])
if (missing.length > 0) {
    console.error(`Variáveis de ambiente obrigatórias ausentes: ${missing.join(', ')}`)
    process.exit(1)
}

if (process.env.JWT_SECRET.length < 32) {
    console.error('JWT_SECRET precisa ter pelo menos 32 caracteres.')
    process.exit(1)
}

export const config = {
    port: Number(process.env.PORT) || 4000,
    databaseUrl: process.env.DATABASE_URL,
    databaseSsl: process.env.DATABASE_SSL === 'true',
    jwtSecret: process.env.JWT_SECRET,
    // Lista de origens que podem chamar a API, separadas por vírgula.
    // Ex.: https://tarefas.vercel.app,http://localhost:5173
    corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    https: process.env.HTTPS === 'true',
    sslKeyPath: process.env.SSL_KEY_PATH || './certs/key.pem',
    sslCertPath: process.env.SSL_CERT_PATH || './certs/cert.pem',
    redirectToHttps: process.env.REDIRECT_TO_HTTPS === 'true',
    // Necessário atrás de proxy (Render, Nginx na AWS) para o rate limit ver o IP real
    trustProxy: process.env.TRUST_PROXY === 'true',
}
