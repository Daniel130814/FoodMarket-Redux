// Formulario para publicar (/publicar) o editar (/publicar/:id) un plato. Solo CHEF; los campos son los de PlatoRequest.
import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ImageUrlList from '../components/chef/ImageUrlList'
import ImageFilePicker from '../components/chef/ImageFilePicker'
import CategoryPicker from '../components/platos/CategoryPicker'
import IngredientRows from '../components/platos/IngredientRows'
import EmptyState from '../components/comunes/EmptyState'
import Alert from '../components/comunes/Alert'
import FormField from '../components/comunes/FormField'
import LoadingState from '../components/comunes/LoadingState'
import ErrorState from '../components/comunes/ErrorState'
import { fetchCategorias } from '../components/Redux/categoriasSlice'
import { fetchIngredientes } from '../components/Redux/ingredientesSlice'
import { createPlato, fetchPlatoPropio, updatePlato, uploadImagenPlato } from '../components/Redux/misPlatosSlice'
import { mostrarAviso } from '../components/Redux/avisosSlice'

// Texto fijo para el error al guardar (el mensaje de Axios termina en el código HTTP). paso: 'plato' (el primer
// guardado) o 'imagenes' (subir las fotos y publicar, con el plato ya guardado).
const mensajeGuardado = (error, paso) => {
  if (error.includes('Network')) {
    return 'No pudimos conectar con el servidor. Revisá que el backend esté funcionando e intentá de nuevo.'
  }
  if (error.includes('400')) {
    return paso === 'imagenes'
      ? 'Alguna imagen no es válida: tienen que ser JPG, PNG o WEBP de hasta 5 MB.'
      : 'Revisá los datos del plato: publicado necesita una imagen y no se pueden repetir ingredientes.'
  }
  if (error.includes('403')) {
    return 'No tenés permisos sobre este plato.'
  }
  if (error.includes('404')) {
    return 'El plato, una categoría o un ingrediente ya no existe.'
  }
  return 'No pudimos guardar el plato.'
}

// Formatos y tamaño máximo de las imágenes subidas (ENDPOINTS.md 3.3); se validan acá para avisar antes de subir.
const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES_IMAGEN = 5 * 1024 * 1024

// true si el archivo tiene un formato permitido y no pasa los 5 MB.
const esImagenValida = (archivo) => TIPOS_IMAGEN.includes(archivo.type) && archivo.size <= MAX_BYTES_IMAGEN

// Formulario vacío de un plato nuevo (borrador). Los números van como texto y se pasan a número al enviar.
const FORM_VACIO = {
  nombre: '',
  descripcion: '',
  precio: '',
  stockDisponible: '',
  estado: 'BORRADOR',
  imagenesUrls: [''],
  categoriasIds: [],
  ingredientes: [],
}

// Pasa un plato (PlatoResponse) a los valores del formulario; con el catálogo de categorías convierte nombres a ids.
const aFormulario = (plato, categorias) => ({
  nombre: plato.nombre,
  descripcion: plato.descripcion ?? '',
  precio: String(plato.precio),
  stockDisponible: String(plato.stockDisponible),
  // AGOTADO no se elige (lo calcula el backend): un plato agotado se edita como PUBLICADO.
  estado: plato.estado === 'AGOTADO' ? 'PUBLICADO' : plato.estado,
  imagenesUrls: plato.imagenesUrls.length > 0 ? [...plato.imagenesUrls] : [''],
  categoriasIds: categorias.filter((c) => plato.categorias.includes(c.description)).map((c) => c.id),
  ingredientes: plato.ingredientes.map((i) => ({
    ingredienteId: String(i.ingredienteId),
    cantidad: String(i.cantidad),
    unidadMedida: i.unidadMedida,
  })),
})

// URLs sin espacios y sin vacías (la API rechaza URLs en blanco).
const urlsLimpias = (urls) => urls.map((url) => url.trim()).filter((url) => url !== '')

// Valida con las reglas de PlatoRequest (ENDPOINTS.md 3.3): un mensaje por campo con error. cantidadArchivos cuenta como imágenes.
const validar = (datos, cantidadArchivos) => {
  const ids = datos.ingredientes.map((fila) => fila.ingredienteId)
  const hayFilaIncompleta = datos.ingredientes.some((fila) => fila.ingredienteId === '' || !(Number(fila.cantidad) > 0))
  const hayIngredienteRepetido = ids.some((id, posicion) => id !== '' && ids.indexOf(id) !== posicion)

  return {
    ...(datos.nombre.trim() === '' && { nombre: 'Escribí el nombre del plato.' }),
    ...(!(Number(datos.precio) > 0) && { precio: 'El precio tiene que ser mayor a 0.' }),
    ...((datos.stockDisponible === '' || !Number.isInteger(Number(datos.stockDisponible)) || Number(datos.stockDisponible) < 0) && {
      stockDisponible: 'El stock tiene que ser un número entero, 0 o más.',
    }),
    ...(datos.estado === 'PUBLICADO' && urlsLimpias(datos.imagenesUrls).length + cantidadArchivos === 0 && {
      imagenesUrls: 'Un plato publicado debe tener al menos una imagen.',
    }),
    ...(hayFilaIncompleta && { ingredientes: 'Elegí el ingrediente y una cantidad mayor a 0 en cada fila.' }),
    ...(!hayFilaIncompleta && hayIngredienteRepetido && { ingredientes: 'No se puede repetir un ingrediente.' }),
  }
}

// Props: onSesionVencida (401). El token y el userId (evita editar platos ajenos) salen del store.
function PublicarPlato({ onSesionVencida }) {
  // Token y userId del store (ruta privada).
  const token = useSelector((state) => state.auth.token)
  const userId = useSelector((state) => state.auth.user?.userId)
  const navigate = useNavigate()

  // Sin id en la URL (/publicar) se crea; con id (/publicar/10) se edita.
  const { id } = useParams()
  const editando = id !== undefined

  // El plato que se edita viene del store, con su error; errorEscritura es el del último guardado.
  const { platoPropio: plato, error, errorEscritura } = useSelector((state) => state.misPlatos)
  // 404: el plato no existe o es de otro chef (no es una falla, es "no disponible").
  const platoNoExiste = error !== null && error.includes('404')

  // platoAEditar: el plato solo si es de este chef (GET /platos/{id} también devuelve los públicos de otros: daría 403).
  const platoCargado = plato !== null && String(plato.id) === id
  const cargandoPlato = editando && !platoCargado && error === null
  const platoAEditar = platoCargado && plato.chefId === userId ? plato : undefined

  // Lo que el chef escribió, o null si no tocó nada. No se inicializa con el plato: en el primer render puede faltar.
  const [edicion, setDatos] = useState(null)

  const [errores, setErrores] = useState({})

  // Archivos de imagen elegidos en el equipo; se suben al guardar.
  const [archivos, setArchivos] = useState([])

  // Catálogos de categorías e ingredientes: vienen del store, con su carga y error.
  const dispatch = useDispatch()
  const { categorias, loading: cargandoCategorias, error: errorCategorias } = useSelector((state) => state.categorias)
  const { ingredientes, loading: cargandoIngredientes, error: errorIngredientes } = useSelector((state) => state.ingredientes)

  // Guardado en curso (evita el doble envío) y error del guardado.
  const [guardando, setGuardando] = useState(false)
  const [errorGuardar, setErrorGuardar] = useState(null)

  // Datos del formulario: el borrador del chef o, si no escribió nada, el plato a editar (o vacío al crear).
  const datos = edicion ?? (platoAEditar === undefined ? FORM_VACIO : aFormulario(platoAEditar, categorias))

  // Al abrir: las categorías (solo si el store está vacío) y los ingredientes (públicos, a Redux).
  useEffect(() => {
    if (categorias.length === 0) {
      dispatch(fetchCategorias())
    }
    dispatch(fetchIngredientes())
    // Solo al abrir: categorias queda afuera para no volver a pedir después de un cambio del ADMIN.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch])

  // El plato a editar (sirve con borradores y pausados). Se salta al crear.
  useEffect(() => {
    if (editando) {
      dispatch(fetchPlatoPropio({ id, token }))
    }
  }, [dispatch, editando, id, token])

  // Un 401 al pedir o guardar el plato (token vencido) cierra la sesión.
  useEffect(() => {
    if ([error, errorEscritura].some((mensaje) => mensaje !== null && mensaje.includes('401'))) {
      onSesionVencida()
    }
    // onSesionVencida queda afuera de las dependencias: App la recrea en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error, errorEscritura])

  if (cargandoCategorias || cargandoIngredientes || cargandoPlato) {
    return <LoadingState message="Cargando el formulario..." />
  }
  // Un catálogo que falla corta todo, como antes: sin categorías el PUT las borraría del plato.
  const errorDelPlato = editando && !platoNoExiste ? error : null
  const errorPantalla = errorDelPlato ?? errorCategorias ?? errorIngredientes
  if (errorPantalla !== null) {
    return <ErrorState message={errorPantalla} />
  }

  if (editando && platoAEditar === undefined) {
    return (
      <EmptyState
        title="Este plato no está disponible"
        message="No encontramos ese plato entre tus publicaciones."
        actionLabel="Volver a mis publicaciones"
        onAction={() => navigate('/mis-publicaciones')}
      />
    )
  }

  // Handler de los inputs simples; al corregir un campo limpia su error.
  const handleChange = (event) => {
    const { name, value } = event.target
    setDatos({ ...datos, [name]: value })
    if (errores[name]) {
      setErrores({ ...errores, [name]: null })
    }
  }

  // ---- Imágenes (URLs)
  const cambiarImagen = (posicion, texto) => {
    setDatos({ ...datos, imagenesUrls: datos.imagenesUrls.map((url, i) => (i === posicion ? texto : url)) })
    setErrores({ ...errores, imagenesUrls: null })
  }
  const agregarImagen = () => setDatos({ ...datos, imagenesUrls: [...datos.imagenesUrls, ''] })
  const quitarImagen = (posicion) => {
    setDatos({ ...datos, imagenesUrls: datos.imagenesUrls.filter((_, i) => i !== posicion) })
  }

  // ---- Archivos de imagen: los válidos se suman; los rechazados (formato o tamaño) se nombran en el error.
  const elegirArchivos = (nuevos) => {
    const rechazados = nuevos.filter((archivo) => !esImagenValida(archivo))
    setArchivos([...archivos, ...nuevos.filter(esImagenValida)])
    setErrores({
      ...errores,
      imagenesUrls: null,
      archivos:
        rechazados.length > 0
          ? `No se agregó: ${rechazados.map((archivo) => archivo.name).join(', ')}. Solo JPG, PNG o WEBP de hasta 5 MB.`
          : null,
    })
  }
  const quitarArchivo = (posicion) => {
    setArchivos(archivos.filter((_, i) => i !== posicion))
  }

  // ---- Categorías: si el id ya estaba se quita, si no se agrega.
  const alternarCategoria = (categoriaId) => {
    const nuevas = datos.categoriasIds.includes(categoriaId)
      ? datos.categoriasIds.filter((idElegido) => idElegido !== categoriaId)
      : [...datos.categoriasIds, categoriaId]
    setDatos({ ...datos, categoriasIds: nuevas })
  }

  // ---- Ingredientes: se cambia un campo de una sola fila.
  const cambiarIngrediente = (posicion, campo, valor) => {
    setDatos({
      ...datos,
      ingredientes: datos.ingredientes.map((fila, i) => (i === posicion ? { ...fila, [campo]: valor } : fila)),
    })
    setErrores({ ...errores, ingredientes: null })
  }
  const agregarIngrediente = () => {
    setDatos({ ...datos, ingredientes: [...datos.ingredientes, { ingredienteId: '', cantidad: '', unidadMedida: 'GRAMOS' }] })
  }
  const quitarIngrediente = (posicion) => {
    setDatos({ ...datos, ingredientes: datos.ingredientes.filter((_, i) => i !== posicion) })
  }

  // Sube las imágenes una por una (en paralelo podrían pisarse la lista de URLs). Devuelve el resultado del último
  // pedido; si uno falla, no se mandan los siguientes.
  const subirImagenes = (guardado) =>
    archivos.reduce(
      (cadena, archivo) =>
        cadena.then((anterior) =>
          anterior.error !== undefined ? anterior : dispatch(uploadImagenPlato({ id: guardado.id, archivo, token })),
        ),
      Promise.resolve({ payload: guardado }),
    )

  // El plato ya existe pero falló una foto o la publicación.
  const falloDespuesDeGuardar = (guardado, mensaje) => {
    // Con 401 el efecto de arriba cierra la sesión.
    if (mensaje.includes('401')) {
      return
    }
    setGuardando(false)
    if (editando) {
      setErrorGuardar(mensajeGuardado(mensaje, 'imagenes'))
      return
    }
    // Pasa a /publicar/{id} para que Guardar lo edite y no lo duplique. La vista no se desmonta.
    const texto = `Creamos el plato, pero no pudimos terminar de cargar las imágenes. ${mensajeGuardado(mensaje, 'imagenes')}`
    dispatch(mostrarAviso({ texto, tipo: 'error' }))
    navigate(`/publicar/${guardado.id}`, { replace: true })
  }

  // Envío: valida y arma el PlatoRequest. Siempre con TODOS los campos, porque el PUT reemplaza el plato entero.
  const handleSubmit = (event) => {
    event.preventDefault()

    const nuevosErrores = validar(datos, archivos.length)
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores)
      return
    }

    const platoRequest = {
      nombre: datos.nombre.trim(),
      descripcion: datos.descripcion.trim(),
      precio: Number(datos.precio),
      stockDisponible: Number(datos.stockDisponible),
      estado: datos.estado,
      imagenesUrls: urlsLimpias(datos.imagenesUrls),
      categoriasIds: datos.categoriasIds,
      ingredientes: datos.ingredientes.map((fila) => ({
        ingredienteId: Number(fila.ingredienteId),
        cantidad: Number(fila.cantidad),
        unidadMedida: fila.unidadMedida,
      })),
    }

    // Para publicar el backend exige una imagen: si solo hay archivos, se guarda como BORRADOR y se publica al final.
    const publicarSoloConArchivos =
      datos.estado === 'PUBLICADO' && archivos.length > 0 && platoRequest.imagenesUrls.length === 0
    const primerPedido = publicarSoloConArchivos ? { ...platoRequest, estado: 'BORRADOR' } : platoRequest

    // Guardar en tiempos: 1) crear o editar el plato, 2) subir los archivos uno por uno, 3) solo si hacía falta
    // (publicarSoloConArchivos), una edición final con PUBLICADO y las imágenes resultantes. Cada paso necesita el
    // resultado del anterior: por eso los .then.
    setGuardando(true)
    setErrorGuardar(null)
    dispatch(
      editando ? updatePlato({ id: platoAEditar.id, datos: primerPedido, token }) : createPlato({ datos: primerPedido, token }),
    ).then((resultado) => {
      if (resultado.error !== undefined) {
        setErrorGuardar(mensajeGuardado(resultado.error.message, 'plato'))
        setGuardando(false)
        return
      }
      const guardado = resultado.payload

      subirImagenes(guardado)
        .then((subida) => {
          if (subida.error !== undefined || !publicarSoloConArchivos) {
            return subida
          }
          const datosFinales = { ...platoRequest, imagenesUrls: subida.payload.imagenesUrls }
          return dispatch(updatePlato({ id: guardado.id, datos: datosFinales, token }))
        })
        .then((final) => {
          if (final.error !== undefined) {
            falloDespuesDeGuardar(guardado, final.error.message)
            return
          }
          // Vuelve a la lista: Mis publicaciones se monta de nuevo y pide sus platos.
          const texto = editando ? `Guardaste los cambios de ${final.payload.nombre}` : `Creaste ${final.payload.nombre}`
          dispatch(mostrarAviso({ texto, tipo: 'exito' }))
          navigate('/mis-publicaciones')
        })
    })
  }

  return (
    <>
      <Link to="/mis-publicaciones" className="inline-flex min-h-[44px] items-center gap-1 text-label-lg text-on-surface-variant hover:text-primary">
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
        Mis publicaciones
      </Link>
      <h1 className="mt-4 font-display text-display-lg-mobile text-primary lg:text-[52px] lg:leading-[56px]">
        {editando ? 'Editar plato' : 'Publicar un plato'}
      </h1>

      {errorGuardar !== null && (
        <div className="mt-6 max-w-3xl">
          <Alert title="No pudimos guardar el plato" messages={[errorGuardar]} />
        </div>
      )}

      <form className="mt-10 max-w-3xl space-y-8" onSubmit={handleSubmit} noValidate>
        <FormField label="Nombre" name="nombre" value={datos.nombre} onChange={handleChange} error={errores.nombre} />

        <div>
          <label className="label" htmlFor="descripcion">Descripción (opcional)</label>
          <textarea
            id="descripcion"
            name="descripcion"
            className="field"
            value={datos.descripcion}
            onChange={handleChange}
          />
        </div>

        <div className="grid gap-6 sm:grid-cols-3">
          <FormField label="Precio" name="precio" type="number" min="0" step="0.01" placeholder="$ 0" value={datos.precio} onChange={handleChange} error={errores.precio} />
          <FormField label="Stock" name="stockDisponible" type="number" min="0" step="1" value={datos.stockDisponible} onChange={handleChange} error={errores.stockDisponible} />
          <div>
            <label className="label" htmlFor="estado">Estado</label>
            <select id="estado" name="estado" className="field" value={datos.estado} onChange={handleChange}>
              <option value="BORRADOR">Borrador</option>
              <option value="PUBLICADO">Publicado</option>
              <option value="PAUSADO">Pausado</option>
            </select>
            <p className="hint">Si publicás con stock 0, queda como Agotado.</p>
          </div>
        </div>

        <ImageUrlList
          urls={datos.imagenesUrls}
          onChange={cambiarImagen}
          onAdd={agregarImagen}
          onRemove={quitarImagen}
          error={errores.imagenesUrls ?? null}
        />

        <ImageFilePicker
          archivos={archivos}
          onSelect={elegirArchivos}
          onRemove={quitarArchivo}
          error={errores.archivos ?? null}
        />

        <CategoryPicker categories={categorias} selectedIds={datos.categoriasIds} onToggle={alternarCategoria} />

        <IngredientRows
          rows={datos.ingredientes}
          catalog={ingredientes}
          onChange={cambiarIngrediente}
          onAdd={agregarIngrediente}
          onRemove={quitarIngrediente}
          error={errores.ingredientes ?? null}
        />

        <div className="flex flex-wrap gap-3 border-t border-hairline pt-6">
          <button type="submit" className="btn btn-primary" disabled={guardando}>{editando ? 'Guardar cambios' : 'Guardar plato'}</button>
          <Link to="/mis-publicaciones" className="btn btn-quiet">Cancelar</Link>
        </div>
      </form>
    </>
  )
}

export default PublicarPlato
