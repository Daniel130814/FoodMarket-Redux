// Perfil público de un chef (/chef/:userId): su presentación, sus platos y las reseñas que recibió (todo desde Redux).
import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ChefCard from '../components/platos/ChefCard'
import PlatoCard from '../components/platos/PlatoCard'
import ReviewList from '../components/platos/ReviewList'
import EmptyState from '../components/comunes/EmptyState'
import LoadingState from '../components/comunes/LoadingState'
import ErrorState from '../components/comunes/ErrorState'
import { fetchPlatosByChef } from '../components/Redux/platosSlice'
import { fetchResenas, fetchResenasByChef } from '../components/Redux/resenasSlice'
import { fetchChefProfiles } from '../components/Redux/chefProfilesSlice'

// Props: onAdd (agregar a la cesta, lo resuelve App; solo se reenvía a cada PlatoCard).
function PerfilChef({ onAdd }) {
  const navigate = useNavigate()

  // El id de la URL es el del usuario del chef (el mismo que trae cada plato en chefId). Llega como string.
  const { userId } = useParams()
  const chefId = Number(userId)
  const idValido = Number.isInteger(chefId) && chefId > 0

  // Los platos, las reseñas y los perfiles de chef vienen del store.
  const dispatch = useDispatch()
  const { platosDelChef, loadingDelChef: cargandoPlatos, errorDelChef: errorPlatos } = useSelector((state) => state.platos)
  const { resenasDelChef: resenas, loadingChef: cargandoResenas, errorChef: errorResenas } = useSelector((state) => state.resenas)
  const { chefProfiles, loading: cargandoPerfiles, error: errorPerfiles } = useSelector((state) => state.chefProfiles)
  const todasLasResenas = useSelector((state) => state.resenas.resenas)

  // La presentación de este chef, o null si no la cargó.
  const perfil = chefProfiles.find((perfilChef) => perfilChef.userId === chefId) ?? null

  // Al abrir o si cambia el chef: sus platos y sus reseñas. Rutas públicas: sin token.
  useEffect(() => {
    if (idValido) {
      dispatch(fetchPlatosByChef(chefId))
      dispatch(fetchResenasByChef(chefId))
    }
  }, [dispatch, chefId, idValido])

  // Todas las reseñas, para las estrellas de cada tarjeta: solo si el store está vacío, al abrir.
  useEffect(() => {
    if (todasLasResenas.length === 0) {
      dispatch(fetchResenas())
    }
    // Solo al abrir: todasLasResenas queda afuera para no volver a pedir al cambiar de chef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch])

  // Los perfiles de chef: se piden solo si el store está vacío, al abrir.
  useEffect(() => {
    if (chefProfiles.length === 0) {
      dispatch(fetchChefProfiles())
    }
    // Solo al abrir: chefProfiles queda afuera para no volver a pedir al cambiar de chef o editar un perfil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch])

  // Con 404 (el usuario no existe o no es chef) el mensaje de Axios termina en "404": no es una falla, es "no disponible".
  const noExiste = errorResenas !== null && errorResenas.includes('404')

  // Con un id inválido no se pidió nada: se ignora lo que el store traiga de otra vista.
  const cargando = idValido && (cargandoPlatos || cargandoResenas || cargandoPerfiles)
  const error = idValido && !noExiste ? (errorPlatos ?? errorResenas ?? errorPerfiles) : null

  if (cargando) {
    return <LoadingState message="Cargando el perfil del chef..." />
  }
  if (error !== null) {
    return <ErrorState message={error} />
  }

  // Sin perfil ni platos no hay nada que mostrar: el chef no existe, no cocina o no tiene nada publicado.
  if (!idValido || noExiste || (perfil === null && platosDelChef.length === 0)) {
    return (
      <EmptyState
        title="Este chef no está disponible"
        message="Puede que no exista o que todavía no tenga platos publicados."
        actionLabel="Ver los platos"
        onAction={() => navigate('/catalogo')}
      />
    )
  }

  const tieneResenas = resenas.length > 0

  // Promedio de las reseñas que se muestran, a 1 decimal; sin reseñas queda en null para no dividir por 0.
  const promedio = tieneResenas
    ? resenas.reduce((acumulado, resena) => acumulado + resena.calificacion, 0) / resenas.length
    : null
  const promedioTexto = promedio === null
    ? ''
    : (Math.round(promedio * 10) / 10).toLocaleString('es-AR', { minimumFractionDigits: 1 })

  return (
    <>
      <Link to="/catalogo" className="inline-flex min-h-[44px] items-center gap-1 text-label-lg text-on-surface-variant hover:text-primary">
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
        Volver a los platos
      </Link>
      <h1 className="mt-4 font-display text-display-lg-mobile text-primary lg:text-[52px] lg:leading-[56px]">Perfil del chef</h1>

      {perfil === null ? (
        <p className="mt-6 text-body-md text-on-surface-variant">Este chef todavía no cargó su presentación.</p>
      ) : (
        <ul className="mt-6 max-w-2xl">
          <ChefCard chef={perfil} />
        </ul>
      )}

      <p className="mt-6 text-label-md text-primary">
        {tieneResenas ? (
          <>
            ★ {promedioTexto}{' '}
            <span className="font-normal text-on-surface-variant">
              ({resenas.length} {resenas.length === 1 ? 'reseña' : 'reseñas'})
            </span>
          </>
        ) : (
          <span className="font-normal text-on-surface-variant">Todavía sin reseñas</span>
        )}
      </p>

      <section className="mt-14" aria-labelledby="h-platos-chef">
        <h2 id="h-platos-chef" className="font-display text-headline-md text-primary">Lo que cocina</h2>
        {platosDelChef.length === 0 ? (
          <p className="mt-6 text-body-md text-on-surface-variant">Por ahora no tiene platos publicados.</p>
        ) : (
          <div className="mt-8 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {platosDelChef.map((plato) => (
              <PlatoCard key={plato.id} dish={plato} onAdd={onAdd} />
            ))}
          </div>
        )}
      </section>

      {tieneResenas && (
        <div className="mt-16">
          <ReviewList reviews={resenas} title="Lo que dicen de sus platos" showPlato />
        </div>
      )}
    </>
  )
}

export default PerfilChef
