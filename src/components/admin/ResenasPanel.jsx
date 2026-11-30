// Pestaña Reseñas de views/Admin: todas las reseñas (store) y el borrado. El GET lo pide la vista, que muestra el contador.
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import ContenidoAsync from '../comunes/ContenidoAsync'
import Dialog from '../comunes/Dialog'
import { deleteResena } from '../Redux/resenasSlice'
import { mostrarAviso } from '../Redux/avisosSlice'

function ResenasPanel() {
  const dispatch = useDispatch()
  const token = useSelector((state) => state.auth.token)
  const { resenas, loading, error } = useSelector((state) => state.resenas)

  // Diálogo de confirmación: la reseña elegida o null si está cerrado.
  const [resenaAEliminar, setResenaAEliminar] = useState(null)

  const formatearFecha = (fechaIso) =>
    new Date(fechaIso).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })

  // Elimina la reseña elegida (DELETE /resenas/{id}); el slice la saca de la lista. El resultado sale en el Toast.
  const eliminarResena = () => {
    const { id } = resenaAEliminar
    setResenaAEliminar(null)

    dispatch(deleteResena({ id, token })).then((resultado) => {
      if (resultado.type === 'resenas/deleteResena/fulfilled') {
        dispatch(mostrarAviso({ texto: 'Eliminaste la reseña', tipo: 'exito' }))
        return
      }
      // El mensaje de Axios termina en el código HTTP ("Request failed with status code 403").
      const mensaje = resultado.error.message
      // Con 401 la vista cierra la sesión (mira errorEscritura del store).
      if (mensaje.includes('401')) {
        return
      }
      if (mensaje.includes('403')) {
        dispatch(mostrarAviso({ texto: 'No tenés permisos para eliminar reseñas', tipo: 'error' }))
        return
      }
      if (mensaje.includes('404')) {
        dispatch(mostrarAviso({ texto: 'La reseña ya no existe', tipo: 'error' }))
        return
      }
      dispatch(mostrarAviso({ texto: 'No pudimos eliminar la reseña', tipo: 'error' }))
    })
  }

  return (
    <>
      <div role="tabpanel" className="mt-8 space-y-4">
        <ContenidoAsync
          cargando={loading}
          error={error}
          vacio={resenas.length === 0}
          mensajeCarga="Cargando las reseñas..."
          mensajeVacio="Todavía no hay reseñas."
        >
          {resenas.map((resena) => (
            <article
              key={resena.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-surface-container-lowest p-5 shadow-ambient"
            >
              <div className="min-w-0 flex-1 basis-[220px]">
                <h2 className="font-display text-headline-sm text-primary">{resena.platoNombre}</h2>
                <p className="text-body-sm text-on-surface-variant">
                  {formatearFecha(resena.fechaCreacion)} · {resena.clienteNombre}
                </p>
                {resena.comentario && <p className="mt-2 text-body-md text-on-surface">{resena.comentario}</p>}
              </div>
              <p className="text-secondary" aria-label={`${resena.calificacion} de 5 estrellas`}>
                {'★'.repeat(resena.calificacion)}
              </p>
              <button type="button" className="btn btn-quiet btn-sm text-error" onClick={() => setResenaAEliminar(resena)}>
                Eliminar
              </button>
            </article>
          ))}
        </ContenidoAsync>
      </div>

      {/* Confirmación del borrado; cerrado, el título va vacío */}
      <Dialog
        open={resenaAEliminar !== null}
        title={resenaAEliminar === null ? '' : `¿Eliminar la reseña de ${resenaAEliminar.platoNombre}?`}
        message="La reseña se borra para todos y cambia la calificación del plato. No se puede deshacer."
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        onConfirm={eliminarResena}
        onCancel={() => setResenaAEliminar(null)}
      />
    </>
  )
}

export default ResenasPanel
