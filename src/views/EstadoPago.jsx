// Resultado de un pago. Se puede volver a consultar el estado de ese pago mientras esté pendiente.
import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Alert from '../components/comunes/Alert'
import ErrorState from '../components/comunes/ErrorState'
import LoadingState from '../components/comunes/LoadingState'
import { fetchPagoById } from '../components/Redux/pagosSlice'

// Texto fijo para el error al consultar un pago (el mensaje de Axios termina en el código HTTP).
const mensajeConsulta = (error) => {
  if (error.includes('Network')) {
    return 'No pudimos conectar con el servidor. Intentá de nuevo.'
  }
  if (error.includes('403')) {
    return 'No tenés permisos para ver este pago.'
  }
  if (error.includes('404')) {
    return 'El pago no existe.'
  }
  return 'No pudimos consultar el pago.'
}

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
  const dispatch = useDispatch()
  const token = useSelector((state) => state.auth.token)
  const { pagoId } = useParams()
  const navigate = useNavigate()
  const { pagoActual, loadingDetalle: cargando, errorDetalle: error } = useSelector((state) => state.pagos)
  // El del store sirve solo si es el de esta pantalla (recién creado, ya está).
  const pago = pagoActual !== null && pagoActual.id === Number(pagoId) ? pagoActual : null

  // Al abrir: el estado actual del pago.
  useEffect(() => {
    dispatch(fetchPagoById({ id: pagoId, token }))
  }, [dispatch, pagoId, token])

  // Un 401 (token vencido) cierra la sesión.
  useEffect(() => {
    if (error !== null && error.includes('401')) {
      onSesionVencida()
    }
    // onSesionVencida queda afuera de las dependencias: App la recrea en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error])

  const consultar = () => {
    dispatch(fetchPagoById({ id: pagoId, token }))
  }

  if (pago === null && (cargando || error === null)) {
    return <LoadingState message="Cargando el estado del pago..." />
  }
  if (pago === null) {
    return (
      <>
        <ErrorState message={mensajeConsulta(error)} />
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
          <Alert title="No pudimos consultar el pago" messages={[mensajeConsulta(error)]} />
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
