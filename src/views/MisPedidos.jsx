// Mis pedidos (/pedidos, CLIENTE): pedidos en curso y anteriores; permite cancelar los pendientes, pagar y reseñar.
import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import PedidosLista from '../components/pedidos/PedidosLista'
import Tabs from '../components/comunes/Tabs'
import Dialog from '../components/comunes/Dialog'
import ResenaDialog from '../components/pedidos/ResenaDialog'
import PagoDialog from '../components/pedidos/PagoDialog'
import LoadingState from '../components/comunes/LoadingState'
import ErrorState from '../components/comunes/ErrorState'
import Alert from '../components/comunes/Alert'
import { cancelarPedido, fetchPedidos } from '../components/Redux/pedidosSlice'

const API_URL = import.meta.env.VITE_API_URL

// Mensaje de un error de fetch: el del backend, o uno claro si no hubo respuesta (el error no tiene status).
const mensajeDe = (fallo) =>
  fallo.status === undefined
    ? 'No pudimos conectar con el servidor. Revisá que el backend esté funcionando e intentá de nuevo.'
    : fallo.message

// Devuelve `data` o lanza un Error con message y status (fetch no manda los errores HTTP al .catch).
const leerRespuesta = (response) =>
  response.json().then((cuerpo) => {
    if (!response.ok) {
      const fallo = new Error(cuerpo.message)
      fallo.status = response.status
      throw fallo
    }
    return cuerpo.data
  })

// GET con token; las listas vacías llegan como null.
const pedirPrivado = (ruta, token) =>
  fetch(`${API_URL}${ruta}`, { headers: { Authorization: `Bearer ${token}` } })
    .then(leerRespuesta)
    .then((data) => data ?? [])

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

// Props: onSesionVencida (cierra la sesión ante un 401), onAviso (muestra un Toast), onVolverAPedir (App agrega los platos
// a la cesta). El token sale del store.
function MisPedidos({ onSesionVencida, onAviso, onVolverAPedir }) {
  // Token del store (ruta privada).
  const token = useSelector((state) => state.auth.token)
  // Los pedidos vienen del store; errorEscritura es el error de la última cancelación.
  const dispatch = useDispatch()
  const {
    pedidos,
    loading: cargandoPedidos,
    error: errorPedidos,
    errorEscritura,
  } = useSelector((state) => state.pedidos)

  // Un pedido puede tener varios pagos (uno rechazado y un reintento).
  const [pagos, setPagos] = useState([])

  const [cargandoPagos, setCargandoPagos] = useState(true)
  const [errorPagos, setErrorPagos] = useState(null)

  const [pestana, setPestana] = useState('curso')

  // Diálogo de cancelación: id del pedido, o null si está cerrado.
  const [pedidoACancelarId, setPedidoACancelarId] = useState(null)

  // Diálogo de pago: id del pedido (null = cerrado) y medio de pago elegido.
  const [pedidoAPagarId, setPedidoAPagarId] = useState(null)
  const [medioPago, setMedioPago] = useState('TARJETA_CREDITO')

  // Diálogo de reseña: plato a reseñar (null = cerrado), calificación y comentario.
  const [platoAResenar, setPlatoAResenar] = useState(null)
  const [calificacion, setCalificacion] = useState('5')
  const [comentario, setComentario] = useState('')

  // Error de un 400 del backend (se muestra junto al comentario) y envío en curso (evita el doble envío).
  const [errorResena, setErrorResena] = useState(null)
  const [enviandoResena, setEnviandoResena] = useState(false)

  // Platos ya reseñados: la API no tiene "mis reseñas", así que se anotan los de esta sesión y los que dieron 409.
  const [platosResenados, setPlatosResenados] = useState([])

  // Al abrir: los pedidos del cliente.
  useEffect(() => {
    dispatch(fetchPedidos({ token }))
  }, [dispatch, token])

  // Al abrir: GET /pagos.
  useEffect(() => {
    pedirPrivado('/pagos', token)
      .then((listaPagos) => setPagos(listaPagos))
      .catch((fallo) => {
        if (fallo.status === 401) {
          onSesionVencida()
          return
        }
        setErrorPagos(mensajeDe(fallo))
      })
      .finally(() => setCargandoPagos(false))
    // onSesionVencida queda afuera de las dependencias: App la recrea en cada render y el GET se repetiría.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  // Un 401 al pedir o cancelar pedidos (token vencido) cierra la sesión.
  useEffect(() => {
    if ([errorPedidos, errorEscritura].some((mensaje) => mensaje !== null && mensaje.includes('401'))) {
      onSesionVencida()
    }
    // onSesionVencida queda afuera de las dependencias: App la recrea en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorPedidos, errorEscritura])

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

  const abrirPago = (pedidoId) => {
    setMedioPago('TARJETA_CREDITO')
    setPedidoAPagarId(pedidoId)
  }

  // Paga un pedido (POST /pagos/createPago): el monto lo fija el servidor y el pago nace PENDIENTE hasta que lo
  // apruebe un ADMIN. El diálogo se cierra enseguida para que un segundo clic no cree un pago duplicado.
  const confirmarPago = () => {
    const pedidoId = pedidoAPagarId
    setPedidoAPagarId(null)

    fetch(`${API_URL}/pagos/createPago`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`, // ruta privada
      },
      body: JSON.stringify({ medioPago, pedidoId }),
    })
      .then(leerRespuesta)
      .then((creado) => {
        setPagos((actuales) => [...actuales, creado])
        onAviso(`Registramos tu pago del pedido n.º ${pedidoId}. Falta que lo aprueben.`)
      })
      .catch((fallo) => {
        if (fallo.status === 401) {
          onSesionVencida()
          return
        }
        onAviso(mensajeDe(fallo), 'error')
      })
  }

  const abrirResena = (detalle) => {
    setCalificacion('5')
    setComentario('')
    setErrorResena(null)
    setPlatoAResenar(detalle)
  }

  // Reseña un plato (POST /resenas/createResena); el comentario es opcional. El diálogo queda abierto hasta saber el
  // resultado: un 400 (lenguaje no permitido, plato no entregado) se muestra junto al comentario; 409 si ya lo reseñó.
  const confirmarResena = () => {
    if (enviandoResena) {
      return
    }
    const { platoId, platoNombre } = platoAResenar
    setEnviandoResena(true)
    setErrorResena(null)

    fetch(`${API_URL}/resenas/createResena`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`, // ruta privada
      },
      body: JSON.stringify({
        calificacion: Number(calificacion),
        comentario: comentario.trim() === '' ? undefined : comentario.trim(),
        platoId,
      }),
    })
      .then(leerRespuesta)
      .then(() => {
        setPlatoAResenar(null)
        setPlatosResenados((actuales) => [...actuales, platoId])
        onAviso(`Gracias por tu reseña de ${platoNombre}`)
      })
      .catch((fallo) => {
        if (fallo.status === 400) {
          setErrorResena(fallo.message)
          return
        }
        setPlatoAResenar(null)
        if (fallo.status === 401) {
          onSesionVencida()
          return
        }
        // 409: ya existía la reseña; se marca como reseñado para no ofrecer el botón de nuevo.
        if (fallo.status === 409) {
          setPlatosResenados((actuales) => [...actuales, platoId])
        }
        onAviso(mensajeDe(fallo), 'error')
      })
      .finally(() => setEnviandoResena(false))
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
          onPay={abrirPago}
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
        medioPago={medioPago}
        onMedioPagoChange={(event) => setMedioPago(event.target.value)}
        onConfirm={confirmarPago}
        onCancel={() => setPedidoAPagarId(null)}
      />
    </>
  )
}

export default MisPedidos
