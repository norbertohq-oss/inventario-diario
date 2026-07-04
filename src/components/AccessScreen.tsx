import { useState } from 'react'
import { Delete, UserRound } from 'lucide-react'
import type { BarStore } from '../hooks/useBarStore'

export function AccessScreen({ store }: { store: BarStore }) {
  const [started, setStarted] = useState(false)
  const [selectedUserId, setSelectedUserId] = useState('')
  const [pin, setPin] = useState('')
  const [message, setMessage] = useState('')
  const users = store.staff.filter((user) => user.activo)
  const selectedUser = users.find((user) => user.id === selectedUserId)

  async function pressDigit(digit: string) {
    const next = `${pin}${digit}`.slice(0, 4)
    setPin(next)
    setMessage('')
    if (next.length === 4 && selectedUser) {
      const result = await store.login(selectedUser.id, next)
      if (!result.ok) {
        setMessage(result.message)
        setPin('')
      }
    }
  }

  if (store.loading) {
    return <div className="grid min-h-screen place-items-center bg-[var(--brand-bg)] text-xl font-black">Cargando inventario...</div>
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 py-8 text-[var(--brand-ink)]">
      <section className="w-full max-w-md">
        <div className="mb-8 rounded border border-[var(--brand-line)] bg-white px-5 py-6 text-center shadow-lg shadow-[#007fa91f]">
          <img src="/bajamar-logo.png" alt="Bajamar Ocean Front" className="mx-auto mb-5 h-auto w-56 max-w-full" />
          <p className="text-sm font-bold uppercase tracking-wide text-[var(--brand-blue-dark)]">Restaurante La Trampa</p>
          <h1 className="text-3xl font-black">Inventario diario</h1>
        </div>

        {!started && (
          <button type="button" onClick={() => setStarted(true)} className="brand-focus h-16 w-full rounded bg-[var(--brand-blue)] text-xl font-black text-white shadow-lg shadow-[#007fa933]">
            Entrar
          </button>
        )}

        {started && !selectedUser && (
          <div className="grid gap-3">
            {users.map((user) => (
              <button
                key={user.id}
                type="button"
                onClick={() => setSelectedUserId(user.id)}
                className="brand-focus flex min-h-16 items-center gap-3 rounded border border-[var(--brand-line)] bg-white px-4 text-left text-lg font-black shadow-sm shadow-[#007fa912]"
              >
                <span className="grid h-11 w-11 place-items-center rounded text-white" style={{ background: user.color ?? 'var(--brand-blue)' }}>
                  <UserRound size={23} />
                </span>
                {user.nombre} {user.apellidos}
              </button>
            ))}
          </div>
        )}

        {selectedUser && (
          <div className="rounded border border-[var(--brand-line)] bg-white p-4 shadow-lg shadow-[#007fa91f]">
            <button type="button" onClick={() => setSelectedUserId('')} className="mb-3 text-sm font-bold text-[var(--brand-blue-dark)]">
              Cambiar usuario
            </button>
            <h2 className="text-center text-2xl font-black">{selectedUser.nombre} {selectedUser.apellidos}</h2>
            <div className="my-4 flex justify-center gap-2">
              {[0, 1, 2, 3].map((item) => (
                <span key={item} className={`h-4 w-4 rounded-full ${pin.length > item ? 'bg-[var(--brand-green)]' : 'bg-[#d6e7ee]'}`} />
              ))}
            </div>
            {message && <p className="mb-3 rounded bg-[#fde7e8] p-3 text-center font-bold text-[var(--brand-danger)]">{message}</p>}
            <div className="grid grid-cols-3 gap-2">
              {'123456789'.split('').map((digit) => (
                <button key={digit} type="button" onClick={() => pressDigit(digit)} className="brand-focus h-16 rounded bg-[#e6f6fb] text-2xl font-black text-[var(--brand-blue-dark)]">
                  {digit}
                </button>
              ))}
              <div />
              <button type="button" onClick={() => pressDigit('0')} className="brand-focus h-16 rounded bg-[#e6f6fb] text-2xl font-black text-[var(--brand-blue-dark)]">0</button>
              <button type="button" onClick={() => setPin((value) => value.slice(0, -1))} className="brand-focus grid h-16 place-items-center rounded bg-[#e6f6fb] text-[var(--brand-blue-dark)]">
                <Delete size={26} />
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  )
}
