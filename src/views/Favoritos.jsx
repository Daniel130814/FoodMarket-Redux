// Mis favoritos (/favoritos, CLIENTE): los platos guardados, que vienen del store.
import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import ContenidoAsync from '../components/comunes/ContenidoAsync'
import PlatoCard from '../components/platos/PlatoCard'
import { fetchResenas } from '../components/Redux/resenasSlice'

// Props: onAdd (agregar a la cesta, lo resuelve App). La lista la pide App al iniciar sesión.
function Favoritos({ onAdd }) {
  const dispatch = useDispatch()
  const { favoritos, loading, error } = useSelector((state) => state.favoritos)
  const resenas = useSelector((state) => state.resenas.resenas)

  // Reseñas públicas, para las estrellas de las tarjetas. Se piden solo si el store está vacío.
  useEffect(() => {
    if (resenas.length === 0) {
      dispatch(fetchResenas())
    }
    // Solo al abrir: resenas queda afuera para no volver a pedir al cambiar de vista.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch])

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
