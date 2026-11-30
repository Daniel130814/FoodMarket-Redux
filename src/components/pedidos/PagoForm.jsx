// Formulario de pago compartido por el checkout y Mis pedidos. Los datos de prueba quedan en sus campos.
import { useState } from 'react'
import FormField from '../comunes/FormField'
import MedioPagoSelect from './MedioPagoSelect'

const TARJETA_VACIA = { titular: '', numeroTarjeta: '', vencimiento: '', codigoSeguridad: '' }

// Props: formId (botón de envío), disabled (pago en curso), autoFocus (en el diálogo), onSubmit (medio y confirmación).
function PagoForm({ formId, disabled, autoFocus, onSubmit }) {
  const [medioPago, setMedioPago] = useState('TARJETA_CREDITO')
  const [tarjeta, setTarjeta] = useState(TARJETA_VACIA)
  const [errores, setErrores] = useState({})
  const esTarjeta = medioPago === 'TARJETA_CREDITO' || medioPago === 'TARJETA_DEBITO'

  const cambiarMedio = (event) => {
    setMedioPago(event.target.value)
    setTarjeta(TARJETA_VACIA)
    setErrores({})
  }

  const cambiarTarjeta = (event) => {
    const { name, value } = event.target
    setTarjeta({ ...tarjeta, [name]: value })
    setErrores({ ...errores, [name]: null })
  }

  // Valida el formato de los datos ficticios antes de pedir la autorización simulada.
  const confirmar = (event) => {
    event.preventDefault()
    if (disabled) {
      return
    }
    if (!esTarjeta) {
      onSubmit({ medioPago })
      return
    }

    const nuevosErrores = {}
    if (tarjeta.titular.trim() === '') {
      nuevosErrores.titular = 'Ingresá el nombre del titular.'
    }
    if (!/^\d{13,19}$/.test(tarjeta.numeroTarjeta.replace(/\s/g, ''))) {
      nuevosErrores.numeroTarjeta = 'Ingresá un número de prueba de 13 a 19 dígitos.'
    }
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(tarjeta.vencimiento.trim())) {
      nuevosErrores.vencimiento = 'Ingresá el vencimiento en formato MM/AA.'
    }
    if (!/^\d{3,4}$/.test(tarjeta.codigoSeguridad.trim())) {
      nuevosErrores.codigoSeguridad = 'Ingresá 3 o 4 dígitos.'
    }

    setErrores(nuevosErrores)
    if (Object.keys(nuevosErrores).length === 0) {
      onSubmit({ medioPago, confirmarTarjeta: true })
    }
  }

  return (
    <form id={formId} onSubmit={confirmar} autoComplete="off">
      <fieldset disabled={disabled} className="min-w-0 space-y-4" aria-label="Medio y datos de pago">
        <div>
          <MedioPagoSelect value={medioPago} onChange={cambiarMedio} autoFocus={autoFocus} />
        </div>
        {esTarjeta ? (
          <>
            <p className="text-body-sm text-on-surface-variant">Usá datos ficticios. La autorización es simulada.</p>
            <FormField
              label="Titular" name="titular" value={tarjeta.titular}
              onChange={cambiarTarjeta} error={errores.titular} placeholder="Ana Pérez"
            />
            <FormField
              label="Número de tarjeta" name="numeroTarjeta" value={tarjeta.numeroTarjeta}
              onChange={cambiarTarjeta} error={errores.numeroTarjeta} inputMode="numeric"
              placeholder="4242 4242 4242 4242"
            />
            <div className="grid gap-4 min-[380px]:grid-cols-2">
              <FormField
                label="Vencimiento" name="vencimiento" value={tarjeta.vencimiento}
                onChange={cambiarTarjeta} error={errores.vencimiento} placeholder="MM/AA"
              />
              <FormField
                label="Código de seguridad" name="codigoSeguridad" value={tarjeta.codigoSeguridad}
                onChange={cambiarTarjeta} error={errores.codigoSeguridad} inputMode="numeric" placeholder="123"
              />
            </div>
          </>
        ) : (
          <p className="text-body-sm text-on-surface-variant">El pago queda pendiente hasta que lo revise un administrador.</p>
        )}
      </fieldset>
    </form>
  )
}

export default PagoForm
