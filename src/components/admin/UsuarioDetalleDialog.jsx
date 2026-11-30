// Diálogo de detalle de usuario (views/Admin): pide el usuario, edita sus datos y cambia su rol. Se dibuja solo abierto.
import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Alert from '../comunes/Alert'
import Dialog from '../comunes/Dialog'
import FormField from '../comunes/FormField'
import { fetchUsuarioById, updateRolUsuario, updateUsuario } from '../Redux/usuariosSlice'

const ROLES = ['CLIENTE', 'CHEF', 'ADMIN']

// Valida la edición (UserUpdateRequest): nombre, apellido y correo. Usuario, contraseña y rol no se editan acá.
const validarEdicion = (datos) => ({
  ...(datos.nombre.trim() === '' && { nombre: 'Escribí el nombre.' }),
  ...(datos.apellido.trim() === '' && { apellido: 'Escribí el apellido.' }),
  ...(!/\S+@\S+\.\S+/.test(datos.email.trim()) && { email: 'Escribí un correo válido.' }),
})

// Props: usuarioId; etiquetasRol (rol -> { texto }); errorCarga y errorRol (textos de error o null);
// onOperacion ('editar' o 'rol', para saber qué error se muestra); onCerrar.
function UsuarioDetalleDialog({ usuarioId, etiquetasRol, errorCarga, errorRol, onOperacion, onCerrar }) {
  const dispatch = useDispatch()
  const token = useSelector((state) => state.auth.token)
  const { usuarioActual, loadingDetalle, errorDetalle } = useSelector((state) => state.usuarios)

  // El usuario del store sirve solo si es el que se abrió.
  const detalle = usuarioActual !== null && usuarioActual.id === usuarioId ? usuarioActual : null
  const cargando = loadingDetalle || (detalle === null && errorDetalle === null)

  // Lo escrito (null si no se tocó nada: se muestra lo guardado) y errores por campo.
  const [edicion, setEdicion] = useState(null)
  const form = edicion ?? {
    nombre: detalle?.nombre ?? '',
    apellido: detalle?.apellido ?? '',
    email: detalle?.email ?? '',
  }
  const [errores, setErrores] = useState({})

  // Cambio de rol (independiente de la edición): el elegido o, si no se tocó, el actual.
  const [rolNuevo, setRolNuevo] = useState(null)
  const rolElegido = rolNuevo ?? detalle?.role ?? 'CLIENTE'

  // El usuario se pide cada vez que se abre su detalle.
  useEffect(() => {
    dispatch(fetchUsuarioById({ id: usuarioId, token }))
  }, [dispatch, usuarioId, token])

  const handleChange = (event) => {
    const { name, value } = event.target
    setEdicion({ ...form, [name]: value })
    if (errores[name]) {
      setErrores({ ...errores, [name]: null })
    }
  }

  // Guarda la edición: el slice reemplaza al usuario en la lista. El diálogo se cierra al instante.
  const guardarEdicion = () => {
    if (detalle === null) {
      return
    }

    const nuevosErrores = validarEdicion(form)
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores)
      return
    }

    const datos = {
      nombre: form.nombre.trim(),
      apellido: form.apellido.trim(),
      email: form.email.trim(),
    }
    onOperacion('editar')
    dispatch(updateUsuario({ id: detalle.id, datos, token }))
    onCerrar()
  }

  // Cambia el rol. El diálogo queda abierto: muestra el rol nuevo o el error (400 si un ADMIN se quita su propio rol,
  // 409 si se saca CHEF a quien tiene platos o subpedidos sin terminar).
  const cambiarRol = () => {
    if (detalle === null || rolElegido === detalle.role) {
      return
    }

    onOperacion('rol')
    dispatch(updateRolUsuario({ id: detalle.id, role: rolElegido, token }))
  }

  // Contenido según el estado (cargando, error o formulario).
  const contenido = () => {
    if (cargando) {
      return <p className="mt-5 text-body-md text-on-surface-variant">Cargando los datos...</p>
    }
    if (errorCarga !== null) {
      return <div className="mt-5"><Alert title="No pudimos cargar el usuario" messages={[errorCarga]} /></div>
    }
    if (detalle === null) {
      return null
    }
    return (
      <div className="mt-5 space-y-4">
        <FormField label="Nombre" name="nombre" value={form.nombre} onChange={handleChange} error={errores.nombre} />
        <FormField label="Apellido" name="apellido" value={form.apellido} onChange={handleChange} error={errores.apellido} />
        <FormField label="Correo electrónico" name="email" type="email" value={form.email} onChange={handleChange} error={errores.email} />

        {/* Cambio de rol: tiene su propio botón, no depende de "Guardar cambios" */}
        <div className="border-t border-hairline pt-4">
          <label className="label" htmlFor="rol-usuario">Rol</label>
          <div className="flex gap-3">
            <select id="rol-usuario" className="field" value={rolElegido} onChange={(event) => setRolNuevo(event.target.value)}>
              {ROLES.map((rol) => (
                <option key={rol} value={rol}>{etiquetasRol[rol].texto}</option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-secondary flex-none"
              onClick={cambiarRol}
              disabled={rolElegido === detalle.role}
            >
              Cambiar rol
            </button>
          </div>
          {errorRol !== null && <div className="mt-3"><Alert title="No pudimos cambiar el rol" messages={[errorRol]} /></div>}
        </div>
      </div>
    )
  }

  return (
    <Dialog
      open
      title="Editar usuario"
      message={detalle === null ? 'Datos de la cuenta.' : `@${detalle.username} · ${etiquetasRol[detalle.role].texto}`}
      confirmLabel="Guardar cambios"
      confirmVariant="primary"
      cancelLabel="Cerrar"
      onConfirm={guardarEdicion}
      onCancel={onCerrar}
    >
      {contenido()}
    </Dialog>
  )
}

export default UsuarioDetalleDialog
