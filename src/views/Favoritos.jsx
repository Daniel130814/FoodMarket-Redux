// Mis favoritos (/favoritos, CLIENTE): los platos guardados, que vienen del store.
import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import ContenidoAsync from '../components/comunes/ContenidoAsync'
import PlatoCard from '../components/platos/PlatoCard'
import { fetchFavoritos } from '../components/Redux/favoritosSlice'
import { fetchResenas } from '../components/Redux/resenasSlice'

// Props: onAdd (agregar a la cesta, lo resuelve App). El token sale del store.
function Favoritos({ onAdd }) {
  const dispatch = useDispatch()
  const token = useSelector((state) => state.auth.token)
  const { favoritos, loading, error } = useSelector((state) => state.favoritos)

  // Al abrir: la lista al día y las reseñas públicas, para las estrellas de las tarjetas. El 401 lo resuelve App.
  useEffect(() => {
    dispatch(fetchFavoritos({ token }))
    dispatch(fetchResenas())
  }, [dispatch, token])

  return (
    <>
      <h1 className="font-display text-display-lg-mobile text-primary lg:text-[52px] lg:leading-[56px]">
        Mis favoritos
      </h1>
      <ContenidoAsync
        cargando={loading}
        error={error === null ? null : 'No pudimos cargar tus favoritos. Intentá de nuevo.'}
        vacio={favoritos.length === 0}
        mensajeCarga="Cargando tus favoritos..."
        contenidoVacio={
          <div className="mx-auto mt-10 max-w-md py-12 text-center">
            <p className="text-body-md text-on-surface-variant">Todavía no guardaste ningún plato.</p>
            <Link to="/catalogo" className="btn btn-primary mt-5">Ver platos</Link>
          </div>
        }
      >
        <div className="mt-8 grid gap-x-6 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
          {favoritos.map((plato) => (
            <PlatoCard key={plato.id} dish={plato} onAdd={onAdd} />
          ))}
        </div>
      </ContenidoAsync>
    </>
  )
}

export default Favoritos
