// Formulario de datos de la cuenta (views/Perfil): nombre, apellido y correo. Se dibuja con la cuenta ya cargada.
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Alert from '../comunes/Alert'
import FormField from '../comunes/FormField'
import { updateMiUsuario } from '../Redux/usuariosSlice'
import { mostrarAviso } from '../Redux/avisosSlice'

const NOMBRES_ROL = {
  CLIENTE: 'Cliente',
  CHEF: 'Chef',
  ADMIN: 'Administrador',
}

// Texto fijo para el error al guardar los datos de la cuenta (el mensaje de Axios termina en el código HTTP).
const mensajeCuenta = (error) => {
  if (error.includes('Network')) {
    return 'No pudimos conectar con el servidor. Revisá que el backend esté funcionando e intentá de nuevo.'
  }
  if (error.includes('403')) {
    return 'No tenés permisos para modificar esta cuenta.'
  }
  return 'No pudimos guardar los cambios.'
}

const aFormulario = (usuario) => ({
  nombre: usuario.nombre,
  apellido: usuario.apellido,
  email: usuario.email,
})

// Valida con las reglas de UserUpdateRequest (ENDPOINTS.md 3.2): un mensaje por campo con error.
const validar = (datos) => ({
  ...(datos.nombre.trim() === '' && { nombre: 'Escribí el nombre.' }),
  ...(datos.apellido.trim() === '' && { apellido: 'Escribí el apellido.' }),
  ...(!/\S+@\S+\.\S+/.test(datos.email.trim()) && { email: 'Escribí un correo válido.' }),
})

function DatosCuentaForm() {
  const dispatch = useDispatch()
  const token = useSelector((state) => state.auth.token)
  const miUsuario = useSelector((state) => state.usuarios.miUsuario)

  // Lo que se escribió, o null si no se tocó nada: se muestra lo guardado.
  const [edicion, setEdicion] = useState(null)
  const form = edicion ?? aFormulario(miUsuario)
  const [errores, setErrores] = useState({})

  // Guardado en curso (evita el doble envío) y error del backend.
  const [guardando, setGuardando] = useState(false)
  const [errorGuardar, setErrorGuardar] = useState(null)

  // Handler de los inputs; al corregir un campo limpia su error.
  const handleChange = (event) => {
    const { name, value } = event.target
    setEdicion({ ...form, [name]: value })
    if (errores[name]) {
      setErrores({ ...errores, [name]: null })
    }
  }

  // Guarda los datos: el slice actualiza el usuario (y el nombre del Header) sin volver a pedirlo.
  const handleSubmit = (event) => {
    event.preventDefault()

    const nuevosErrores = validar(form)
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores)
      return
    }

    setGuardando(true)
    setErrorGuardar(null)
    const datos = {
      nombre: form.nombre.trim(),
      apellido: form.apellido.trim(),
      email: form.email.trim(),
    }
    // .then para avisar que se guardó o poner el error junto al campo.
    dispatch(updateMiUsuario({ datos, token })).then((resultado) => {
      setGuardando(false)
      if (resultado.error === undefined) {
        setEdicion(null)
        dispatch(mostrarAviso({ texto: 'Guardaste los cambios de tu perfil', tipo: 'exito' }))
        return
      }
      const mensaje = resultado.error.message
      // Con 401 la vista cierra la sesión.
      if (mensaje.includes('401')) {
        return
      }
      // Un 400 ya validados los campos solo puede ser el correo repetido: va junto a ese campo; el resto, en una alerta.
      if (mensaje.includes('400')) {
        setErrores({ email: 'Ese correo ya lo usa otra cuenta.' })
        return
      }
      setErrorGuardar(mensajeCuenta(mensaje))
    })
  }

  return (
    <form className="mt-10 max-w-xl space-y-6" onSubmit={handleSubmit} noValidate>
      {/* No editables: la API ignora el usuario y el rol en PUT /users/me */}
      <dl className="grid gap-4 rounded-xl bg-surface-container-lowest p-5 shadow-ambient sm:grid-cols-2">
        <div>
          <dt className="text-label-md text-on-surface-variant">Usuario</dt>
          <dd className="text-body-md text-primary">@{miUsuario.username}</dd>
        </div>
        <div>
          <dt className="text-label-md text-on-surface-variant">Rol</dt>
          <dd className="text-body-md text-primary">{NOMBRES_ROL[miUsuario.role]}</dd>
        </div>
      </dl>

      {errorGuardar !== null && <Alert title="No pudimos guardar tus datos" messages={[errorGuardar]} />}

      <FormField label="Nombre" name="nombre" value={form.nombre} onChange={handleChange} error={errores.nombre} />
      <FormField label="Apellido" name="apellido" value={form.apellido} onChange={handleChange} error={errores.apellido} />
      <FormField label="Correo electrónico" name="email" type="email" value={form.email} onChange={handleChange} error={errores.email} />

      <button type="submit" className="btn btn-primary" disabled={guardando}>
        {guardando ? 'Guardando...' : 'Guardar cambios'}
      </button>
    </form>
  )
}

export default DatosCuentaForm
