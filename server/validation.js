// Validações simples e explícitas. Nunca confie no que vem do front:
// qualquer pessoa pode chamar a API direto, sem passar pela tela.

export function isNonEmptyString(value, maxLength) {
    return (
        typeof value === 'string' &&
        value.trim().length > 0 &&
        value.length <= maxLength
    )
}

export function isValidEmail(value) {
    return (
        typeof value === 'string' &&
        value.length <= 254 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
    )
}

export function isValidUsername(value) {
    return typeof value === 'string' && /^[a-zA-Z0-9_.-]{3,30}$/.test(value)
}

// bcrypt só considera os primeiros 72 bytes da senha
export function isValidPassword(value) {
    return (
        typeof value === 'string' &&
        value.length >= 8 &&
        Buffer.byteLength(value, 'utf8') <= 72
    )
}

export function parseId(value) {
    const id = Number(value)
    return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : null
}
