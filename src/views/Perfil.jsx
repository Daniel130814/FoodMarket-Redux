// Perfil (/perfil, cualquier rol con sesión): datos de la cuenta, cambio de contraseña y, para el CHEF, su presentación
// pública (todo desde Redux).
import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import ContenidoAsync from '../components/comunes/ContenidoAsync'
import ChefProfileForm from '../components/chef/ChefProfileForm'
import DatosCuentaForm from '../components/auth/DatosCuentaForm'
import PasswordForm from '../components/auth/PasswordForm'
import {
  createChefProfile,
  fetchChefProfiles,
  updateChefProfile,
  updateFotoChef,
} from '../components/Redux/chefProfilesSlice'
import { fetchMiUsuario, updateMiUsuario, updatePassword } from '../components/Redux/usuariosSlice'
import { mostrarAviso } from '../components/Redux/avisosSlice'

// Texto fijo para el error al guardar los datos o la contraseña (el mensaje de Axios termina en el código HTTP).
const mensajeCuenta = (error) => {
  if (error.includes('Network')) {
    return 'No pudimos conectar con el servidor. Revisá que el backend esté funcionando e intentá de nuevo.'
  }
  if (error.includes('403')) {
    return 'No tenés permisos para modificar esta cuenta.'
  }
  return 'No pudimos guardar los cambios.'
}

const FORM_VACIO = { nombre: '', apellido: '', email: '' }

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

// Valida el cambio de contraseña (CambioPasswordRequest). "repetir" no existe en la API: se pide para evitar errores de tipeo.
const validarPassword = (datos) => ({
  ...(datos.actual === '' && { actual: 'Escribí tu contraseña actual.' }),
  ...(datos.nueva.length < 8 && { nueva: 'La contraseña nueva tiene que tener al menos 8 caracteres.' }),
  ...(datos.nueva.length >= 8 && datos.repetir !== datos.nueva && { repetir: 'Las contraseñas no coinciden.' }),
})

const PASSWORD_VACIA = { actual: '', nueva: '', repetir: '' }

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
  if (error === null) {
    return null
  }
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

// Props: onSesionVencida (401). El token sale del store.
function Perfil({ onSesionVencida }) {
  // Token del store (ruta privada).
  const token = useSelector((state) => state.auth.token)
  // La cuenta propia viene del store.
  const {
    miUsuario,
    loading: cargandoUsuario,
    error: errorUsuario,
  } = useSelector((state) => state.usuarios)

  // Lo que se escribió en los datos de la cuenta, o null si no se tocó nada: se muestra lo guardado.
  const [edicion, setForm] = useState(null)
  const form = edicion ?? (miUsuario === null ? FORM_VACIO : aFormulario(miUsuario))
  const [errores, setErrores] = useState({})

  // Guardado en curso (evita el doble envío) y error del backend.
  const [guardando, setGuardando] = useState(false)
  const [errorGuardar, setErrorGuardar] = useState(null)

  // Cambio de contraseña (independiente del formulario de datos): campos, errores por campo, error del backend y envío en curso.
  const [formPassword, setFormPassword] = useState(PASSWORD_VACIA)
  const [erroresPassword, setErroresPassword] = useState({})
  const [errorPassword, setErrorPassword] = useState(null)
  const [guardandoPassword, setGuardandoPassword] = useState(false)

  // Presentación del chef: la guardada sale del store (null si todavía no la creó).
  const dispatch = useDispatch()
  const rol = useSelector((state) => state.auth.user?.role)
  const userId = useSelector((state) => state.auth.user?.userId)
  const {
    chefProfiles,
    loading: cargandoPerfiles,
    error: errorPerfiles,
    errorEscritura: errorEscrituraChef,
  } = useSelector((state) => state.chefProfiles)
  const perfilChef = chefProfiles.find((perfil) => perfil.userId === userId) ?? null

  // Lo que el chef escribió, o null si no tocó nada: en ese caso el formulario muestra la presentación guardada.
  const [edicionChef, setFormChef] = useState(null)
  const formChef = edicionChef ?? (perfilChef === null ? CHEF_VACIO : aFormularioChef(perfilChef))
  const [erroresChef, setErroresChef] = useState({})
  const [guardandoChef, setGuardandoChef] = useState(false)
  // Última escritura despachada: 'perfil' o 'foto'.
  const [operacionChef, setOperacionChef] = useState('perfil')

  // Foto elegida en el equipo (File o null); se sube al guardar, después del perfil.
  const [fotoArchivo, setFotoArchivo] = useState(null)

  // Al abrir: si es CHEF, los perfiles públicos (el suyo se busca por userId).
  useEffect(() => {
    if (rol === 'CHEF') {
      dispatch(fetchChefProfiles())
    }
  }, [dispatch, rol])

  // Al abrir: la cuenta propia.
  useEffect(() => {
    dispatch(fetchMiUsuario({ token }))
  }, [dispatch, token])

  // Error de la última escritura de la cuenta (datos o contraseña): el efecto de abajo lo mira para el 401.
  const errorCuenta = useSelector((state) => state.usuarios.errorEscritura)

  // Un 401 al pedir la cuenta o al guardar algo (token vencido) cierra la sesión.
  useEffect(() => {
    const errores401 = [errorUsuario, errorCuenta, errorEscrituraChef]
    if (errores401.some((mensaje) => mensaje !== null && mensaje.includes('401'))) {
      onSesionVencida()
    }
    // onSesionVencida queda afuera de las dependencias: App la recrea en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorUsuario, errorCuenta, errorEscrituraChef])

  // Handler de los inputs de datos; al corregir un campo limpia su error.
  const handleChange = (event) => {
    const { name, value } = event.target
    setForm({ ...form, [name]: value })
    if (errores[name]) {
      setErrores({ ...errores, [name]: null })
    }
  }

  // Guarda los datos de la cuenta: el slice actualiza el usuario (y el nombre del Header) sin volver a pedirlo.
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
        setForm(null)
        dispatch(mostrarAviso({ texto: 'Guardaste los cambios de tu perfil', tipo: 'exito' }))
        return
      }
      const mensaje = resultado.error.message
      // Con 401 el efecto de arriba cierra la sesión.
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

  // Handler de los campos de la presentación del chef; al corregir un campo limpia su error.
  const handleChefChange = (event) => {
    const { name, value } = event.target
    setFormChef({ ...formChef, [name]: value })
    if (erroresChef[name]) {
      setErroresChef({ ...erroresChef, [name]: null })
    }
  }

  // Elige la foto: si el formato o el tamaño no sirven, se avisa junto al campo y no se guarda.
  const elegirFoto = (archivo) => {
    if (archivo === undefined) {
      return
    }
    if (!TIPOS_FOTO.includes(archivo.type) || archivo.size > MAX_BYTES_FOTO) {
      setErroresChef({ ...erroresChef, foto: `No se agregó ${archivo.name}. Solo JPG, PNG o WEBP de hasta 5 MB.` })
      return
    }
    setFotoArchivo(archivo)
    setErroresChef({ ...erroresChef, foto: null })
  }

  // La presentación quedó guardada: el formulario vuelve a mostrar lo del store (con la fotoUrl nueva, si se subió).
  const presentacionGuardada = (texto) => {
    setGuardandoChef(false)
    setFormChef(null)
    setFotoArchivo(null)
    dispatch(mostrarAviso({ texto, tipo: 'exito' }))
  }

  // Guarda la presentación: POST la primera vez y PUT (con el id del perfil) después; si hay foto elegida, la sube a
  // continuación. Los errores quedan en el store y el slice actualiza la lista.
  const handleChefSubmit = (event) => {
    event.preventDefault()

    const nuevosErrores = validarChef(formChef)
    if (Object.keys(nuevosErrores).length > 0) {
      setErroresChef(nuevosErrores)
      return
    }

    const editando = perfilChef !== null
    const texto = editando ? 'Guardaste tu presentación' : 'Creaste tu presentación'
    const datos = {
      especialidad: formChef.especialidad.trim(),
      nacionalidad: formChef.nacionalidad.trim(),
      fotoUrl: formChef.fotoUrl.trim(),
      biografia: formChef.biografia.trim(),
      descripcion: formChef.descripcion.trim(),
    }

    setGuardandoChef(true)
    setOperacionChef('perfil')
    // .then porque la foto necesita el id del perfil recién guardado.
    dispatch(
      editando ? updateChefProfile({ id: perfilChef.id, datos, token }) : createChefProfile({ datos, token }),
    ).then((resultado) => {
      if (resultado.error !== undefined) {
        setGuardandoChef(false)
        return
      }
      if (fotoArchivo === null) {
        presentacionGuardada(texto)
        return
      }
      // Si falla la subida, el perfil ya está en el store: al reintentar se edita y no se crea un duplicado.
      setOperacionChef('foto')
      dispatch(updateFotoChef({ id: resultado.payload.id, archivo: fotoArchivo, token })).then((subida) => {
        if (subida.error !== undefined) {
          setGuardandoChef(false)
          return
        }
        presentacionGuardada(texto)
      })
    })
  }

  // Handler de los inputs de la contraseña.
  const handlePasswordChange = (event) => {
    const { name, value } = event.target
    setFormPassword({ ...formPassword, [name]: value })
    if (erroresPassword[name]) {
      setErroresPassword({ ...erroresPassword, [name]: null })
    }
  }

  // Cambia la contraseña. La API no devuelve datos: se vacían los campos y el token sigue valiendo.
  const handlePasswordSubmit = (event) => {
    event.preventDefault()

    const nuevosErrores = validarPassword(formPassword)
    if (Object.keys(nuevosErrores).length > 0) {
      setErroresPassword(nuevosErrores)
      return
    }

    setGuardandoPassword(true)
    setErrorPassword(null)
    // .then para avisar que cambió o poner el error junto al campo.
    dispatch(updatePassword({ actual: formPassword.actual, nueva: formPassword.nueva, token })).then((resultado) => {
      setGuardandoPassword(false)
      if (resultado.error === undefined) {
        setFormPassword(PASSWORD_VACIA)
        setErroresPassword({})
        dispatch(mostrarAviso({ texto: 'Cambiaste tu contraseña', tipo: 'exito' }))
        return
      }
      const mensaje = resultado.error.message
      // Con 401 el efecto de arriba cierra la sesión.
      if (mensaje.includes('401')) {
        return
      }
      // Un 400 con la nueva ya validada suele ser la contraseña actual incorrecta: va junto a ese campo; el resto, en una alerta.
      if (mensaje.includes('400')) {
        setErroresPassword({ actual: 'La contraseña actual es incorrecta.' })
        return
      }
      setErrorPassword(mensajeCuenta(mensaje))
    })
  }

  return (
    <>
      <h1 className="font-display text-display-lg-mobile text-primary lg:text-[52px] lg:leading-[56px]">Mi perfil</h1>
      <p className="mt-3 max-w-xl text-body-lg text-on-surface-variant">
        Revisá los datos de tu cuenta y corregí lo que haga falta.
      </p>

      {/* Al CHEF también se le espera su presentación: sin ella el formulario creería que todavía no la creó */}
      <ContenidoAsync
        cargando={cargandoUsuario || (rol === 'CHEF' && cargandoPerfiles)}
        error={errorUsuario ?? (rol === 'CHEF' ? errorPerfiles : null)}
        vacio={false}
        mensajeCarga="Cargando tu perfil..."
      >
        {miUsuario !== null && (
          <>
            <DatosCuentaForm
              usuario={miUsuario}
              datos={form}
              errores={errores}
              error={errorGuardar}
              guardando={guardando}
              onChange={handleChange}
              onSubmit={handleSubmit}
            />

            {miUsuario.role === 'CHEF' && (
              <ChefProfileForm
                datos={formChef}
                errores={erroresChef}
                error={mensajeChef(errorEscrituraChef, operacionChef)}
                existe={perfilChef !== null}
                guardando={guardandoChef}
                foto={fotoArchivo}
                onSelectFoto={elegirFoto}
                onRemoveFoto={() => setFotoArchivo(null)}
                onChange={handleChefChange}
                onSubmit={handleChefSubmit}
              />
            )}

            <PasswordForm
              datos={formPassword}
              errores={erroresPassword}
              error={errorPassword}
              guardando={guardandoPassword}
              onChange={handlePasswordChange}
              onSubmit={handlePasswordSubmit}
            />
          </>
        )}
      </ContenidoAsync>
    </>
  )
}

export default Perfil
