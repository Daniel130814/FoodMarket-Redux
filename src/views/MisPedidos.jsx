// Mis pedidos (/pedidos, CLIENTE): pedidos en curso y anteriores; permite cancelar los pendientes, pagar y reseñar.
import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import PedidosLista from '../components/pedidos/PedidosLista'
import Tabs from '../components/comunes/Tabs'
import Dialog from '../components/comunes/Dialog'
import ResenaDialog from '../components/pedidos/ResenaDialog'
import PagoDialog from '../components/pedidos/PagoDialog'
import LoadingState from '../components/comunes/LoadingState'
import ErrorState from '../components/comunes/ErrorState'
import Alert from '../components/comunes/Alert'
import { cancelarPedido, fetchPedidos } from '../components/Redux/pedidosSlice'
import { createPago, fetchPagos } from '../components/Redux/pagosSlice'
import { createResena } from '../components/Redux/resenasSlice'
import { mostrarAviso } from '../components/Redux/avisosSlice'

// Texto fijo para el error al cancelar un pedido (el mensaje de Axios termina en el código HTTP).
const mensajeCancelacion = (error) => {
  if (error.includes('Network')) {
    return 'No pudimos conectar con el servidor. Revisá que el backend esté funcionando e intentá de nuevo.'
  }
  if (error.includes('409')) {
    return 'Solo se puede cancelar un pedido que está pendiente de confirmación.'
  }
  if (error.includes('403')) {
    return 'No tenés permisos para cancelar este pedido.'
  }
  if (error.includes('404')) {
    return 'El pedido ya no existe.'
  }
  return 'No pudimos cancelar el pedido.'
}

// Texto fijo para el error al registrar un pago. El 503 es de un medio de pago que el backend no tiene disponible.
const mensajePago = (error) => {
  if (error.includes('Network')) {
    return 'No pudimos conectar con el servidor. Revisá que el backend esté funcionando e intentá de nuevo.'
  }
  if (error.includes('400')) {
    return 'Los pagos de este pedido están bloqueados.'
  }
  if (error.includes('409')) {
    return 'El pedido está cancelado o ya tiene un pago aprobado.'
  }
  if (error.includes('503')) {
    return 'Ese medio de pago no está disponible por ahora. Probá con otro.'
  }
  return 'Ocurrió un problema con el pago.'
}

// Texto fijo para el error al publicar una reseña. El backend usa 400 tanto con lenguaje ofensivo como si el plato
// todavía no fue entregado.
const mensajeResena = (error) => {
  if (error.includes('Network')) {
    return 'No pudimos conectar con el servidor. Revisá que el backend esté funcionando e intentá de nuevo.'
  }
  if (error.includes('400')) {
    return 'No pudimos publicar tu reseña: revisá que el comentario no tenga lenguaje ofensivo y que el plato ya esté entregado.'
  }
  if (error.includes('409')) {
    return 'Ya habías reseñado este plato.'
  }
  if (error.includes('403')) {
    return 'No tenés permisos para reseñar.'
  }
  if (error.includes('404')) {
    return 'El plato ya no existe.'
  }
  return 'No pudimos publicar tu reseña.'
}

// Estado del pedido -> texto para el cliente. CANCELADO no está: se muestra aparte, con su propio badge.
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

// Props: onSesionVencida (cierra la sesión ante un 401), onVolverAPedir (App agrega los platos a la cesta). El token sale
// del store.
function MisPedidos({ onSesionVencida, onVolverAPedir }) {
  // Token del store (ruta privada).
  const token = useSelector((state) => state.auth.token)
  const navigate = useNavigate()
  // Los pedidos vienen del store; errorEscritura es el error de la última cancelación.
  const dispatch = useDispatch()
  const {
    pedidos,
    loading: cargandoPedidos,
    error: errorPedidos,
    errorEscritura,
  } = useSelector((state) => state.pedidos)

  // Un pedido puede tener varios pagos (uno rechazado y un reintento).
  const {
    pagos,
    loading: cargandoPagos,
    error: errorPagos,
    errorEscritura: errorPago,
  } = useSelector((state) => state.pagos)

  const [pestana, setPestana] = useState('curso')

  // Diálogo de cancelación: id del pedido, o null si está cerrado.
  const [pedidoACancelarId, setPedidoACancelarId] = useState(null)

  // Diálogo de pago: id del pedido (null = cerrado) y envío en curso.
  const [pedidoAPagarId, setPedidoAPagarId] = useState(null)
  const [enviandoPago, setEnviandoPago] = useState(false)

  // Diálogo de reseña: plato a reseñar (null = cerrado), calificación y comentario.
  const [platoAResenar, setPlatoAResenar] = useState(null)
  const [calificacion, setCalificacion] = useState('5')
  const [comentario, setComentario] = useState('')

  // Error de un 400 del backend (se muestra junto al comentario) y envío en curso (evita el doble envío).
  const [errorResena, setErrorResena] = useState(null)
  const [enviandoResena, setEnviandoResena] = useState(false)

  // Platos ya reseñados: la API no tiene "mis reseñas", así que se anotan los de esta sesión y los que dieron 409.
  const [platosResenados, setPlatosResenados] = useState([])

  // Al abrir: los pedidos y los pagos del cliente.
  useEffect(() => {
    dispatch(fetchPedidos({ token }))
    dispatch(fetchPagos({ token }))
  }, [dispatch, token])

  // Un 401 al pedir, cancelar o pagar (token vencido) cierra la sesión.
  useEffect(() => {
    const errores = [errorPedidos, errorEscritura, errorPagos, errorPago]
    if (errores.some((mensaje) => mensaje !== null && mensaje.includes('401'))) {
      onSesionVencida()
    }
    // onSesionVencida queda afuera de las dependencias: App la recrea en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorPedidos, errorEscritura, errorPagos, errorPago])

  if (cargandoPedidos || cargandoPagos) {
    return <LoadingState message="Cargando tus pedidos..." />
  }
  const error = errorPedidos ?? errorPagos
  if (error !== null) {
    return <ErrorState message={error} />
  }

  // Último pago de un pedido (el más nuevo por fecha) o null si no tiene.
  const ultimoPago = (pedidoId) => {
    const delPedido = pagos
      .filter((pago) => pago.pedidoId === pedidoId)
      .sort((a, b) => b.fechaCreacion.localeCompare(a.fechaCreacion))
    return delPedido.length === 0 ? null : delPedido[0]
  }

  // Pedidos de más nuevo a más viejo (se ordena una copia: sort modifica el array) y separados en curso y anteriores.
  const ordenados = [...pedidos].sort((a, b) => b.fechaCreacion.localeCompare(a.fechaCreacion))
  const enCurso = ordenados.filter((pedido) => pedido.estado !== 'ENTREGADO' && pedido.estado !== 'CANCELADO')
  const anteriores = ordenados.filter((pedido) => pedido.estado === 'ENTREGADO' || pedido.estado === 'CANCELADO')
  const pedidosVisibles = pestana === 'curso' ? enCurso : anteriores

  const pestanas = [
    { id: 'curso', label: 'En curso', count: enCurso.length },
    { id: 'anteriores', label: 'Anteriores', count: anteriores.length },
  ]

  // Cancela un pedido. Solo los PENDIENTE (si no, 409); el backend repone el stock y el slice reemplaza el pedido.
  const confirmarCancelacion = () => {
    dispatch(cancelarPedido({ id: pedidoACancelarId, token }))
    setPedidoACancelarId(null)
  }

  // Registra otro intento de pago y muestra su estado. El diálogo queda abierto hasta saber el resultado (por eso el
  // .then): si falla, avisa y se puede reintentar.
  const confirmarPago = (datosPago) => {
    if (enviandoPago || pedidoAPagarId === null) {
      return
    }
    setEnviandoPago(true)

    dispatch(createPago({ ...datosPago, pedidoId: pedidoAPagarId, token })).then((resultado) => {
      setEnviandoPago(false)
      if (resultado.error === undefined) {
        setPedidoAPagarId(null)
        navigate(`/pedidos/pago/${resultado.payload.id}`)
        return
      }
      // Con 401 el efecto de arriba cierra la sesión.
      if (resultado.error.message.includes('401')) {
        return
      }
      dispatch(mostrarAviso({ texto: mensajePago(resultado.error.message), tipo: 'error' }))
    })
  }

  const abrirResena = (detalle) => {
    setCalificacion('5')
    setComentario('')
    setErrorResena(null)
    setPlatoAResenar(detalle)
  }

  // Reseña un plato; el comentario es opcional. El diálogo queda abierto hasta saber el resultado (por eso el .then):
  // un 400 se muestra junto al comentario; 409 si ya lo reseñó.
  const confirmarResena = () => {
    if (enviandoResena) {
      return
    }
    const { platoId, platoNombre } = platoAResenar
    setEnviandoResena(true)
    setErrorResena(null)

    dispatch(
      createResena({
        calificacion: Number(calificacion),
        comentario: comentario.trim() === '' ? undefined : comentario.trim(),
        platoId,
        token,
      }),
    ).then((resultado) => {
      setEnviandoResena(false)
      if (resultado.error === undefined) {
        setPlatoAResenar(null)
        setPlatosResenados((actuales) => [...actuales, platoId])
        dispatch(mostrarAviso({ texto: `Gracias por tu reseña de ${platoNombre}`, tipo: 'exito' }))
        return
      }

      const mensaje = resultado.error.message
      if (mensaje.includes('400')) {
        setErrorResena(mensajeResena(mensaje))
        return
      }
      setPlatoAResenar(null)
      if (mensaje.includes('401')) {
        onSesionVencida()
        return
      }
      // 409: ya existía la reseña; se marca como reseñado para no ofrecer el botón de nuevo.
      if (mensaje.includes('409')) {
        setPlatosResenados((actuales) => [...actuales, platoId])
      }
      dispatch(mostrarAviso({ texto: mensajeResena(mensaje), tipo: 'error' }))
    })
  }

  return (
    <>
      <h1 className="font-display text-display-lg-mobile text-primary lg:text-[52px] lg:leading-[56px]">Mis pedidos</h1>
      <p className="mt-3 max-w-xl text-body-md text-on-surface-variant">
        Seguí lo que se está cocinando y revisá tus pedidos anteriores.
      </p>

      {errorEscritura !== null && (
        <div className="mt-6">
          <Alert title="No pudimos cancelar el pedido" messages={[mensajeCancelacion(errorEscritura)]} />
        </div>
      )}

      <div className="mt-10">
        <Tabs tabs={pestanas} activeId={pestana} onChange={setPestana} label="Pedidos" />

        <PedidosLista
          pedidos={pedidosVisibles}
          emptyMessage={pestana === 'curso' ? 'No tenés pedidos en curso.' : 'Todavía no tenés pedidos anteriores.'}
          steps={PASOS_SEGUIMIENTO}
          getPayment={ultimoPago}
          reviewedPlatoIds={platosResenados}
          onCancel={setPedidoACancelarId}
          onPay={setPedidoAPagarId}
          onReview={abrirResena}
          onReorder={onVolverAPedir}
        />
      </div>

      <Dialog
        open={pedidoACancelarId !== null}
        title={`¿Cancelar el pedido n.º ${pedidoACancelarId}?`}
        message="Se repone el stock de los platos. Solo se puede cancelar mientras el pedido está pendiente de confirmación."
        confirmLabel="Cancelar pedido"
        cancelLabel="Mantener pedido"
        onConfirm={confirmarCancelacion}
        onCancel={() => setPedidoACancelarId(null)}
      />

      <ResenaDialog
        plato={platoAResenar}
        calificacion={calificacion}
        comentario={comentario}
        onCalificacionChange={(event) => setCalificacion(event.target.value)}
        errorBackend={errorResena}
        enviando={enviandoResena}
        onComentarioChange={(event) => {
          setComentario(event.target.value)
          setErrorResena(null)
        }}
        onConfirm={confirmarResena}
        onCancel={() => {
          setPlatoAResenar(null)
          setErrorResena(null)
        }}
      />

      <PagoDialog
        pedidoId={pedidoAPagarId}
        enviando={enviandoPago}
        onConfirm={confirmarPago}
        onCancel={() => {
          if (!enviandoPago) {
            setPedidoAPagarId(null)
          }
        }}
      />
    </>
  )
}

export default MisPedidos
