// Resumen del pedido: platos y total (la API no cobra envío, así que el total es el subtotal).
// Props: units (porciones), subtotal, onConfirm o formId (formulario de pago), buttonLabel, disabled.
function OrderSummary({ units, subtotal, onConfirm, formId, buttonLabel = 'Confirmar pedido', disabled = false }) {
  const formatear = (monto) => `$${monto.toLocaleString('es-AR')}`

  return (
    <aside className="lg:sticky lg:top-[100px]" aria-labelledby="h-res">
      <div className="rounded-xl bg-surface-container-lowest p-5 shadow-ambient sm:p-7">
        <h2 id="h-res" className="font-display text-headline-sm text-primary">Resumen</h2>
        <dl className="mt-5 space-y-3 text-body-md">
          <div className="flex justify-between gap-4">
            <dt className="text-on-surface-variant">Platos ({units})</dt>
            <dd className="tabular text-primary">{formatear(subtotal)}</dd>
          </div>
        </dl>
        <div className="mt-5 flex items-end justify-between gap-4 border-t border-hairline pt-5">
          <div>
            <p className="text-label-lg text-primary">Total</p>
            <p className="text-body-sm text-on-surface-variant">Impuestos incluidos</p>
          </div>
          <p className="font-display text-price-lg tabular text-primary">{formatear(subtotal)}</p>
        </div>
        <div className="mt-7">
          {/* Ancho completo y texto que puede bajar de línea: el resumen es angosto entre 1024 y 1200 px */}
          <button
            type={formId ? 'submit' : 'button'}
            form={formId}
            className="btn btn-primary btn-block !whitespace-normal py-2 text-center"
            onClick={onConfirm}
            disabled={disabled}
          >
            {buttonLabel} · {formatear(subtotal)}
          </button>
        </div>
      </div>
    </aside>
  )
}

export default OrderSummary
