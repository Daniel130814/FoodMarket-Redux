// Mis favoritos (/favoritos, CLIENTE). El listado se carga al iniciar sesión y vive en Redux.
import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import Button from '../components/comunes/Button'
import ContenidoAsync from '../components/comunes/ContenidoAsync'
import PlatoCard from '../components/platos/PlatoCard'
import { fetchFavoritos } from '../components/Redux/favoritosSlice'
import { fetchResenas } from '../components/Redux/resenasSlice'

// Props: onAdd agrega el plato a la cesta desde App.
function Favoritos({ onAdd }) {
  const dispatch = useDispatch()
  const token = useSelector((state) => state.auth.token)
  const { favoritos, cargados, guardando, loading, error, errorEscritura } =
    useSelector((state) => state.favoritos)

  // Las tarjetas usan las reseñas públicas para mostrar las estrellas.
  useEffect(() => {
    dispatch(fetchResenas())
  }, [dispatch])

  const errorCarga = error === null ? null : 'No pudimos cargar tus favoritos. Intentá de nuevo.'

  return (
    <>
      <h1 className="font-display text-display-lg-mobile text-primary lg:text-[52px] lg:leading-[56px]">
        Mis favoritos
      </h1>
      {(error !== null || errorEscritura !== null) && (
        <div className="mt-5">
          <Button variant="secondary" disabled={loading || guardando} onClick={() => dispatch(fetchFavoritos({ token }))}>
            Actualizar favoritos
          </Button>
        </div>
      )}
      <ContenidoAsync
        cargando={loading || (!cargados && error === null)}
        error={errorCarga}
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
