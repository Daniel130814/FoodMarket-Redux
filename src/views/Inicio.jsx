// Inicio (/): portada con buscador y categorías, platos de hoy y chefs (todo desde Redux).
import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import PlatoCard from '../components/platos/PlatoCard'
import SearchBar from '../components/platos/SearchBar'
import CategoryChips from '../components/platos/CategoryChips'
import ChefCard from '../components/platos/ChefCard'
import LogoCloche from '../components/layout/LogoCloche'
import Hero3D from '../components/layout/Hero3D'
import FondoMesa from '../components/layout/FondoMesa'
import ContenidoAsync from '../components/comunes/ContenidoAsync'
import { fetchPlatos, fetchPlatoRecomendado } from '../components/Redux/platosSlice'
import { fetchCategorias } from '../components/Redux/categoriasSlice'
import { fetchResenas } from '../components/Redux/resenasSlice'
import { fetchChefProfiles } from '../components/Redux/chefProfilesSlice'

// Plato destacado de la portada (el filtro `nombre` del backend busca por coincidencia parcial).
const NOMBRE_RECOMENDADO = 'Milanesa napolitana con papas'

// Props: onAdd (agregar a la cesta, lo resuelve App; solo se reenvía a cada PlatoCard).
function Inicio({ onAdd }) {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  // Platos y plato recomendado vienen del store (platosSlice); si no hay recomendado, la portada usa el primer plato publicado.
  const { platos, recomendado, loading: cargando, error } = useSelector((state) => state.platos)
  // Filtros con los que salió la lista de platos del store (null = todavía no se pidió).
  const filtrosEnStore = useSelector((state) => state.platos.filtros)
  // Si las categorías fallan, solo se avisa debajo de los chips: el resto de la portada se puede usar.
  const { categorias, error: errorCategorias } = useSelector((state) => state.categorias)
  // Reseñas de todos los platos: sirven para el promedio de cada tarjeta y para "Mejor puntuados".
  const resenas = useSelector((state) => state.resenas.resenas)

  // Texto del buscador de la portada: se manda al catálogo al enviar.
  const [busqueda, setBusqueda] = useState('')

  // Perfiles de chef, con su carga y error: si fallan, solo se avisa en su sección.
  const { chefProfiles: chefs, loading: cargandoChefs, error: errorChefs } = useSelector((state) => state.chefProfiles)

  // Platos sin filtros: se piden solo si el store tiene otra lista (p. ej. la búsqueda del catálogo). Ruta pública.
  useEffect(() => {
    // "{}" es la lista completa.
    if (JSON.stringify(filtrosEnStore) !== '{}') {
      dispatch(fetchPlatos())
    }
  }, [dispatch, filtrosEnStore])

  // Al abrir: las categorías, en su efecto.

  // Categorías: se piden solo si el store está vacío (las escrituras del ADMIN ya lo actualizan).
  useEffect(() => {
    if (categorias.length === 0) {
      dispatch(fetchCategorias())
    }
    // Solo al abrir: categorias queda afuera para no volver a pedir después de un cambio del ADMIN.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch])

  // Reseñas: se piden solo si el store está vacío (las altas y bajas ya lo actualizan).
  useEffect(() => {
    if (resenas.length === 0) {
      dispatch(fetchResenas())
    }
    // Solo al abrir: resenas queda afuera para no volver a pedir después de una reseña o un borrado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch])

  // Perfiles de chef: se piden solo si el store está vacío (sus escrituras ya lo actualizan).
  useEffect(() => {
    if (chefs.length === 0) {
      dispatch(fetchChefProfiles())
    }
    // Solo al abrir: chefs queda afuera para no volver a pedir después de editar un perfil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch])

  // Plato recomendado de la portada (público, sin token).
  useEffect(() => {
    dispatch(fetchPlatoRecomendado(NOMBRE_RECOMENDADO))
  }, [dispatch])

  const manejarBusqueda = (event) => {
    setBusqueda(event.target.value)
  }

  // Va al catálogo con el texto en el state de la navegación (sin pedir nada acá); vacío = sin filtro.
  const buscar = (event) => {
    event.preventDefault()
    navigate('/catalogo', { state: { nombre: busqueda.trim() } })
  }

  // Va al catálogo con la categoría elegida en el state (null = "Todas").
  const irACategoria = (id) => {
    navigate('/catalogo', { state: { categoriaId: id } })
  }

  // Plato de la tarjeta del hero: el recomendado o, si no hay, el primero publicado.
  const platoDelHero = recomendado ?? platos.find((plato) => plato.estado === 'PUBLICADO')

  // Los primeros 4 platos para "Platos de hoy".
  const platosDeHoy = platos.slice(0, 4)

  // Los 4 platos con mejor promedio (la API no lo calcula): se arma con las reseñas del store; desempata quien tiene más.
  const mejorPuntuados = platos
    .map((plato) => {
      const deEstePlato = resenas.filter((resena) => resena.platoId === plato.id)
      const suma = deEstePlato.reduce((acumulado, resena) => acumulado + resena.calificacion, 0)
      return { plato, cantidad: deEstePlato.length, promedio: suma / deEstePlato.length }
    })
    .filter((puntuado) => puntuado.cantidad > 0)
    .sort((a, b) => b.promedio - a.promedio || b.cantidad - a.cantidad)
    .slice(0, 4)

  // Contenido de la sección de chefs según el estado (carga, error, vacío o tarjetas), con if y return en vez de ternarios anidados.
  const contenidoChefs = () => {
    if (cargandoChefs) {
      return <p className="mt-12 text-body-md text-on-surface-variant">Cargando los chefs...</p>
    }
    if (errorChefs) {
      return <p className="hint hint--error mt-12">No pudimos cargar los chefs.</p>
    }
    if (chefs.length === 0) {
      return <p className="mt-12 text-body-md text-on-surface-variant">Todavía no hay chefs con perfil.</p>
    }
    return (
      <ul className="mt-12 divide-y divide-hairline md:grid md:grid-cols-3 md:divide-x md:divide-y-0">
        {/* Solo 3 perfiles: el diseño tiene 3 columnas */}
        {chefs.slice(0, 3).map((chef) => (
          <ChefCard key={chef.id} chef={chef} verPerfil />
        ))}
      </ul>
    )
  }

  return (
    <>
      {/* Portada: el logo grande aparece al levantar la cloche */}
      <section className="portada relative isolate grid place-items-center py-10 lg:py-16">
        <FondoMesa platos={platos} />
        <LogoCloche />
        {/* Único h1 de la página */}
        <h1 className="aparece balance mt-8 text-center font-display text-display-lg-mobile text-primary lg:text-display-lg">
          ¿Qué te gustaría comer hoy?
        </h1>

        {/* Buscador: entra un poco después del titular */}
        <form onSubmit={buscar} className="aparece mt-8 flex w-full max-w-xl items-center gap-3" style={{ '--retraso': '1.8s' }}>
          <div className="flex-1">
            <SearchBar value={busqueda} onChange={manejarBusqueda} placeholder="Buscá un plato, por ejemplo ravioles" />
          </div>
          <button type="submit" className="btn btn-primary">Buscar</button>
        </form>

        {/* Chips de categorías: entran al final de la secuencia. selectedId={-1}: ninguno marcado ("Todas" viene marcado con null) */}
        <div role="group" aria-label="Categorías" className="aparece mt-6 w-full max-w-xl" style={{ '--retraso': '2s' }}>
          <CategoryChips categories={categorias} selectedId={-1} onSelect={irACategoria} />
          {errorCategorias && (
            <p className="hint hint--error">No pudimos cargar las categorías.</p>
          )}
        </div>
      </section>

      {/* Qué es Appetitos y el plato recomendado (en el celular, uno debajo del otro) */}
      <section aria-labelledby="h-que-es" className="mt-14 grid items-center gap-10 lg:mt-20 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <h2 id="h-que-es" className="font-display text-headline-lg text-primary">
            Platos de autor, cocinados hoy por chefs de tu barrio
          </h2>
          <p className="mt-5 max-w-[34rem] text-body-lg text-on-surface-variant">
            Pedile a talleres pequeños e independientes. Cada plato se prepara en tandas cortas y llega el mismo día.
          </p>
          <Link to="/catalogo" className="btn btn-primary mt-8">Ver los platos</Link>
        </div>
        <div className="lg:col-span-5">
          {/* Hero3D no dibuja la tarjeta si plato es undefined */}
          <Hero3D plato={platoDelHero} onAdd={onAdd} />
        </div>
      </section>

      <section aria-labelledby="h-hoy" className="mt-14 lg:mt-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="h-hoy" className="font-display text-headline-lg text-primary">Para pedir hoy</h2>
            <p className="mt-2 max-w-xl text-body-md text-on-surface-variant">
              Platos que se están cocinando ahora. Cuando se acaban las porciones, se acaban.
            </p>
          </div>
          <Link to="/catalogo" className="link text-label-lg">Ver todos los platos</Link>
        </div>
        <ContenidoAsync
          cargando={cargando}
          error={error}
          vacio={platosDeHoy.length === 0}
          mensajeCarga="Cargando los platos de hoy..."
          mensajeVacio="Todavía no hay platos publicados."
        >
          <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {platosDeHoy.map((plato) => (
              <PlatoCard key={plato.id} dish={plato} onAdd={onAdd} />
            ))}
          </div>
        </ContenidoAsync>
      </section>

      {/* Solo se muestra si hay platos con reseñas */}
      {mejorPuntuados.length > 0 && (
        <section aria-labelledby="h-mejores" className="mt-14 lg:mt-20">
          <h2 id="h-mejores" className="font-display text-headline-lg text-primary">Mejor puntuados</h2>
          <p className="mt-2 max-w-xl text-body-md text-on-surface-variant">
            Los platos que más les gustaron a quienes los pidieron.
          </p>
          <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {mejorPuntuados.map((puntuado) => (
              <PlatoCard key={puntuado.plato.id} dish={puntuado.plato} onAdd={onAdd} />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="h-chefs" className="mt-20 lg:mt-28">
        <h2 id="h-chefs" className="font-display text-headline-lg text-primary">Quiénes cocinan</h2>
        <p className="mt-2 max-w-xl text-body-md text-on-surface-variant">
          Talleres chicos, con nombre y apellido. Cada chef firma lo que cocina.
        </p>
        {contenidoChefs()}
      </section>
    </>
  )
}

export default Inicio
