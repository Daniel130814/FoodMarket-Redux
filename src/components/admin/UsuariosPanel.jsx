// Pestaña Usuarios de views/Admin: cuentas (store), alta y detalle. El GET de la lista lo pide la vista, que muestra el contador.
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Alert from '../comunes/Alert'
import FormField from '../comunes/FormField'
import UsuarioDetalleDialog from './UsuarioDetalleDialog'
import { createUsuario } from '../Redux/usuariosSlice'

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

function UsuariosPanel() {
  const dispatch = useDispatch()
  const token = useSelector((state) => state.auth.token)
  // errorEscritura es el error de la última escritura (crear, editar o cambiar el rol).
  const { usuarios, errorDetalle, errorEscritura } = useSelector((state) => state.usuarios)
  // Última escritura que se despachó: 'crear', 'editar' o 'rol'.
  const [operacion, setOperacion] = useState('crear')

  // Formulario de usuario nuevo: abierto, datos y errores por campo.
  const [mostrarForm, setMostrarForm] = useState(false)
  const [form, setForm] = useState(FORM_VACIO)
  const [errores, setErrores] = useState({})

  // Usuario abierto en el diálogo de detalle, o null si está cerrado.
  const [usuarioAbiertoId, setUsuarioAbiertoId] = useState(null)

  // Handler de los inputs del formulario nuevo; al corregir un campo limpia su error.
  const handleChange = (event) => {
    const { name, value } = event.target
    setForm({ ...form, [name]: value })
    if (errores[name]) {
      setErrores({ ...errores, [name]: null })
    }
  }

  const cerrarForm = () => {
    setMostrarForm(false)
    setForm(FORM_VACIO)
    setErrores({})
  }

  // Crea un usuario: el slice lo suma a la lista. El formulario se cierra al instante.
  const crearUsuario = (event) => {
    event.preventDefault()

    const nuevosErrores = validar(form)
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores)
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
    setOperacion('crear')
    dispatch(createUsuario({ datos, token }))
    cerrarForm()
  }

  return (
    <>
      {/* El error del cambio de rol no va acá: se muestra dentro del diálogo */}
      {errorEscritura !== null && operacion !== 'rol' && (
        <div className="mt-6">
          <Alert title={TEXTOS_USUARIO[operacion].titulo} messages={[mensajeUsuario(errorEscritura, operacion)]} />
        </div>
      )}

      <div role="tabpanel" className="mt-8 space-y-4">
        {mostrarForm ? (
          <form
            className="space-y-5 rounded-xl bg-surface-container-lowest p-5 shadow-ambient sm:p-7"
            onSubmit={crearUsuario}
            noValidate
          >
            <h2 className="font-display text-headline-sm text-primary">Nueva cuenta</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Nombre" name="nombre" value={form.nombre} onChange={handleChange} error={errores.nombre} />
              <FormField label="Apellido" name="apellido" value={form.apellido} onChange={handleChange} error={errores.apellido} />
              <FormField label="Usuario" name="username" value={form.username} onChange={handleChange} error={errores.username} autoComplete="off" />
              <FormField label="Correo electrónico" name="email" type="email" value={form.email} onChange={handleChange} error={errores.email} autoComplete="off" />
              <FormField label="Contraseña" name="password" type="password" value={form.password} onChange={handleChange} error={errores.password} autoComplete="new-password" />
              <div>
                <label className="label" htmlFor="role">Rol</label>
                <select id="role" name="role" className="field" value={form.role} onChange={handleChange}>
                  <option value="CLIENTE">Cliente</option>
                  <option value="CHEF">Chef</option>
                  <option value="ADMIN">Administrador</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="submit" className="btn btn-primary">Crear cuenta</button>
              <button type="button" className="btn btn-quiet" onClick={cerrarForm}>Cancelar</button>
            </div>
          </form>
        ) : (
          <button type="button" className="btn btn-secondary" onClick={() => setMostrarForm(true)}>
            Crear usuario
          </button>
        )}

        {/* El rol de un usuario existente se cambia desde "Ver y editar" */}
        {usuarios.map((usuario) => (
          <article
            key={usuario.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-surface-container-lowest p-5 shadow-ambient"
          >
            <div className="min-w-0 flex-1 basis-[220px]">
              <h2 className="font-display text-headline-sm text-primary">{usuario.nombre} {usuario.apellido}</h2>
              <p className="text-body-sm text-on-surface-variant">@{usuario.username} · {usuario.email}</p>
            </div>
            <span className={`badge ${ETIQUETAS_ROL[usuario.role].clase}`}>{ETIQUETAS_ROL[usuario.role].texto}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setUsuarioAbiertoId(usuario.id)}>
              Ver y editar
            </button>
          </article>
        ))}
      </div>

      {/* El diálogo de detalle se monta solo con un usuario abierto */}
      {usuarioAbiertoId !== null && (
        <UsuarioDetalleDialog
          usuarioId={usuarioAbiertoId}
          etiquetasRol={ETIQUETAS_ROL}
          errorCarga={errorDetalle === null ? null : mensajeUsuario(errorDetalle, 'editar')}
          errorRol={errorEscritura !== null && operacion === 'rol' ? mensajeUsuario(errorEscritura, 'rol') : null}
          onOperacion={setOperacion}
          onCerrar={() => setUsuarioAbiertoId(null)}
        />
      )}
    </>
  )
}

export default UsuariosPanel
