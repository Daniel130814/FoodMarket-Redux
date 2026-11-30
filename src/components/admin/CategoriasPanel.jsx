// Pestaña Categorías de views/Admin: lista (store), alta, edición y borrado. El GET lo pide la vista, que muestra el contador.
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Alert from '../comunes/Alert'
import Dialog from '../comunes/Dialog'
import FormField from '../comunes/FormField'
import CategoriaEditDialog from './CategoriaEditDialog'
import { createCategoria, deleteCategoria } from '../Redux/categoriasSlice'

// Texto fijo para el error de una escritura de categorías (el mensaje de Axios termina en el código HTTP).
// operacion ('guardar' o 'eliminar') hace falta porque el 409 significa algo distinto en cada una.
const mensajeCategoria = (error, operacion) => {
  if (error.includes('409')) {
    return operacion === 'eliminar'
      ? 'La categoría está asignada a un plato.'
      : 'Ya existe una categoría con ese nombre.'
  }
  if (error.includes('403')) {
    return 'No tenés permisos para modificar categorías.'
  }
  if (error.includes('404')) {
    return 'La categoría ya no existe.'
  }
  if (error.includes('Network')) {
    return 'No pudimos conectar con el servidor. Revisá que el backend esté funcionando e intentá de nuevo.'
  }
  return 'No pudimos completar la operación.'
}

function CategoriasPanel() {
  const dispatch = useDispatch()
  const token = useSelector((state) => state.auth.token)
  // errorEscritura es el error de la última escritura (crear, editar o eliminar).
  const { categorias, errorEscritura } = useSelector((state) => state.categorias)
  // Última escritura que se despachó: 'guardar' (crear o editar) o 'eliminar'.
  const [operacion, setOperacion] = useState('guardar')

  // Formulario de categoría nueva: abierto, nombre y error junto al campo.
  const [mostrarForm, setMostrarForm] = useState(false)
  const [descripcion, setDescripcion] = useState('')
  const [errorDescripcion, setErrorDescripcion] = useState(null)

  // Categoría abierta en el diálogo de edición y categoría por eliminar (null = diálogo cerrado).
  const [categoriaEditando, setCategoriaEditando] = useState(null)
  const [categoriaAEliminar, setCategoriaAEliminar] = useState(null)

  const cerrarForm = () => {
    setMostrarForm(false)
    setDescripcion('')
    setErrorDescripcion(null)
  }

  const handleDescripcionChange = (event) => {
    setDescripcion(event.target.value)
    setErrorDescripcion(null)
  }

  // Crea una categoría (POST /categories/createCategory): el slice la suma a la lista. El formulario se limpia al instante.
  const crearCategoria = (event) => {
    event.preventDefault()

    if (descripcion.trim() === '') {
      setErrorDescripcion('Escribí el nombre de la categoría.')
      return
    }

    setOperacion('guardar')
    dispatch(createCategoria({ description: descripcion.trim(), token }))
    cerrarForm()
  }

  // Al confirmar: DELETE /categories/{id}: el slice la saca de la lista. El diálogo se cierra enseguida.
  const eliminarCategoria = () => {
    setOperacion('eliminar')
    dispatch(deleteCategoria({ id: categoriaAEliminar.id, token }))
    setCategoriaAEliminar(null)
  }

  return (
    <>
      <div role="tabpanel" className="mt-8 space-y-4">
        {errorEscritura !== null && (
          <Alert title="No pudimos completar la operación" messages={[mensajeCategoria(errorEscritura, operacion)]} />
        )}
        {mostrarForm ? (
          <form
            className="space-y-5 rounded-xl bg-surface-container-lowest p-5 shadow-ambient sm:p-7"
            onSubmit={crearCategoria}
            noValidate
          >
            <h2 className="font-display text-headline-sm text-primary">Nueva categoría</h2>
            <FormField
              label="Nombre de la categoría"
              name="descripcion"
              value={descripcion}
              onChange={handleDescripcionChange}
              error={errorDescripcion}
              autoComplete="off"
            />
            <div className="flex flex-wrap gap-3">
              <button type="submit" className="btn btn-primary">Crear categoría</button>
              <button type="button" className="btn btn-quiet" onClick={cerrarForm}>Cancelar</button>
            </div>
          </form>
        ) : (
          <button type="button" className="btn btn-secondary" onClick={() => setMostrarForm(true)}>
            Crear categoría
          </button>
        )}

        {categorias.length === 0 && (
          <p className="text-body-md text-on-surface-variant">Todavía no hay categorías.</p>
        )}
        {categorias.map((categoria) => (
          <article
            key={categoria.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-surface-container-lowest p-5 shadow-ambient"
          >
            <h2 className="min-w-0 flex-1 basis-[220px] font-display text-headline-sm text-primary">{categoria.description}</h2>
            <div className="flex gap-2">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCategoriaEditando(categoria)}>
                Editar
              </button>
              <button type="button" className="btn btn-quiet btn-sm text-error" onClick={() => setCategoriaAEliminar(categoria)}>
                Eliminar
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* El diálogo de edición se monta solo con una categoría abierta */}
      {categoriaEditando !== null && (
        <CategoriaEditDialog
          categoria={categoriaEditando}
          onOperacion={setOperacion}
          onCerrar={() => setCategoriaEditando(null)}
        />
      )}

      {/* Confirmación del borrado; cerrado, el título va vacío */}
      <Dialog
        open={categoriaAEliminar !== null}
        title={categoriaAEliminar === null ? '' : `¿Eliminar ${categoriaAEliminar.description}?`}
        message="Si hay platos que usan esta categoría, no se puede eliminar."
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        onConfirm={eliminarCategoria}
        onCancel={() => setCategoriaAEliminar(null)}
      />
    </>
  )
}

export default CategoriasPanel
