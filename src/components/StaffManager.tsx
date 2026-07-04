import { useState } from 'react'
import type { BarStore } from '../hooks/useBarStore'
import type { Role } from '../types/domain'
import { Panel, SectionTitle } from './ui'

export function StaffManager({ store }: { store: BarStore }) {
  const [message, setMessage] = useState('')

  return (
    <div>
      <SectionTitle title="Usuarios" subtitle="Acceso rapido por usuario y PIN de 4 digitos." />
      <Panel className="mb-4">
        <form
          className="grid gap-3 md:grid-cols-5"
          onSubmit={async (event) => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            const ok = await store.createStaff({
              nombre: String(data.get('nombre')),
              apellidos: String(data.get('apellidos')),
              rol: data.get('rol') as Role,
              pin: String(data.get('pin')),
            })
            setMessage(ok ? 'Usuario creado' : 'El PIN debe tener 4 digitos')
            if (ok) event.currentTarget.reset()
          }}
        >
          <input name="nombre" required placeholder="Nombre" className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3" />
          <input name="apellidos" required placeholder="Apellidos" className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3" />
          <select name="rol" className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3">
            <option value="bartender">Bartender</option>
            <option value="capitan">Capitan</option>
            <option value="gerente">Gerente</option>
          </select>
          <input name="pin" required inputMode="numeric" maxLength={4} placeholder="PIN" className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3" />
          <button type="submit" className="rounded bg-[var(--brand-blue)] px-4 py-3 font-black text-white">Crear</button>
        </form>
        {message && <p className="mt-3 rounded bg-[#e4f6fb] p-2 font-bold text-[var(--brand-blue-dark)]">{message}</p>}
      </Panel>

      <div className="grid gap-2">
        {store.staff.map((user) => (
          <div key={user.id} className="grid gap-2 rounded border border-[var(--brand-line)] bg-white p-3 shadow-sm shadow-[#007fa90d] sm:grid-cols-[1fr_120px_120px] sm:items-center">
            <div>
              <p className="font-black">{user.nombre} {user.apellidos}</p>
              <p className="text-sm font-bold capitalize text-[var(--brand-muted)]">{user.rol}</p>
            </div>
            <span className={`rounded px-3 py-2 text-center font-black ${user.activo ? 'bg-[#e4f9ed] text-[var(--brand-green-dark)]' : 'bg-[#e6eef2] text-[var(--brand-muted)]'}`}>
              {user.activo ? 'Activo' : 'Inactivo'}
            </span>
            <button type="button" onClick={() => store.toggleStaff(user.id)} className="brand-focus rounded border border-[var(--brand-line)] px-4 py-3 font-black text-[var(--brand-blue-dark)]">
              {user.activo ? 'Desactivar' : 'Activar'}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
