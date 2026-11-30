// Diálogo para editar el nombre de una categoría (views/Admin). Se dibuja solo con una categoría abierta.
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Dialog from '../comunes/Dialog'
import FormField from '../comunes/FormField'
import { updateCategoria } from '../Redux/categoriasSlice'

// Props: categoria (la que se edita); onOperacion ('guardar', para el mensaje de error del panel); onCerrar.
function CategoriaEditDialog({ categoria, onOperacion, onCerrar }) {
  const dispatch = useDispatch()
  const token = useSelector((state) => state.auth.token)

  // Arranca con el nombre actual: como el diálogo se monta al abrirlo, no arrastra lo escrito antes.
  const [descripcion, setDescripcion] = useState(categoria.description)
  const [errorDescripcion, setErrorDescripcion] = useState(null)

  const handleChange = (event) => {
    setDescripcion(event.target.value)
    setErrorDescripcion(null)
  }

  // Guarda el nombre (PUT /categories/{id}): el slice reemplaza la categoría de la lista. El diálogo se cierra al instante.
  const guardarCategoria = () => {
    const nueva = descripcion.trim()
    if (nueva === '') {
      setErrorDescripcion('Escribí el nombre de la categoría.')
      return
    }
    // Sin cambios no hace falta llamar al backend.
    if (nueva === categoria.description) {
      onCerrar()
      return
    }

    onOperacion('guardar')
    dispatch(updateCategoria({ id: categoria.id, description: nueva, token }))
    onCerrar()
  }

  return (
    <Dialog
      open
      title="Editar categoría"
      message="Cambiá el nombre con el que se muestra en el catálogo y en el formulario de platos."
      confirmLabel="Guardar cambios"
      confirmVariant="primary"
      cancelLabel="Cancelar"
      onConfirm={guardarCategoria}
      onCancel={onCerrar}
    >
      <div className="mt-5 space-y-4">
        <FormField
          label="Nombre de la categoría"
          name="descripcionEditada"
          value={descripcion}
          onChange={handleChange}
          error={errorDescripcion}
          autoComplete="off"
        />
      </div>
    </Dialog>
  )
}

export default CategoriaEditDialog
