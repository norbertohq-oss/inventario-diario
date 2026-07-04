const encoder = new TextEncoder()

function toBase64(bytes: ArrayBuffer) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
}

function fromBase64(value: string) {
  return Uint8Array.from(atob(value), (char) => char.charCodeAt(0))
}

export function isValidPin(pin: string) {
  return /^\d{4}$/.test(pin)
}

export function createSalt() {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return toBase64(bytes.buffer)
}

export async function hashPin(pin: string, salt: string) {
  const keyMaterial = await crypto.subtle.importKey('raw', encoder.encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations: 150_000 },
    keyMaterial,
    256,
  )
  return toBase64(bits)
}

export async function verifyPin(pin: string, salt: string, expectedHash: string) {
  if (!isValidPin(pin)) return false
  return (await hashPin(pin, salt)) === expectedHash
}
