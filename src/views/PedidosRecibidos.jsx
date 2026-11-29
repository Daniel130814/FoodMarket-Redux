// Pedidos recibidos (/pedidos-recibidos, solo CHEF): sus subpedidos (uno por chef en cada pedido), que avanza paso a paso.
import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import SubPedidoCard from '../components/pedidos/SubPedidoCard'
import Tabs from '../components/comunes/Tabs'
import Dialog from '../components/comunes/Dialog'
import LoadingState from '../components/comunes/LoadingState'
import ErrorState from '../components/comunes/ErrorState'
import Alert from '../components/comunes/Alert'
import { fetchSubpedidosChef, updateEstadoSubpedido } from '../components/Redux/subpedidosSlice'

// Texto fijo para el error al avanzar un pedido (el mensaje de Axios termina en el código HTTP).
const mensajeAvance = (error) => {
  if (error.includes('Network')) {
    return 'No pudimos conectar con el servidor. Revisá que el backend esté funcionando e intentá de nuevo.'
  }
  if (error.includes('409')) {
    return 'Este pedido no admite ese cambio de estado: puede estar cancelado o sin el pago aprobado.'
  }
  if (error.includes('403')) {
    return 'No tenés permisos sobre este pedido.'
  }
  if (error.includes('404')) {
    return 'El pedido ya no existe.'
  }
  return 'No pudimos actualizar el pedido.'
}

// Estado -> texto, igual que ve el cliente. CANCELADO no está: se muestra aparte, con su propio badge.
const ETIQUETAS_ESTADO = {
  PENDIENTE: 'Pendiente de confirmación',
  CONFIRMADO: 'Recibido',
  EN_PREPARACION: 'Cocinando',
  ENVIADO: 'En camino',
  ENTREGADO: 'Entregado',
}

// Estados del seguimiento, en el orden en que avanza un pedido.
const ORDEN_ESTADOS = ['PENDIENTE', 'CONFIRMADO', 'EN_PREPARACION', 'ENVIADO', 'ENTREGADO']

// Pasos que dibuja OrderTrack.
const PASOS_SEGUIMIENTO = ORDEN_ESTADOS.map((estado) => ({ estado, etiqueta: ETIQUETAS_ESTADO[estado] }))

// Siguiente paso y texto del botón por estado. PENDIENTE no está (hasta que un ADMIN apruebe el pago da 409); ENTREGADO y CANCELADO ya terminaron.
const ACCIONES = {
  CONFIRMADO: { siguiente: 'EN_PREPARACION', boton: 'Empezar a cocinar' },
  EN_PREPARACION: { siguiente: 'ENVIADO', boton: 'Marcar en camino' },
  ENVIADO: { siguiente: 'ENTREGADO', boton: 'Marcar entregado' },
}

// Props: onSesionVencida (401). El token y el userId (en la API el chefId es el id del usuario) salen del store.
function PedidosRecibidos({ onSesionVencida }) {
  // Token y userId del store (ruta privada).
  const token = useSelector((state) => state.auth.token)
  const userId = useSelector((state) => state.auth.user?.userId)
  // Los subpedidos vienen del store; errorEscritura es el error del último avance.
  const dispatch = useDispatch()
  const {
    subpedidos: subPedidos,
    loading: cargando,
    error,
    errorEscritura,
  } = useSelector((state) => state.subpedidos)

  const [pestana, setPestana] = useState('curso')

  // Diálogo de confirmación: el subpedido a avanzar, o null si está cerrado.
  const [subPedidoAAvanzar, setSubPedidoAAvanzar] = useState(null)

  // Al abrir: los subpedidos del chef (un chef solo puede pedir los suyos; si no, 403).
  useEffect(() => {
    dispatch(fetchSubpedidosChef({ token, userId }))
  }, [dispatch, token, userId])

  // Un 401 al pedir o avanzar (token vencido) cierra la sesión.
  useEffect(() => {
    if ([error, errorEscritura].some((mensaje) => mensaje !== null && mensaje.includes('401'))) {
      onSesionVencida()
    }
    // onSesionVencida queda afuera de las dependencias: App la recrea en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error, errorEscritura])

  if (cargando) {
    return <LoadingState message="Cargando tus pedidos recibidos..." />
  }
  if (error !== null) {
    return <ErrorState message={error} />
  }

  // Avanza el subpedido. El diálogo se cierra enseguida para que un segundo clic no repita la acción; el slice lo reemplaza.
  const confirmarAvance = () => {
    const siguiente = ACCIONES[subPedidoAAvanzar.estado].siguiente
    dispatch(updateEstadoSubpedido({ id: subPedidoAAvanzar.id, estado: siguiente, token }))
    setSubPedidoAAvanzar(null)
  }

  // De más nuevo a más viejo por la fecha del pedido (empata el id; se ordena una copia) y separados en curso y anteriores.
  const ordenados = [...subPedidos].sort((a, b) => b.fechaCreacion.localeCompare(a.fechaCreacion) || b.id - a.id)
  const enCurso = ordenados.filter((s) => s.estado !== 'ENTREGADO' && s.estado !== 'CANCELADO')
  const anteriores = ordenados.filter((s) => s.estado === 'ENTREGADO' || s.estado === 'CANCELADO')
  const visibles = pestana === 'curso' ? enCurso : anteriores

  const pestanas = [
    { id: 'curso', label: 'En curso', count: enCurso.length },
    { id: 'anteriores', label: 'Anteriores', count: anteriores.length },
  ]

  return (
    <>
      <h1 className="font-display text-display-lg-mobile text-primary lg:text-[52px] lg:leading-[56px]">Pedidos recibidos</h1>
      <p className="mt-3 max-w-xl text-body-md text-on-surface-variant">
        Los platos que te pidieron. Avanzá cada pedido a medida que lo cocinás y lo entregás.
      </p>

      {errorEscritura !== null && (
        <div className="mt-6">
          <Alert title="No pudimos avanzar el pedido" messages={[mensajeAvance(errorEscritura)]} />
        </div>
      )}

      <div className="mt-10">
        <Tabs tabs={pestanas} activeId={pestana} onChange={setPestana} label="Pedidos recibidos" />

        <div role="tabpanel" className="mt-8 space-y-6">
          {visibles.length === 0 && (
            <p className="text-body-md text-on-surface-variant">
              {pestana === 'curso' ? 'No tenés pedidos en curso.' : 'Todavía no tenés pedidos anteriores.'}
            </p>
          )}
          {/* accion: el botón del paso siguiente, o null si no se puede avanzar desde ese estado */}
          {visibles.map((subPedido) => (
            <SubPedidoCard
              key={subPedido.id}
              subPedido={subPedido}
              steps={PASOS_SEGUIMIENTO}
              accion={ACCIONES[subPedido.estado] ?? null}
              onAdvance={setSubPedidoAAvanzar}
            />
          ))}
        </div>
      </div>

      {/* Diálogo: avanzar no se puede deshacer. Cerrado, los textos van vacíos (Dialog no dibuja nada con open en false) */}
      <Dialog
        open={subPedidoAAvanzar !== null}
        title={subPedidoAAvanzar === null ? '' : `${ACCIONES[subPedidoAAvanzar.estado].boton}: pedido n.º ${subPedidoAAvanzar.pedidoId}`}
        message="El cliente va a ver el nuevo estado en su pedido. No se puede volver atrás."
        confirmLabel={subPedidoAAvanzar === null ? '' : ACCIONES[subPedidoAAvanzar.estado].boton}
        confirmVariant="primary"
        cancelLabel="Volver"
        onConfirm={confirmarAvance}
        onCancel={() => setSubPedidoAAvanzar(null)}
      />
    </>
  )
}

export default PedidosRecibidos
