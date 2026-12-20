type ParsedIdentifier =
  | { kind: 'email'; value: string }
  | { kind: 'username'; value: string }
  | { kind: 'invalid' }

/**
 * Parses a login identifier (email or username).
 *
 * Rules:
 * - If contains '@', treat as email
 * - Otherwise, treat as username
 * - Username must be 3-30 chars, lowercase alphanumeric + underscore
 * - Email must be valid format
 */
export function parseLoginIdentifier(identifier: string): ParsedIdentifier {
  if (!identifier || typeof identifier !== 'string') {
    return { kind: 'invalid' }
  }

  const trimmed = identifier.trim()

  if (!trimmed) {
    return { kind: 'invalid' }
  }

  if (trimmed.includes('@')) {
    if (isValidEmail(trimmed)) {
      return { kind: 'email', value: trimmed.toLowerCase() }
    }
    return { kind: 'invalid' }
  }

  // Otherwise treat as username
  if (isValidUsername(trimmed)) {
    return { kind: 'username', value: trimmed.toLowerCase() }
  }

  return { kind: 'invalid' }
}

function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email) && email.length <= 254
}

/**
 * Validates username format.
 * Must match database constraint: ^[a-z0-9_]{3,30}$
 */
function isValidUsername(username: string): boolean {
  const usernameRegex = /^[a-z0-9_]{3,30}$/
  return usernameRegex.test(username)
}
