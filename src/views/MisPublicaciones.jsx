// Mis publicaciones (/mis-publicaciones, solo CHEF): sus platos en cualquier estado, con stock, pausa, descuento y eliminar.
import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import FilterChips from '../components/platos/FilterChips'
import PublicationRow from '../components/chef/PublicationRow'
import Dialog from '../components/comunes/Dialog'
import ContenidoAsync from '../components/comunes/ContenidoAsync'
import Alert from '../components/comunes/Alert'
import {
  deleteDescuento,
  deletePlato,
  fetchMisPlatos,
  updateDescuento,
  updateEstadoPlato,
  updateStockPlato,
} from '../components/Redux/misPlatosSlice'

// El backend responde 400 por motivos distintos según el cambio.
const TEXTOS_400 = {
  stock: 'El stock tiene que ser 0 o más.',
  estado: 'Para publicar un plato tiene que tener al menos una imagen.',
  descuento: 'El descuento tiene que estar entre 0 y 99,99.',
  eliminar: 'No pudimos eliminar el plato.',
}

// Texto fijo para el error de un cambio (el mensaje de Axios termina en el código HTTP).
const mensajePublicacion = (error, operacion) => {
  if (error.includes('Network')) {
    return 'No pudimos conectar con el servidor. Revisá que el backend esté funcionando e intentá de nuevo.'
  }
  if (error.includes('400')) {
    return TEXTOS_400[operacion]
  }
  if (error.includes('403')) {
    return 'No tenés permisos sobre este plato.'
  }
  if (error.includes('404')) {
    return 'El plato ya no existe.'
  }
  return 'No pudimos completar la operación.'
}

// Props: onSesionVencida (cierra la sesión ante un 401). El token sale del store.
function MisPublicaciones({ onSesionVencida }) {
  // Token del store (ruta privada).
  const token = useSelector((state) => state.auth.token)

  // Las publicaciones vienen del store; errorEscritura es el error del último cambio.
  const dispatch = useDispatch()
  const { misPlatos: platos, loading: cargando, error, errorEscritura } = useSelector((state) => state.misPlatos)
  // Último cambio que se despachó: 'stock', 'estado', 'descuento' o 'eliminar'.
  const [operacion, setOperacion] = useState('stock')

  // Filtro activo: 'todas' o un estado del plato.
  const [filtro, setFiltro] = useState('todas')

  // Diálogo de eliminar: id del plato, o null si está cerrado.
  const [platoAEliminarId, setPlatoAEliminarId] = useState(null)

  // Diálogo de descuento: id del plato (null = cerrado), texto del porcentaje y su error.
  const [platoDescuentoId, setPlatoDescuentoId] = useState(null)
  const [descuentoTexto, setDescuentoTexto] = useState('')
  const [errorDescuento, setErrorDescuento] = useState(null)

  // Al abrir: las publicaciones del chef, en todos los estados. Solo si el store está vacío: sus cambios ya lo actualizan.
  useEffect(() => {
    if (platos.length === 0) {
      dispatch(fetchMisPlatos({ token }))
    }
    // Solo al abrir: platos queda afuera para no volver a pedir después de crear, editar o borrar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, token])

  // Un 401 al pedir o cambiar publicaciones (token vencido) cierra la sesión.
  useEffect(() => {
    if ([error, errorEscritura].some((mensaje) => mensaje !== null && mensaje.includes('401'))) {
      onSesionVencida()
    }
    // onSesionVencida queda afuera de las dependencias: App la recrea en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error, errorEscritura])

  // Ajusta el stock: el backend pasa PUBLICADO a AGOTADO con stock 0 y de AGOTADO a PUBLICADO si hay stock.
  const ajustarStock = (platoId, stock) => {
    setOperacion('stock')
    dispatch(updateStockPlato({ id: platoId, stockDisponible: stock, token }))
  }

  // Pausa un plato o reactiva uno pausado (mandando PUBLICADO; el backend responde 400 si no tiene imagen).
  const pausarOReactivar = (platoId) => {
    const plato = platos.find((p) => p.id === platoId)
    const estado = plato.estado === 'PAUSADO' ? 'PUBLICADO' : 'PAUSADO'

    setOperacion('estado')
    dispatch(updateEstadoPlato({ id: platoId, estado, token }))
  }

  // Aplica (0,01 a 99,99) o quita (con 0) el descuento de un plato.
  const aplicarDescuento = (platoId, porcentaje) => {
    setOperacion('descuento')
    if (porcentaje === 0) {
      dispatch(deleteDescuento({ id: platoId, token }))
      return
    }
    dispatch(updateDescuento({ id: platoId, porcentaje, token }))
  }

  // Elimina un plato. Si tiene historial el backend lo deja PAUSADO: ahí sigue en la lista.
  const eliminarPlato = (platoId) => {
    setOperacion('eliminar')
    dispatch(deletePlato({ id: platoId, token }))
  }

  const contar = (estado) => platos.filter((plato) => plato.estado === estado).length

  const opciones = [
    { id: 'todas', label: 'Todas', count: platos.length },
    { id: 'PUBLICADO', label: 'Publicados', count: contar('PUBLICADO') },
    { id: 'AGOTADO', label: 'Agotados', count: contar('AGOTADO') },
    { id: 'PAUSADO', label: 'Pausados', count: contar('PAUSADO') },
    { id: 'BORRADOR', label: 'Borradores', count: contar('BORRADOR') },
  ]

  const platosVisibles = filtro === 'todas' ? platos : platos.filter((plato) => plato.estado === filtro)

  const platoAEliminar = platos.find((plato) => plato.id === platoAEliminarId)
  const platoDescuento = platos.find((plato) => plato.id === platoDescuentoId)

  const abrirDescuento = (plato) => {
    setPlatoDescuentoId(plato.id)
    setDescuentoTexto(String(plato.descuentoPorcentaje))
    setErrorDescuento(null)
  }

  // Valida como la API: un número entre 0 y 99,99 (Number('') da 0, por eso se revisa aparte el campo vacío).
  const confirmarDescuento = () => {
    const porcentaje = Number(descuentoTexto)
    if (descuentoTexto.trim() === '' || Number.isNaN(porcentaje) || porcentaje < 0 || porcentaje > 99.99) {
      setErrorDescuento('Ingresá un porcentaje entre 0 y 99,99.')
      return
    }
    aplicarDescuento(platoDescuentoId, porcentaje)
    setPlatoDescuentoId(null)
  }

  const confirmarEliminar = () => {
    eliminarPlato(platoAEliminarId)
    setPlatoAEliminarId(null)
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="font-display text-display-lg-mobile text-primary lg:text-[52px] lg:leading-[56px]">Mis publicaciones</h1>
          <p className="mt-3 max-w-xl text-body-lg text-on-surface-variant">
            Manejá el stock, los descuentos y lo que se ve en el catálogo.
          </p>
        </div>
        <Link to="/publicar" className="btn btn-primary">
          <span className="material-symbols-outlined">add</span>Publicar un plato
        </Link>
      </div>

      {errorEscritura !== null && (
        <div className="mt-6">
          <Alert title="No pudimos cambiar la publicación" messages={[mensajePublicacion(errorEscritura, operacion)]} />
        </div>
      )}

      <div className="mt-10">
        <FilterChips options={opciones} activeId={filtro} onChange={setFiltro} label="Filtrar publicaciones por estado" />
      </div>

      <section aria-label="Lista de publicaciones" className="mt-6">
        {/* Encabezados de la tabla (pantallas medianas y grandes) */}
        <div className="hidden grid-cols-[88px_minmax(0,1fr)_150px_170px_auto] gap-x-6 border-b border-hairline pb-3 text-label-md text-on-surface-variant md:grid" aria-hidden="true">
          <span></span><span>Plato</span><span>Precio</span><span>Stock</span><span className="text-right">Acciones</span>
        </div>
        <ContenidoAsync
          cargando={cargando}
          error={error}
          vacio={platosVisibles.length === 0}
          mensajeCarga="Cargando tus publicaciones..."
          mensajeVacio="No tenés platos en este estado."
        >
          <ul className="divide-hair">
            {platosVisibles.map((plato) => (
              <PublicationRow
                key={plato.id}
                plato={plato}
                onStockChange={ajustarStock}
                onTogglePause={pausarOReactivar}
                onOpenDiscount={abrirDescuento}
                onOpenDelete={setPlatoAEliminarId}
              />
            ))}
          </ul>
        </ContenidoAsync>
      </section>

      <Dialog
        open={platoAEliminarId !== null}
        title={platoAEliminar === undefined ? '' : `¿Eliminar ${platoAEliminar.nombre}?`}
        message="Si el plato ya tiene pedidos o reseñas no se borra: queda pausado y deja de verse en el catálogo."
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        onConfirm={confirmarEliminar}
        onCancel={() => setPlatoAEliminarId(null)}
      />
      <Dialog
        open={platoDescuentoId !== null}
        title={platoDescuento === undefined ? '' : `Descuento para ${platoDescuento.nombre}`}
        message="Ingresá un porcentaje entre 0 y 99,99. Con 0 se quita el descuento."
        confirmLabel="Aplicar descuento"
        confirmVariant="primary"
        cancelLabel="Cancelar"
        onConfirm={confirmarDescuento}
        onCancel={() => setPlatoDescuentoId(null)}
      >
        <div className="mt-5">
          <label className="label" htmlFor="descuento">Porcentaje de descuento</label>
          <input
            id="descuento"
            type="number"
            min="0"
            max="99.99"
            step="0.01"
            className="field"
            value={descuentoTexto}
            onChange={(event) => {
              setDescuentoTexto(event.target.value)
              setErrorDescuento(null)
            }}
            aria-invalid={errorDescuento !== null ? 'true' : 'false'}
          />
          {errorDescuento !== null && (
            <p className="hint hint--error" role="alert">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">error</span>
              <span>{errorDescuento}</span>
            </p>
          )}
        </div>
      </Dialog>
    </>
  )
}

export default MisPublicaciones
