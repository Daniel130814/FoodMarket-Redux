// Administración (ruta /admin, solo ADMIN). Pestaña Pagos: aprobar, rechazar o reembolsar (aprobar habilita a los chefs).
// Pestaña Usuarios: listar, crear y abrir el detalle para editar datos y cambiar el rol.
// Pestaña Categorías: listar, crear, editar y eliminar las categorías de los platos.
// Pestaña Reseñas: listar todas las reseñas (Redux) y eliminar las que no corresponden.
import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Tabs from '../components/comunes/Tabs'
import CategoriasPanel from '../components/admin/CategoriasPanel'
import PagosPanel from '../components/admin/PagosPanel'
import UsuariosPanel from '../components/admin/UsuariosPanel'
import UsuarioDetalleDialog from '../components/admin/UsuarioDetalleDialog'
import ResenasPanel from '../components/admin/ResenasPanel'
import LoadingState from '../components/comunes/LoadingState'
import ErrorState from '../components/comunes/ErrorState'
import { fetchResenas } from '../components/Redux/resenasSlice'
import { fetchCategorias } from '../components/Redux/categoriasSlice'
import { fetchPagos } from '../components/Redux/pagosSlice'
import Alert from '../components/comunes/Alert'
import {
  createUsuario,
  fetchUsuarios,
} from '../components/Redux/usuariosSlice'

// Título del aviso y texto del 400 según la escritura de usuarios: el backend usa el mismo código para cosas distintas.
const TEXTOS_USUARIO = {
  crear: { titulo: 'No pudimos crear la cuenta', error400: 'Ya existe una cuenta con ese usuario o correo.' },
  editar: { titulo: 'No pudimos guardar los cambios', error400: 'Ese correo ya lo usa otra cuenta.' },
  rol: { titulo: 'No pudimos cambiar el rol', error400: 'No podés quitarte a vos mismo el rol de administrador.' },
}

// Texto fijo para un error de usuarios (el mensaje de Axios termina en el código HTTP). operacion: 'crear', 'editar' o 'rol'.
const mensajeUsuario = (error, operacion) => {
  if (error.includes('Network')) {
    return 'No pudimos conectar con el servidor. Revisá que el backend esté funcionando e intentá de nuevo.'
  }
  if (error.includes('400')) {
    return TEXTOS_USUARIO[operacion].error400
  }
  if (error.includes('409')) {
    return 'No se puede quitar el rol de chef mientras tenga platos publicados o agotados, o pedidos sin terminar.'
  }
  if (error.includes('403')) {
    return 'No tenés permisos para administrar usuarios.'
  }
  if (error.includes('404')) {
    return 'El usuario no existe.'
  }
  return 'No pudimos completar la operación.'
}

const ETIQUETAS_ROL = {
  CLIENTE: { texto: 'Cliente', clase: 'badge-leaf' },
  CHEF: { texto: 'Chef', clase: 'badge-sand' },
  ADMIN: { texto: 'Administrador', clase: 'badge-dark' },
}

const FORM_VACIO = { username: '', nombre: '', apellido: '', email: '', password: '', role: 'CLIENTE' }

// Valida con las reglas de UserRequest (ENDPOINTS.md 3.2). Devuelve un mensaje por campo con error; vacío si está bien.
const validar = (datos) => ({
  ...((datos.username.trim().length < 3 || datos.username.trim().length > 50) && {
    username: 'El usuario tiene que tener entre 3 y 50 caracteres.',
  }),
  ...(datos.nombre.trim() === '' && { nombre: 'Escribí el nombre.' }),
  ...(datos.apellido.trim() === '' && { apellido: 'Escribí el apellido.' }),
  ...(!/\S+@\S+\.\S+/.test(datos.email.trim()) && { email: 'Escribí un correo válido.' }),
  ...(datos.password.length < 8 && { password: 'La contraseña tiene que tener al menos 8 caracteres.' }),
})

// Props: onSesionVencida (cierra la sesión ante un 401). El token sale del store.
function Admin({ onSesionVencida }) {
  // Token del store (ruta privada).
  const token = useSelector((state) => state.auth.token)

  // De las reseñas, la vista solo usa la cantidad y el error del borrado (para el 401); el resto lo lee ResenasPanel.
  const dispatch = useDispatch()
  const { resenas, errorEscritura: errorBorradoResena } = useSelector((state) => state.resenas)

  // De los pagos, la vista usa los pendientes, la carga y los errores (para el 401); el resto lo lee PagosPanel.
  const {
    pagos,
    loading: cargandoPagos,
    error: errorPagos,
    errorEscritura: errorEstadoPago,
  } = useSelector((state) => state.pagos)

  // Los usuarios vienen del store; errorEscritura es el error de la última escritura (crear, editar o cambiar el rol).
  const {
    usuarios,
    loading: cargandoUsuarios,
    error: errorUsuarios,
    errorDetalle,
    errorEscritura: errorUsuario,
  } = useSelector((state) => state.usuarios)
  // Última escritura de usuarios que se despachó: 'crear', 'editar' o 'rol'.
  const [operacionUsuario, setOperacionUsuario] = useState('crear')

  // De las categorías, la vista usa la cantidad y el error de las escrituras (para el 401); el resto lo lee su panel.
  const { categorias, errorEscritura } = useSelector((state) => state.categorias)

  const [pestana, setPestana] = useState('pagos')

  // Formulario de usuario nuevo: abierto, datos y errores por campo.
  const [mostrarForm, setMostrarForm] = useState(false)
  const [form, setForm] = useState(FORM_VACIO)
  const [erroresForm, setErroresForm] = useState({})

  // Usuario abierto en el diálogo de detalle, o null si está cerrado.
  const [usuarioAbiertoId, setUsuarioAbiertoId] = useState(null)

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

  // Las reseñas y las categorías, al abrir (rutas públicas, sin token).
  useEffect(() => {
    dispatch(fetchResenas())
    dispatch(fetchCategorias())
  }, [dispatch])

  // Un 401 en una escritura de categorías o al borrar una reseña (token vencido) cierra la sesión.
  useEffect(() => {
    if ([errorEscritura, errorBorradoResena].some((mensaje) => mensaje !== null && mensaje.includes('401'))) {
      onSesionVencida()
    }
    // onSesionVencida queda afuera de las dependencias: App la recrea en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorEscritura, errorBorradoResena])

  if (cargandoPagos || cargandoUsuarios) {
    return <LoadingState message="Cargando los pagos..." />
  }
  const error = errorPagos ?? errorUsuarios
  if (error !== null) {
    return <ErrorState message={error} />
  }

  // Handler de los inputs del formulario nuevo; al corregir un campo limpia su error.
  const handleFormChange = (event) => {
    const { name, value } = event.target
    setForm({ ...form, [name]: value })
    if (erroresForm[name]) {
      setErroresForm({ ...erroresForm, [name]: null })
    }
  }

  const cerrarForm = () => {
    setMostrarForm(false)
    setForm(FORM_VACIO)
    setErroresForm({})
  }

  // Crea un usuario: el slice lo suma a la lista. El formulario se cierra al instante.
  const crearUsuario = (event) => {
    event.preventDefault()

    const errores = validar(form)
    if (Object.keys(errores).length > 0) {
      setErroresForm(errores)
      return
    }

    const datos = {
      username: form.username.trim(),
      nombre: form.nombre.trim(),
      apellido: form.apellido.trim(),
      email: form.email.trim(),
      password: form.password,
      role: form.role,
    }
    setOperacionUsuario('crear')
    dispatch(createUsuario({ datos, token }))
    cerrarForm()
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

        {/* hidden y no un condicional: así los paneles conectados no pierden su estado al cambiar de pestaña */}
        <div hidden={pestana !== 'pagos'}>
          <PagosPanel />
        </div>

        {pestana === 'usuarios' && (
          <>
            {/* El error del cambio de rol no va acá: se muestra dentro del diálogo */}
            {errorUsuario !== null && operacionUsuario !== 'rol' && (
              <div className="mt-6">
                <Alert title={TEXTOS_USUARIO[operacionUsuario].titulo} messages={[mensajeUsuario(errorUsuario, operacionUsuario)]} />
              </div>
            )}
            <UsuariosPanel
              usuarios={usuarios}
              etiquetasRol={ETIQUETAS_ROL}
              mostrarForm={mostrarForm}
              form={form}
              errores={erroresForm}
              onAbrirForm={() => setMostrarForm(true)}
              onCerrarForm={cerrarForm}
              onChange={handleFormChange}
              onCrear={crearUsuario}
              onVerDetalle={setUsuarioAbiertoId}
            />
          </>
        )}

        <div hidden={pestana !== 'categorias'}>
          <CategoriasPanel />
        </div>

        <div hidden={pestana !== 'resenas'}>
          <ResenasPanel />
        </div>
      </div>

      {/* El diálogo de detalle se monta solo con un usuario abierto */}
      {usuarioAbiertoId !== null && (
        <UsuarioDetalleDialog
          usuarioId={usuarioAbiertoId}
          etiquetasRol={ETIQUETAS_ROL}
          errorCarga={errorDetalle === null ? null : mensajeUsuario(errorDetalle, 'editar')}
          errorRol={errorUsuario !== null && operacionUsuario === 'rol' ? mensajeUsuario(errorUsuario, 'rol') : null}
          onOperacion={setOperacionUsuario}
          onCerrar={() => setUsuarioAbiertoId(null)}
        />
      )}
    </>
  )
}

export default Admin
