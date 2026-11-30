// Formulario de cambio de contraseña (views/Perfil). El 401 lo resuelve la vista mirando el error del store.
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Alert from '../comunes/Alert'
import FormField from '../comunes/FormField'
import { updatePassword } from '../Redux/usuariosSlice'
import { mostrarAviso } from '../Redux/avisosSlice'

// Texto fijo para un error al cambiar la contraseña (el mensaje de Axios termina en el código HTTP).
const mensajeCuenta = (error) => {
  if (error.includes('Network')) {
    return 'No pudimos conectar con el servidor. Revisá que el backend esté funcionando e intentá de nuevo.'
  }
  if (error.includes('403')) {
    return 'No tenés permisos para modificar esta cuenta.'
  }
  return 'No pudimos guardar los cambios.'
}

// Valida el cambio de contraseña (CambioPasswordRequest). "repetir" no existe en la API: se pide para evitar errores de tipeo.
const validarPassword = (datos) => ({
  ...(datos.actual === '' && { actual: 'Escribí tu contraseña actual.' }),
  ...(datos.nueva.length < 8 && { nueva: 'La contraseña nueva tiene que tener al menos 8 caracteres.' }),
  ...(datos.nueva.length >= 8 && datos.repetir !== datos.nueva && { repetir: 'Las contraseñas no coinciden.' }),
})

const PASSWORD_VACIA = { actual: '', nueva: '', repetir: '' }

function PasswordForm() {
  const dispatch = useDispatch()
  const token = useSelector((state) => state.auth.token)

  // Campos, errores por campo, error del backend y envío en curso.
  const [form, setForm] = useState(PASSWORD_VACIA)
  const [errores, setErrores] = useState({})
  const [errorGuardar, setErrorGuardar] = useState(null)
  const [guardando, setGuardando] = useState(false)

  // Handler de los inputs; al corregir un campo limpia su error.
  const handleChange = (event) => {
    const { name, value } = event.target
    setForm({ ...form, [name]: value })
    if (errores[name]) {
      setErrores({ ...errores, [name]: null })
    }
  }

  // Cambia la contraseña. La API no devuelve datos: se vacían los campos y el token sigue valiendo.
  const handleSubmit = (event) => {
    event.preventDefault()

    const nuevosErrores = validarPassword(form)
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores)
      return
    }

    setGuardando(true)
    setErrorGuardar(null)
    // .then para avisar que cambió o poner el error junto al campo.
    dispatch(updatePassword({ actual: form.actual, nueva: form.nueva, token })).then((resultado) => {
      setGuardando(false)
      if (resultado.error === undefined) {
        setForm(PASSWORD_VACIA)
        setErrores({})
        dispatch(mostrarAviso({ texto: 'Cambiaste tu contraseña', tipo: 'exito' }))
        return
      }
      const mensaje = resultado.error.message
      // Con 401 la vista cierra la sesión.
      if (mensaje.includes('401')) {
        return
      }
      // Un 400 con la nueva ya validada suele ser la contraseña actual incorrecta: va junto a ese campo; el resto, en una alerta.
      if (mensaje.includes('400')) {
        setErrores({ actual: 'La contraseña actual es incorrecta.' })
        return
      }
      setErrorGuardar(mensajeCuenta(mensaje))
    })
  }

  return (
    <form className="mt-14 max-w-xl space-y-6" onSubmit={handleSubmit} noValidate>
      <h2 className="font-display text-headline-md text-primary">Cambiar la contraseña</h2>

      {errorGuardar !== null && <Alert title="No pudimos cambiar la contraseña" messages={[errorGuardar]} />}

      <FormField label="Contraseña actual" name="actual" type="password" value={form.actual} onChange={handleChange} error={errores.actual} autoComplete="current-password" />
      <FormField label="Contraseña nueva" name="nueva" type="password" value={form.nueva} onChange={handleChange} error={errores.nueva} autoComplete="new-password" />
      <FormField label="Repetí la contraseña nueva" name="repetir" type="password" value={form.repetir} onChange={handleChange} error={errores.repetir} autoComplete="new-password" />

      <button type="submit" className="btn btn-primary" disabled={guardando}>
        {guardando ? 'Cambiando...' : 'Cambiar contraseña'}
      </button>
    </form>
  )
}

export default PasswordForm
