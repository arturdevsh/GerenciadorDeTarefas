import jwt from 'jsonwebtoken'
import { config } from '../config.js'

export function authenticate(req, res, next) {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Token não fornecido' })
    }

    const token = authHeader.slice('Bearer '.length)

    try {
        // Fixar o algoritmo impede que alguém troque o "alg" do token para burlar a verificação
        const payload = jwt.verify(token, config.jwtSecret, {
            algorithms: ['HS256'],
        })
        req.user = {
            id: Number(payload.sub),
            username: payload.username,
            email: payload.email,
        }
        next()
    } catch {
        return res.status(401).json({ error: 'Token inválido ou expirado' })
    }
}

export function signToken(user) {
    return jwt.sign(
        { username: user.username, email: user.email },
        config.jwtSecret,
        {
            algorithm: 'HS256',
            subject: String(user.id),
            expiresIn: '7d',
        }
    )
}
