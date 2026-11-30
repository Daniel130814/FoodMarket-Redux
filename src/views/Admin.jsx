// Administración (ruta /admin, solo ADMIN): pestañas Pagos, Usuarios, Categorías y Reseñas.
// La vista pide las cuatro listas, muestra sus contadores y cierra la sesión ante un 401; cada panel hace lo suyo.
import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Tabs from '../components/comunes/Tabs'
import CategoriasPanel from '../components/admin/CategoriasPanel'
import PagosPanel from '../components/admin/PagosPanel'
import UsuariosPanel from '../components/admin/UsuariosPanel'
import ResenasPanel from '../components/admin/ResenasPanel'
import LoadingState from '../components/comunes/LoadingState'
import ErrorState from '../components/comunes/ErrorState'
import { fetchResenas } from '../components/Redux/resenasSlice'
import { fetchCategorias } from '../components/Redux/categoriasSlice'
import { fetchPagos } from '../components/Redux/pagosSlice'
import { fetchUsuarios } from '../components/Redux/usuariosSlice'

// Props: onSesionVencida (cierra la sesión ante un 401). El token sale del store.
function Admin({ onSesionVencida }) {
  // Token del store (ruta privada).
  const token = useSelector((state) => state.auth.token)
  const dispatch = useDispatch()

  // De cada slice, la vista usa solo lo de los contadores, la carga y los errores (para el 401).
  const {
    pagos,
    loading: cargandoPagos,
    error: errorPagos,
    errorEscritura: errorEstadoPago,
  } = useSelector((state) => state.pagos)
  const {
    usuarios,
    loading: cargandoUsuarios,
    error: errorUsuarios,
    errorDetalle,
    errorEscritura: errorUsuario,
  } = useSelector((state) => state.usuarios)
  const { categorias, errorEscritura: errorCategoria } = useSelector((state) => state.categorias)
  const { resenas, errorEscritura: errorBorradoResena } = useSelector((state) => state.resenas)

  const [pestana, setPestana] = useState('pagos')

  // Al abrir: los pagos de todos los clientes.
  useEffect(() => {
    dispatch(fetchPagos({ token }))
  }, [dispatch, token])

  // Un 401 al pedir o cambiar pagos (token vencido) cierra la sesión.
  useEffect(() => {
    if ([errorPagos, errorEstadoPago].some((mensaje) => mensaje !== null && mensaje.includes('401'))) {
      onSesionVencida()
    }
    // onSesionVencida queda afuera de las dependencias: App la recrea en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorPagos, errorEstadoPago])

  // Al abrir: las cuentas.
  useEffect(() => {
    dispatch(fetchUsuarios({ token }))
  }, [dispatch, token])

  // Un 401 al pedir o modificar usuarios (token vencido) cierra la sesión.
  useEffect(() => {
    const errores = [errorUsuarios, errorDetalle, errorUsuario]
    if (errores.some((mensaje) => mensaje !== null && mensaje.includes('401'))) {
      onSesionVencida()
    }
    // onSesionVencida queda afuera de las dependencias: App la recrea en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorUsuarios, errorDetalle, errorUsuario])

  // Las reseñas se piden solo si el store está vacío (las altas y bajas ya lo actualizan).
  useEffect(() => {
    if (resenas.length === 0) {
      dispatch(fetchResenas())
    }
    // Solo al abrir: resenas queda afuera para no volver a pedir después de borrar una.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch])

  // Las categorías se piden solo si el store está vacío; sus escrituras ya lo actualizan.
  useEffect(() => {
    if (categorias.length === 0) {
      dispatch(fetchCategorias())
    }
    // Solo al abrir: categorias queda afuera para no volver a pedir después de crear o borrar una.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch])

  // Un 401 en una escritura de categorías o al borrar una reseña (token vencido) cierra la sesión.
  useEffect(() => {
    if ([errorCategoria, errorBorradoResena].some((mensaje) => mensaje !== null && mensaje.includes('401'))) {
      onSesionVencida()
    }
    // onSesionVencida queda afuera de las dependencias: App la recrea en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorCategoria, errorBorradoResena])

  if (cargandoPagos || cargandoUsuarios) {
    return <LoadingState message="Cargando los pagos..." />
  }
  const error = errorPagos ?? errorUsuarios
  if (error !== null) {
    return <ErrorState message={error} />
  }

  const pendientes = pagos.filter((pago) => pago.estado === 'PENDIENTE').length

  const pestanas = [
    { id: 'pagos', label: 'Pagos', count: pendientes },
    { id: 'usuarios', label: 'Usuarios', count: usuarios.length },
    { id: 'categorias', label: 'Categorías', count: categorias.length },
    { id: 'resenas', label: 'Reseñas', count: resenas.length },
  ]

  return (
    <>
      <h1 className="font-display text-display-lg-mobile text-primary lg:text-[52px] lg:leading-[56px]">Administración</h1>
      <p className="mt-3 max-w-xl text-body-md text-on-surface-variant">
        Aprobá los pagos de los clientes para que los chefs puedan preparar los pedidos y creá cuentas nuevas.
      </p>

      <div className="mt-10">
        <Tabs tabs={pestanas} activeId={pestana} onChange={setPestana} label="Administración" />

        {/* hidden y no un condicional: así cada panel no pierde su estado al cambiar de pestaña */}
        <div hidden={pestana !== 'pagos'}>
          <PagosPanel />
        </div>

        <div hidden={pestana !== 'usuarios'}>
          <UsuariosPanel />
        </div>

        <div hidden={pestana !== 'categorias'}>
          <CategoriasPanel />
        </div>

        <div hidden={pestana !== 'resenas'}>
          <ResenasPanel />
        </div>
      </div>
    </>
  )
}

export default Admin
