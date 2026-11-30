// Resultado de un pago. Se puede volver a consultar el estado de ese pago mientras esté pendiente.
import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import Alert from '../components/comunes/Alert'
import ErrorState from '../components/comunes/ErrorState'
import LoadingState from '../components/comunes/LoadingState'

const API_URL = import.meta.env.VITE_API_URL

const ESTADOS = {
  PENDIENTE: {
    titulo: 'Esperando aprobación',
    icono: 'schedule',
    mensaje: 'Un administrador tiene que aprobar el pago para que los chefs empiecen a preparar tu pedido.',
  },
  APROBADO: {
    titulo: 'Pago aprobado',
    icono: 'check_circle',
    mensaje: 'Tu pedido está confirmado. Podés seguirlo desde Mis pedidos.',
  },
  RECHAZADO: {
    titulo: 'Pago rechazado',
    icono: 'cancel',
    mensaje: 'Podés revisar el pedido e intentar pagarlo otra vez desde Mis pedidos.',
  },
  REEMBOLSADO: {
    titulo: 'Pago reembolsado',
    icono: 'undo',
    mensaje: 'Podés ver el detalle del pedido en Mis pedidos.',
  },
}

// Props: onSesionVencida (401). El token sale del store.
function EstadoPago({ onSesionVencida }) {
  const { token, user } = useSelector((state) => state.auth)
  const { pagoId } = useParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const pagoInicial = state?.userId === user.userId && state?.pago?.id === Number(pagoId) ? state.pago : null
  const [pago, setPago] = useState(pagoInicial)
  const [cargando, setCargando] = useState(pagoInicial === null)
  const [error, setError] = useState(null)
  const [consulta, setConsulta] = useState(0)

  // Usa la respuesta del POST al llegar del formulario. El botón pide solo el pago de esta pantalla.
  useEffect(() => {
    if (pagoInicial !== null && consulta === 0) {
      return
    }
    fetch(`${API_URL}/pagos/${pagoId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((response) =>
        response.json().then((cuerpo) => {
          if (!response.ok) {
            const fallo = new Error(cuerpo.message)
            fallo.status = response.status
            throw fallo
          }
          return cuerpo.data
        })
      )
      .then((actualizado) => setPago(actualizado))
      .catch((fallo) => {
        if (fallo.status === 401) {
          onSesionVencida()
          return
        }
        setError(fallo.status === undefined ? 'No pudimos conectar con el servidor. Intentá de nuevo.' : fallo.message)
      })
      .finally(() => setCargando(false))
    // App recrea onSesionVencida en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagoId, token, pagoInicial, consulta])

  const consultar = () => {
    setCargando(true)
    setError(null)
    setConsulta(consulta + 1)
  }

  if (pago === null && cargando) {
    return <LoadingState message="Cargando el estado del pago..." />
  }
  if (pago === null) {
    return (
      <>
        <ErrorState message={error} />
        <div className="text-center">
          <Link to="/pedidos" className="btn btn-secondary">Volver a Mis pedidos</Link>
        </div>
      </>
    )
  }

  const estado = ESTADOS[pago.estado]
  return (
    <section className="mx-auto max-w-lg rounded-xl bg-surface-container-lowest p-6 shadow-ambient sm:p-9">
      {/* El foco vuelve al inicio del resultado si el botón de pago quedaba más abajo en la página. */}
      <button
        type="button"
        className="inline-flex min-h-[44px] scroll-mt-24 items-center gap-1 text-label-lg text-on-surface-variant hover:text-primary"
        onClick={() => navigate('/pedidos')}
        autoFocus
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
        Volver a Mis pedidos
      </button>
      <div role="status" className="mt-4 text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-surface-container-high text-primary">
          <span className="material-symbols-outlined text-[32px]" aria-hidden="true">{estado.icono}</span>
        </span>
        <h1 className="mt-5 font-display text-headline-md text-primary">{estado.titulo}</h1>
        <p className="mt-2 text-label-lg text-primary">Pedido n.º {pago.pedidoId} · ${pago.monto.toLocaleString('es-AR')}</p>
        <p className="mt-3 text-body-md text-on-surface-variant">{estado.mensaje}</p>
      </div>
      {error !== null && (
        <div className="mt-5 text-left">
          <Alert title="No pudimos consultar el pago" messages={[error]} />
        </div>
      )}
      {pago.estado === 'PENDIENTE' && (
        <div className="mt-7 text-center">
          <button type="button" className="btn btn-primary" onClick={consultar} disabled={cargando}>
            {cargando ? 'Consultando...' : 'Consultar estado'}
          </button>
        </div>
      )}
    </section>
  )
}

export default EstadoPago
