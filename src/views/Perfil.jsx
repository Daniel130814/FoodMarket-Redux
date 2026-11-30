// Perfil (/perfil, cualquier rol con sesión): datos de la cuenta, cambio de contraseña y, para el CHEF, su presentación
// pública (todo desde Redux).
import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import ContenidoAsync from '../components/comunes/ContenidoAsync'
import ChefProfileForm from '../components/chef/ChefProfileForm'
import DatosCuentaForm from '../components/auth/DatosCuentaForm'
import PasswordForm from '../components/auth/PasswordForm'
import { fetchChefProfiles } from '../components/Redux/chefProfilesSlice'
import { fetchMiUsuario } from '../components/Redux/usuariosSlice'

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

  // De la presentación del chef, la vista usa la carga y los errores; el resto lo lee ChefProfileForm.
  const dispatch = useDispatch()
  const rol = useSelector((state) => state.auth.user?.role)
  const {
    chefProfiles,
    loading: cargandoPerfiles,
    error: errorPerfiles,
    errorEscritura: errorEscrituraChef,
  } = useSelector((state) => state.chefProfiles)

  // Al abrir: si es CHEF, los perfiles públicos (el suyo se busca por userId), solo si el store está vacío.
  useEffect(() => {
    if (rol === 'CHEF' && chefProfiles.length === 0) {
      dispatch(fetchChefProfiles())
    }
    // chefProfiles queda afuera: el propio guardado de la presentación lo actualiza y no debe volver a pedirse.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
            <DatosCuentaForm />

            {miUsuario.role === 'CHEF' && <ChefProfileForm />}

            <PasswordForm />
          </>
        )}
      </ContenidoAsync>
    </>
  )
}

export default Perfil
