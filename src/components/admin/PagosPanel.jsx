// Pestaña Pagos de views/Admin: los pagos (store) y el cambio de estado. El GET lo pide la vista, que muestra el contador.
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Alert from '../comunes/Alert'
import Dialog from '../comunes/Dialog'
import { updateEstadoPago } from '../Redux/pagosSlice'

// Estado del pago -> texto y color del badge.
const ETIQUETAS_PAGO = {
  PENDIENTE: { texto: 'Pendiente', clase: 'badge-sand' },
  APROBADO: { texto: 'Aprobado', clase: 'badge-leaf' },
  RECHAZADO: { texto: 'Rechazado', clase: 'badge-terra' },
  REEMBOLSADO: { texto: 'Reembolsado', clase: 'badge-mute' },
}

const ETIQUETAS_MEDIO = {
  TARJETA_CREDITO: 'Tarjeta de crédito',
  TARJETA_DEBITO: 'Tarjeta de débito',
  TRANSFERENCIA: 'Transferencia',
  EFECTIVO: 'Efectivo',
}

// Texto fijo para el error al cambiar el estado de un pago (el mensaje de Axios termina en el código HTTP).
const mensajeEstadoPago = (error) => {
  if (error.includes('Network')) {
    return 'No pudimos conectar con el servidor. Revisá que el backend esté funcionando e intentá de nuevo.'
  }
  if (error.includes('409')) {
    return 'El pago ya cambió de estado y no admite esa acción.'
  }
  if (error.includes('403')) {
    return 'No tenés permisos para modificar pagos.'
  }
  if (error.includes('404')) {
    return 'El pago ya no existe.'
  }
  return 'No pudimos actualizar el pago.'
}

// Textos del diálogo de confirmación; la clave es el estado nuevo del pago.
const TEXTOS_ACCION = {
  APROBADO: {
    titulo: '¿Aprobar este pago?',
    mensaje: 'El pedido y sus subpedidos pasan a "Recibido" y los chefs pueden empezar a prepararlo.',
    boton: 'Aprobar pago',
    variante: 'primary',
  },
  RECHAZADO: {
    titulo: '¿Rechazar este pago?',
    mensaje: 'El cliente va a poder intentar pagar de nuevo. Después de 5 rechazos se bloquean los pagos del pedido.',
    boton: 'Rechazar pago',
    variante: 'danger',
  },
  REEMBOLSADO: {
    titulo: '¿Marcar el pago como reembolsado?',
    mensaje: 'Solo registra el reembolso en el sistema: la API no devuelve el dinero ni cambia el pedido.',
    boton: 'Marcar reembolsado',
    variante: 'danger',
  },
}

const formatear = (monto) => `$${monto.toLocaleString('es-AR')}`

// Transiciones válidas: PENDIENTE -> APROBADO o RECHAZADO; APROBADO -> REEMBOLSADO; el resto no tiene acciones.
const accionesDe = (pago) => {
  if (pago.estado === 'PENDIENTE') {
    return ['APROBADO', 'RECHAZADO']
  }
  if (pago.estado === 'APROBADO') {
    return ['REEMBOLSADO']
  }
  return []
}

function PagosPanel() {
  const dispatch = useDispatch()
  const token = useSelector((state) => state.auth.token)
  // errorEscritura es el error del último cambio de estado.
  const { pagos, errorEscritura } = useSelector((state) => state.pagos)

  // Diálogo de confirmación: { pagoId, estado nuevo } o null si está cerrado.
  const [accion, setAccion] = useState(null)

  // Pagos de más nuevo a más viejo (se ordena una copia: sort modifica el array y el estado no se toca).
  const ordenados = [...pagos].sort((a, b) => b.fechaCreacion.localeCompare(a.fechaCreacion))

  // Confirma el diálogo y se cierra enseguida para que un segundo clic no repita la acción; el slice reemplaza el pago.
  const confirmarAccion = () => {
    dispatch(updateEstadoPago({ id: accion.pagoId, estado: accion.estado, token }))
    setAccion(null)
  }

  return (
    <>
      {errorEscritura !== null && (
        <div className="mt-6">
          <Alert title="No pudimos actualizar el pago" messages={[mensajeEstadoPago(errorEscritura)]} />
        </div>
      )}

      <div role="tabpanel" className="mt-8 space-y-4">
        {pagos.length === 0 && (
          <p className="text-body-md text-on-surface-variant">
            No hay pagos todavía. Cuando un cliente pague un pedido, lo vas a ver acá para aprobarlo.
          </p>
        )}
        {ordenados.map((pago) => (
          <article
            key={pago.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-surface-container-lowest p-5 shadow-ambient"
          >
            <div className="min-w-0 flex-1 basis-[220px]">
              <h2 className="font-display text-headline-sm text-primary">Pago n.º {pago.id} · Pedido n.º {pago.pedidoId}</h2>
              <p className="text-body-sm text-on-surface-variant">
                {ETIQUETAS_MEDIO[pago.medioPago]} ·{' '}
                {new Date(pago.fechaCreacion).toLocaleString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
            <p className="font-display text-price-md tabular text-primary">{formatear(pago.monto)}</p>
            <span className={`badge ${ETIQUETAS_PAGO[pago.estado].clase}`}>{ETIQUETAS_PAGO[pago.estado].texto}</span>
            <div className="flex gap-2">
              {accionesDe(pago).map((estado) => (
                <button
                  key={estado}
                  type="button"
                  className={estado === 'APROBADO' ? 'btn btn-primary btn-sm' : 'btn btn-quiet btn-sm text-error'}
                  onClick={() => setAccion({ pagoId: pago.id, estado })}
                >
                  {TEXTOS_ACCION[estado].boton}
                </button>
              ))}
            </div>
          </article>
        ))}
      </div>

      {/* Confirmación del cambio; cerrado, los textos van vacíos (Dialog no dibuja nada con open en false) */}
      <Dialog
        open={accion !== null}
        title={accion === null ? '' : `${TEXTOS_ACCION[accion.estado].titulo} (n.º ${accion.pagoId})`}
        message={accion === null ? '' : TEXTOS_ACCION[accion.estado].mensaje}
        confirmLabel={accion === null ? '' : TEXTOS_ACCION[accion.estado].boton}
        confirmVariant={accion === null ? 'primary' : TEXTOS_ACCION[accion.estado].variante}
        cancelLabel="Volver"
        onConfirm={confirmarAccion}
        onCancel={() => setAccion(null)}
      />
    </>
  )
}

export default PagosPanel
