import express from 'express'
import { query } from '../db.js'
import { authenticate } from '../middleware/auth.js'
import { isNonEmptyString, parseId } from '../validation.js'

const router = express.Router()

const MAX_TITLE = 200
const MAX_DESCRIPTION = 2000

// Todas as rotas abaixo precisam de um usuário autenticado
router.use(authenticate)

// Rejeita IDs inválidos (ex.: /tasks/abc) antes de chegar no banco
router.param('id', (req, res, next, value) => {
    const id = parseId(value)
    if (!id) {
        return res.status(400).json({ error: 'ID inválido' })
    }
    req.taskId = id
    next()
})

function validateDescription(description) {
    return (
        description === undefined ||
        description === null ||
        (typeof description === 'string' &&
            description.length <= MAX_DESCRIPTION)
    )
}

// Listar todas as tarefas do usuário
router.get('/', async (req, res) => {
    try {
        const result = await query(
            'SELECT * FROM tasks WHERE user_id = $1 ORDER BY id ASC',
            [req.user.id]
        )
        res.json(result.rows)
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Erro ao buscar tarefas' })
    }
})

// Buscar uma tarefa por ID (do usuário atual)
router.get('/:id', async (req, res) => {
    try {
        const result = await query(
            'SELECT * FROM tasks WHERE id = $1 AND user_id = $2',
            [req.taskId, req.user.id]
        )

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Tarefa não encontrada' })
        }
        res.json(result.rows[0])
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Erro ao buscar tarefa' })
    }
})

// Criar nova tarefa
router.post('/', async (req, res) => {
    const { title, description } = req.body

    if (!isNonEmptyString(title, MAX_TITLE)) {
        return res
            .status(400)
            .json({ error: `Título obrigatório (até ${MAX_TITLE} caracteres)` })
    }
    if (!validateDescription(description)) {
        return res.status(400).json({ error: 'Descrição inválida' })
    }

    try {
        const result = await query(
            'INSERT INTO tasks (user_id, title, description, completed) VALUES ($1, $2, $3, false) RETURNING *',
            [req.user.id, title.trim(), description ?? null]
        )
        res.status(201).json(result.rows[0])
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Erro ao criar tarefa' })
    }
})

// Atualizar tarefa (title / description / completed). Campos omitidos não mudam.
router.put('/:id', async (req, res) => {
    const { title, description, completed } = req.body

    if (title !== undefined && !isNonEmptyString(title, MAX_TITLE)) {
        return res.status(400).json({ error: 'Título inválido' })
    }
    if (!validateDescription(description)) {
        return res.status(400).json({ error: 'Descrição inválida' })
    }
    if (completed !== undefined && typeof completed !== 'boolean') {
        return res.status(400).json({ error: 'completed deve ser true ou false' })
    }

    try {
        const result = await query(
            `UPDATE tasks SET
                title = COALESCE($1, title),
                description = COALESCE($2, description),
                completed = COALESCE($3, completed)
             WHERE id = $4 AND user_id = $5 RETURNING *`,
            [
                title?.trim() ?? null,
                description ?? null,
                completed ?? null,
                req.taskId,
                req.user.id,
            ]
        )

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Tarefa não encontrada' })
        }

        res.json(result.rows[0])
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Erro ao atualizar tarefa' })
    }
})

// Deletar tarefa
router.delete('/:id', async (req, res) => {
    try {
        const result = await query(
            'DELETE FROM tasks WHERE id = $1 AND user_id = $2',
            [req.taskId, req.user.id]
        )
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Tarefa não encontrada' })
        }
        res.status(204).end()
    } catch (error) {
        console.error(error)
        res.status(500).json({ error: 'Erro ao deletar tarefa' })
    }
})

export default router
