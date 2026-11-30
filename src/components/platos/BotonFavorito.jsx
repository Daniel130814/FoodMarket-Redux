// El corazón de las tarjetas y del detalle: todos leen la misma lista de favoritos del store.
import { useDispatch, useSelector } from 'react-redux'
import { addFavorito, deleteFavorito } from '../Redux/favoritosSlice'

// Props: plato, compacto (solo ícono), className (posición en la tarjeta).
function BotonFavorito({ plato, compacto = false, className = '' }) {
  const dispatch = useDispatch()
  const { user, token } = useSelector((state) => state.auth)
  const { favoritos, loading, error } = useSelector((state) => state.favoritos)

  // Solo el CLIENTE guarda favoritos, y solo platos publicados o agotados.
  if (user?.role !== 'CLIENTE' || (plato.estado !== 'PUBLICADO' && plato.estado !== 'AGOTADO')) {
    return null
  }

  const guardado = favoritos.some((favorito) => favorito.id === plato.id)
  const accion = guardado ? 'Quitar de favoritos' : 'Guardar en favoritos'

  // El corazón cambia recién con la respuesta del servidor; los errores los avisa App.
  const cambiarFavorito = () => {
    const datos = { platoId: plato.id, token }
    if (guardado) {
      dispatch(deleteFavorito(datos))
    } else {
      dispatch(addFavorito(datos))
    }
  }

  return (
    <button
      type="button"
      className={`btn btn-secondary ${compacto ? 'btn-icon shadow-ambient !bg-surface-container-lowest hover:!bg-surface-container-high' : ''} ${className}`}
      aria-label={`Favorito: ${plato.nombre}`}
      aria-pressed={guardado}
      title={accion}
      // Sin la lista no se sabe si ya está guardado.
      disabled={loading || error !== null}
      onClick={cambiarFavorito}
    >
      <span className={`material-symbols-outlined ${guardado ? 'fill' : ''}`} aria-hidden="true">favorite</span>
      {!compacto && (guardado ? 'Guardado' : 'Guardar')}
    </button>
  )
}

export default BotonFavorito
