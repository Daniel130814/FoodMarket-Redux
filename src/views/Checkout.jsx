// Checkout (/checkout, CLIENTE): se elige o crea el domicilio de entrega, se elige el medio de pago y se confirma el pedido.
import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import DomicilioPicker from '../components/cesta/DomicilioPicker'
import DomicilioForm from '../components/cesta/DomicilioForm'
import OrderSummary from '../components/cesta/OrderSummary'
import MedioPagoSelect from '../components/pedidos/MedioPagoSelect'
import EmptyState from '../components/comunes/EmptyState'
import Alert from '../components/comunes/Alert'
import LoadingState from '../components/comunes/LoadingState'
import ErrorState from '../components/comunes/ErrorState'
import { createDomicilio, fetchDomicilios } from '../components/Redux/domiciliosSlice'
import { createPedido } from '../components/Redux/pedidosSlice'
import { createPago } from '../components/Redux/pagosSlice'
import { mostrarAviso } from '../components/Redux/avisosSlice'

// Texto fijo para el error al guardar un domicilio (el mensaje de Axios termina en el código HTTP).
const mensajeDomicilio = (error) => {
  if (error.includes('Network')) {
    return 'No pudimos conectar con el servidor. Revisá que el backend esté funcionando e intentá de nuevo.'
  }
  if (error.includes('400')) {
    return 'Revisá los datos del domicilio e intentá de nuevo.'
  }
  if (error.includes('403')) {
    return 'No tenés permisos para guardar domicilios.'
  }
  return 'No pudimos guardar el domicilio.'
}

// Texto fijo para el error al confirmar el pedido. El backend usa 400 tanto sin stock como con un plato no publicado.
const mensajeCheckout = (error) => {
  if (error.includes('Network')) {
    return 'No pudimos conectar con el servidor. Revisá que el backend esté funcionando e intentá de nuevo.'
  }
  if (error.includes('400') || error.includes('409')) {
    return 'Algún plato no tiene stock suficiente o ya no está disponible. Revisá tu cesta.'
  }
  if (error.includes('403')) {
    return 'No tenés permisos para usar ese domicilio o confirmar este pedido.'
  }
  if (error.includes('404')) {
    return 'El domicilio o algún plato de tu cesta ya no existe.'
  }
  return 'No pudimos confirmar tu pedido.'
}

// Texto fijo para el error al registrar el pago. El 503 es de un medio de pago que el backend no tiene disponible.
const mensajePago = (error) => {
  if (error.includes('Network')) {
    return 'No pudimos conectar con el servidor.'
  }
  if (error.includes('400')) {
    return 'Los pagos de este pedido están bloqueados.'
  }
  if (error.includes('409')) {
    return 'El pedido está cancelado o ya tiene un pago aprobado.'
  }
  if (error.includes('503')) {
    return 'Ese medio de pago no está disponible por ahora.'
  }
  return 'Ocurrió un problema con el pago.'
}

const FORM_VACIO = {
  calle: '',
  numero: '',
  piso: '',
  departamento: '',
  ciudad: '',
  provincia: '',
  codigoPostal: '',
  indicacionesEntrega: '',
}

// Campos obligatorios para la API; los demás son opcionales.
const CAMPOS_OBLIGATORIOS = ['calle', 'numero', 'ciudad', 'provincia', 'codigoPostal']

// Props: onSesionVencida (401), onPedidoCreado (App vacía la cesta del store). El token y la cesta salen del store.
function Checkout({ onSesionVencida, onPedidoCreado }) {
  // Token del store (ruta privada).
  const token = useSelector((state) => state.auth.token)
  const navigate = useNavigate()
  const { carrito, loading: cargandoCarrito } = useSelector((state) => state.carrito)
  const { items, totalEstimado } = carrito
  const unidades = items.reduce((suma, item) => suma + item.cantidad, 0)

  // Los domicilios vienen del store; errorEscritura es el error del último alta.
  const dispatch = useDispatch()
  const { domicilios, loading: cargando, error, errorEscritura } = useSelector((state) => state.domicilios)
  // Errores del checkout y del pago en el store: el efecto de abajo los mira para el 401.
  const errorPedido = useSelector((state) => state.pedidos.errorEscritura)
  const errorPago = useSelector((state) => state.pagos.errorEscritura)

  const [domicilioElegidoId, setDomicilioElegidoId] = useState(null)

  // Medio de pago elegido (solo el medio: no se guardan datos de tarjeta).
  const [medioPago, setMedioPago] = useState('TARJETA_CREDITO')

  // Formulario de domicilio nuevo: abierto, datos y errores por campo.
  const [mostrarForm, setMostrarForm] = useState(false)
  const [formDomicilio, setFormDomicilio] = useState(FORM_VACIO)
  const [erroresForm, setErroresForm] = useState({})

  // Errores al confirmar el pedido (stock insuficiente, plato no publicado...).
  const [conflictos, setConflictos] = useState([])

  // Confirmación en curso: deshabilita el botón para que un doble clic no cree dos pedidos.
  const [confirmando, setConfirmando] = useState(false)

  // Al abrir: los domicilios del cliente.
  useEffect(() => {
    dispatch(fetchDomicilios({ token }))
  }, [dispatch, token])

  // Un 401 al pedir o guardar domicilios, al confirmar o al pagar (token vencido) cierra la sesión.
  useEffect(() => {
    const errores = [error, errorEscritura, errorPedido, errorPago]
    if (errores.some((mensaje) => mensaje !== null && mensaje.includes('401'))) {
      onSesionVencida()
    }
    // onSesionVencida queda afuera de las dependencias: App la recrea en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error, errorEscritura, errorPedido, errorPago])

  if (cargando || cargandoCarrito) {
    return <LoadingState message="Cargando tus domicilios..." />
  }
  if (error !== null) {
    return <ErrorState message={error} />
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title="Tu cesta está vacía"
        message="Sumá platos de los chefs de tu barrio para poder finalizar la compra."
        actionLabel="Ver platos de hoy"
        onAction={() => navigate('/catalogo')}
      />
    )
  }

  // Handler de los inputs del formulario de domicilio.
  const handleFormChange = (event) => {
    const { name, value } = event.target
    setFormDomicilio({ ...formDomicilio, [name]: value })
    if (erroresForm[name]) {
      setErroresForm({ ...erroresForm, [name]: null })
    }
  }

  const cancelarForm = () => {
    setMostrarForm(false)
    setFormDomicilio(FORM_VACIO)
    setErroresForm({})
  }

  // Guarda el domicilio nuevo tras validar los obligatorios: el slice lo suma a la lista. El formulario se cierra al instante.
  const guardarDomicilio = (event) => {
    event.preventDefault()

    const faltantes = CAMPOS_OBLIGATORIOS.filter((nombre) => formDomicilio[nombre].trim() === '')
    if (faltantes.length > 0) {
      setErroresForm(Object.fromEntries(faltantes.map((nombre) => [nombre, 'Este dato es obligatorio.'])))
      return
    }

    // Los opcionales vacíos van como null, como los devuelve la API.
    const opcional = (valor) => (valor.trim() === '' ? null : valor.trim())

    const datos = {
      calle: formDomicilio.calle.trim(),
      numero: formDomicilio.numero.trim(),
      piso: opcional(formDomicilio.piso),
      departamento: opcional(formDomicilio.departamento),
      ciudad: formDomicilio.ciudad.trim(),
      provincia: formDomicilio.provincia.trim(),
      codigoPostal: formDomicilio.codigoPostal.trim(),
      indicacionesEntrega: opcional(formDomicilio.indicacionesEntrega),
    }

    dispatch(createDomicilio({ datos, token }))
    cancelarForm()
  }

  // Confirma el pedido (checkout): el backend valida y descuenta el stock, arma un subpedido por chef
  // y vacía la cesta del servidor. Con el pedido creado registra el pago: queda PENDIENTE
  // hasta que lo apruebe un ADMIN. Si el pago falla, el pedido ya existe y se puede pagar desde Mis pedidos.
  const confirmar = () => {
    setConfirmando(true)
    setConflictos([])

    // .then porque el pago necesita el id del pedido recién creado.
    dispatch(createPedido({ domicilioEntregaId: domicilioElegidoId, token })).then((resultado) => {
      if (resultado.error !== undefined) {
        // El 401 lo resuelve el efecto de arriba.
        setConflictos([mensajeCheckout(resultado.error.message)])
        setConfirmando(false)
        return
      }

      const pedido = resultado.payload
      onPedidoCreado()
      dispatch(createPago({ medioPago, pedidoId: pedido.id, token })).then((pago) => {
        if (pago.error === undefined) {
          const texto = `Registramos tu pago del pedido n.º ${pedido.id}. Falta que lo aprueben.`
          dispatch(mostrarAviso({ texto, tipo: 'exito' }))
          navigate('/pedidos')
          return
        }
        // Con 401 el efecto de arriba cierra la sesión.
        if (pago.error.message.includes('401')) {
          return
        }
        const texto = `Tu pedido n.º ${pedido.id} se creó, pero no pudimos registrar el pago: ${mensajePago(pago.error.message)} Podés pagarlo desde Mis pedidos.`
        dispatch(mostrarAviso({ texto, tipo: 'error' }))
        navigate('/pedidos')
      })
    })
  }

  return (
    <>
      <Link to="/cesta" className="inline-flex min-h-[44px] items-center gap-1 text-label-lg text-on-surface-variant hover:text-primary">
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
        Volver a la cesta
      </Link>
      <h1 className="mt-4 font-display text-display-lg-mobile text-primary lg:text-[52px] lg:leading-[56px]">Finalizar compra</h1>

      {conflictos.length > 0 && (
        <div className="mt-6">
          <Alert title="No pudimos confirmar tu pedido" messages={conflictos} />
        </div>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-8">
          <DomicilioPicker domicilios={domicilios} selectedId={domicilioElegidoId} onSelect={setDomicilioElegidoId} />

          {errorEscritura !== null && (
            <div className="mt-4">
              <Alert title="No pudimos guardar el domicilio" messages={[mensajeDomicilio(errorEscritura)]} />
            </div>
          )}

          {mostrarForm ? (
            <DomicilioForm
              datos={formDomicilio}
              errores={erroresForm}
              onChange={handleFormChange}
              onSubmit={guardarDomicilio}
              onCancel={cancelarForm}
            />
          ) : (
            <div className="mt-4">
              <button type="button" className="btn btn-secondary" onClick={() => setMostrarForm(true)}>
                Agregar domicilio nuevo
              </button>
            </div>
          )}

          {domicilioElegidoId === null && (
            <p className="mt-4 text-body-sm text-on-surface-variant">Elegí un domicilio para poder confirmar el pedido.</p>
          )}

          <section className="mt-10 max-w-md" aria-labelledby="h-pago">
            <h2 id="h-pago" className="font-display text-headline-sm text-primary">Pago</h2>
            <p className="mb-3 mt-1 text-body-sm text-on-surface-variant">
              Elegí cómo vas a pagar. Registramos el pago con el pedido y queda pendiente hasta que lo aprueben.
            </p>
            <MedioPagoSelect value={medioPago} onChange={(event) => setMedioPago(event.target.value)} />
          </section>
        </div>
        <div className="lg:col-span-4">
          <OrderSummary
            units={unidades}
            subtotal={totalEstimado}
            onConfirm={confirmar}
            buttonLabel="Confirmar y pagar"
            disabled={domicilioElegidoId === null || confirmando}
          />
        </div>
      </div>
    </>
  )
}

export default Checkout
