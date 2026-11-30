// Formulario de la presentación del chef (views/Perfil): especialidad, nacionalidad, foto, biografía y descripción.
// Se dibuja con los perfiles ya cargados; el 401 lo resuelve la vista mirando el error del store.
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import FormField from '../comunes/FormField'
import Alert from '../comunes/Alert'
import { createChefProfile, updateChefProfile, updateFotoChef } from '../Redux/chefProfilesSlice'
import { mostrarAviso } from '../Redux/avisosSlice'

// Presentación del chef (ChefProfileRequest): los largos máximos son los del backend (ENDPOINTS-CAMBIOS.md); se validan
// acá para avisar junto al campo antes de enviar.
const CHEF_VACIO = { especialidad: '', nacionalidad: '', fotoUrl: '', biografia: '', descripcion: '' }
const MAX_CORTO_CHEF = 100
const MAX_TEXTO_CHEF = 2000

// Formatos y tamaño máximo de la foto subida (ENDPOINTS.md); se validan acá para avisar antes de subir.
const TIPOS_FOTO = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES_FOTO = 5 * 1024 * 1024

// Texto fijo para el error de una escritura de la presentación (el mensaje de Axios termina en el código HTTP).
// operacion ('perfil' o 'foto') hace falta para avisar que, si falló la foto, el texto sí se guardó.
const mensajeChef = (error, operacion) => {
  const inicio = operacion === 'foto' ? 'Guardamos tu presentación, pero no pudimos subir la foto. ' : ''
  if (error.includes('Network')) {
    return `${inicio}No pudimos conectar con el servidor. Revisá que el backend esté funcionando e intentá de nuevo.`
  }
  if (error.includes('400')) {
    return operacion === 'foto'
      ? `${inicio}Tiene que ser una imagen JPG, PNG o WEBP de hasta 5 MB.`
      : 'Revisá los datos e intentá de nuevo.'
  }
  if (error.includes('403')) {
    return `${inicio}No tenés permisos para modificar esta presentación.`
  }
  if (error.includes('404')) {
    return `${inicio}La presentación ya no existe.`
  }
  return `${inicio}No pudimos completar la operación.`
}

// La API devuelve null en los textos que el chef no cargó.
const aFormularioChef = (perfil) => ({
  especialidad: perfil.especialidad ?? '',
  nacionalidad: perfil.nacionalidad ?? '',
  fotoUrl: perfil.fotoUrl ?? '',
  biografia: perfil.biografia ?? '',
  descripcion: perfil.descripcion ?? '',
})

// La especialidad es obligatoria acá porque es el título de la tarjeta; la foto, si hay, tiene que ser una URL.
const validarChef = (datos) => ({
  ...(datos.especialidad.trim() === '' && { especialidad: 'Escribí tu tipo de cocina, por ejemplo "Pastas caseras".' }),
  ...(datos.especialidad.length > MAX_CORTO_CHEF && { especialidad: `Máximo ${MAX_CORTO_CHEF} caracteres.` }),
  ...(datos.nacionalidad.length > MAX_CORTO_CHEF && { nacionalidad: `Máximo ${MAX_CORTO_CHEF} caracteres.` }),
  ...(datos.fotoUrl.trim() !== '' && !/^https?:\/\/\S+$/.test(datos.fotoUrl.trim()) && { fotoUrl: 'Escribí una URL que empiece con http:// o https://.' }),
  ...(datos.biografia.length > MAX_TEXTO_CHEF && { biografia: `Máximo ${MAX_TEXTO_CHEF} caracteres.` }),
  ...(datos.descripcion.length > MAX_TEXTO_CHEF && { descripcion: `Máximo ${MAX_TEXTO_CHEF} caracteres.` }),
})

function ChefProfileForm() {
  const dispatch = useDispatch()
  const token = useSelector((state) => state.auth.token)
  const userId = useSelector((state) => state.auth.user?.userId)
  const { chefProfiles, errorEscritura } = useSelector((state) => state.chefProfiles)
  // La presentación guardada, o null si todavía no la creó.
  const perfilChef = chefProfiles.find((perfil) => perfil.userId === userId) ?? null

  // Lo que el chef escribió, o null si no tocó nada: en ese caso el formulario muestra la presentación guardada.
  const [edicion, setEdicion] = useState(null)
  const form = edicion ?? (perfilChef === null ? CHEF_VACIO : aFormularioChef(perfilChef))
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)
  // Última escritura despachada: 'perfil' o 'foto'.
  const [operacion, setOperacion] = useState('perfil')

  // Foto elegida en el equipo (File o null); se sube al guardar, después del perfil.
  const [fotoArchivo, setFotoArchivo] = useState(null)

  // Handler de los campos de la presentación del chef; al corregir un campo limpia su error.
  const handleChange = (event) => {
    const { name, value } = event.target
    setEdicion({ ...form, [name]: value })
    if (errores[name]) {
      setErrores({ ...errores, [name]: null })
    }
  }

  // Elige la foto: si el formato o el tamaño no sirven, se avisa junto al campo y no se guarda.
  const elegirFoto = (archivo) => {
    if (archivo === undefined) {
      return
    }
    if (!TIPOS_FOTO.includes(archivo.type) || archivo.size > MAX_BYTES_FOTO) {
      setErrores({ ...errores, foto: `No se agregó ${archivo.name}. Solo JPG, PNG o WEBP de hasta 5 MB.` })
      return
    }
    setFotoArchivo(archivo)
    setErrores({ ...errores, foto: null })
  }

  // La presentación quedó guardada: el formulario vuelve a mostrar lo del store (con la fotoUrl nueva, si se subió).
  const presentacionGuardada = (texto) => {
    setGuardando(false)
    setEdicion(null)
    setFotoArchivo(null)
    dispatch(mostrarAviso({ texto, tipo: 'exito' }))
  }

  // Guarda la presentación: POST la primera vez y PUT (con el id del perfil) después; si hay foto elegida, la sube a
  // continuación. Los errores quedan en el store y el slice actualiza la lista.
  const handleSubmit = (event) => {
    event.preventDefault()

    const nuevosErrores = validarChef(form)
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores)
      return
    }

    const editando = perfilChef !== null
    const texto = editando ? 'Guardaste tu presentación' : 'Creaste tu presentación'
    const datos = {
      especialidad: form.especialidad.trim(),
      nacionalidad: form.nacionalidad.trim(),
      fotoUrl: form.fotoUrl.trim(),
      biografia: form.biografia.trim(),
      descripcion: form.descripcion.trim(),
    }

    setGuardando(true)
    setOperacion('perfil')
    // .then porque la foto necesita el id del perfil recién guardado.
    dispatch(
      editando ? updateChefProfile({ id: perfilChef.id, datos, token }) : createChefProfile({ datos, token }),
    ).then((resultado) => {
      if (resultado.error !== undefined) {
        setGuardando(false)
        return
      }
      if (fotoArchivo === null) {
        presentacionGuardada(texto)
        return
      }
      // Si falla la subida, el perfil ya está en el store: al reintentar se edita y no se crea un duplicado.
      setOperacion('foto')
      dispatch(updateFotoChef({ id: resultado.payload.id, archivo: fotoArchivo, token })).then((subida) => {
        if (subida.error !== undefined) {
          setGuardando(false)
          return
        }
        presentacionGuardada(texto)
      })
    })
  }

  const textoBoton = perfilChef !== null ? 'Guardar presentación' : 'Crear presentación'

  return (
    <form className="mt-14 max-w-xl space-y-6" onSubmit={handleSubmit} noValidate>
      <div>
        <h2 className="font-display text-headline-md text-primary">Tu presentación como chef</h2>
        <p className="mt-2 text-body-md text-on-surface-variant">
          Esto es lo que ven los clientes en cada uno de tus platos.
        </p>
      </div>

      {errorEscritura !== null && (
        <Alert title="No pudimos guardar tu presentación" messages={[mensajeChef(errorEscritura, operacion)]} />
      )}

      <FormField label="Tipo de cocina (especialidad)" name="especialidad" value={form.especialidad} onChange={handleChange} error={errores.especialidad} />
      <FormField label="Nacionalidad (opcional)" name="nacionalidad" value={form.nacionalidad} onChange={handleChange} error={errores.nacionalidad} />
      <FormField label="Foto (URL de la imagen)" name="fotoUrl" type="url" value={form.fotoUrl} onChange={handleChange} error={errores.fotoUrl} />

      <fieldset>
        <legend className="label">O subí una foto desde tu equipo (opcional)</legend>
        <p className="hint">JPG, PNG o WEBP, de hasta 5 MB. Si elegís un archivo, reemplaza a la URL al guardar.</p>
        {/* Un type="file" no se controla con value: lo maneja el navegador */}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="field mt-3"
          aria-label="Elegir una foto desde tu equipo"
          onChange={(event) => {
            // Se toma el primer archivo y se vacía el campo para poder elegir el mismo de nuevo.
            elegirFoto(event.target.files[0])
            event.target.value = ''
          }}
          aria-invalid={errores.foto ? 'true' : 'false'}
        />
        {fotoArchivo !== null && (
          <p className="mt-3 flex items-center gap-3 text-body-sm text-on-surface-variant">
            <span className="material-symbols-outlined flex-none" aria-hidden="true">image</span>
            <span className="min-w-0 flex-1 truncate">{fotoArchivo.name}</span>
            <span className="flex-none">{(fotoArchivo.size / 1024).toFixed(1)} KB</span>
            <button type="button" className="btn btn-quiet btn-sm !text-error" onClick={() => setFotoArchivo(null)}>
              <span className="material-symbols-outlined">delete</span>
              <span className="sr-only">Quitar {fotoArchivo.name}</span>
            </button>
          </p>
        )}
        {errores.foto && (
          <p className="hint hint--error" role="alert">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">error</span>
            <span>{errores.foto}</span>
          </p>
        )}
      </fieldset>

      <div>
        <label className="label" htmlFor="biografia">Biografía</label>
        <textarea id="biografia" name="biografia" className="field" value={form.biografia} onChange={handleChange} aria-invalid={errores.biografia ? 'true' : 'false'} />
        {errores.biografia && (
          <p className="hint hint--error">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">error</span>
            <span>{errores.biografia}</span>
          </p>
        )}
      </div>

      <div>
        <label className="label" htmlFor="descripcion">Descripción de tu cocina</label>
        <textarea id="descripcion" name="descripcion" className="field" value={form.descripcion} onChange={handleChange} aria-invalid={errores.descripcion ? 'true' : 'false'} />
        {errores.descripcion && (
          <p className="hint hint--error">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">error</span>
            <span>{errores.descripcion}</span>
          </p>
        )}
      </div>

      <button type="submit" className="btn btn-primary" disabled={guardando}>
        {guardando ? 'Guardando...' : textoBoton}
      </button>
    </form>
  )
}

export default ChefProfileForm
