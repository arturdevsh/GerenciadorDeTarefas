import express from 'express'
import bcrypt from 'bcrypt'
import { query } from '../db.js'
import { signToken } from '../middleware/auth.js'
import {
    isValidEmail,
    isValidPassword,
    isValidUsername,
} from '../validation.js'

const router = express.Router()

const BCRYPT_ROUNDS = 12

// Hash "falso" usado quando o usuário não existe, para o login demorar
// o mesmo tempo nos dois casos (evita descobrir usuários pelo tempo de resposta)
const DUMMY_HASH = bcrypt.hashSync('senha-inexistente-para-timing', BCRYPT_ROUNDS)

// Cadastro de usuário (username + email + senha)
router.post('/signup', async (req, res) => {
    const { username, password } = req.body
    const email =
        typeof req.body.email === 'string'
            ? req.body.email.trim().toLowerCase()
            : req.body.email

    if (!isValidUsername(username)) {
        return res.status(400).json({
            error: 'Usuário deve ter de 3 a 30 caracteres (letras, números, _ . -)',
        })
    }
    if (!isValidEmail(email)) {
        return res.status(400).json({ error: 'Email inválido' })
    }
    if (!isValidPassword(password)) {
        return res
            .status(400)
            .json({ error: 'A senha deve ter pelo menos 8 caracteres' })
    }

    try {
        const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)

        // A restrição UNIQUE do banco é quem garante que não há duplicados,
        // mesmo com dois cadastros chegando ao mesmo tempo
        const result = await query(
            'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, email',
            [username, email, passwordHash]
        )

        const user = result.rows[0]
        const token = signToken(user)

        res.status(201).json({ user, token })
    } catch (error) {
        if (error.code === '23505') {
            return res
                .status(409)
                .json({ error: 'Nome de usuário ou email já cadastrado' })
        }
        console.error(error)
        res.status(500).json({ error: 'Erro ao cadastrar usuário' })
    }
})

// Login (pode usar username ou email)
router.post('/login', async (req, res) => {
    const { identifier, password } = req.body

    if (
        typeof identifier !== 'string' ||
        typeof password !== 'string' ||
        !identifier ||
        !password
    ) {
        return res
            .status(400)
            .json({ error: 'Nome de usuário/email e senha são obrigatórios' })
    }

    try {
        const result = await query(
            'SELECT id, username, email, password_hash FROM users WHERE username = $1 OR email = $2',
            [identifier, identifier.trim().toLowerCase()]
        )
        const user = result.rows[0]

        const passwordMatches = await bcrypt.compare(
            password,
            user ? user.password_hash : DUMMY_HASH
        )

        // Mesma mensagem para "usuário não existe" e "senha errada"
        if (!user || !passwordMatches) {
            return res.status(401).json({ error: 'Credenciais inválidas' })
        }

        const token = signToken(user)
        res.json({
            user: { id: user.id, username: user.username, email: user.email },
            token,
        })
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Erro ao realizar login' })
    }
})

export default router
