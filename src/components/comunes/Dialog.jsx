// Diálogo modal de confirmación hecho con estado (en lugar del confirm del navegador). El padre decide cuándo se muestra y qué pasa al confirmar.

// Props: open, title, message, confirmLabel, confirmVariant ('danger' por defecto o 'primary'), cancelLabel,
// confirmForm (id de un formulario opcional) y confirmDisabled (envío en curso).
// children (contenido extra entre el mensaje y los botones), onConfirm, onCancel (también al tocar el fondo o con Esc).
function Dialog({
  open, title, message, confirmLabel, confirmVariant = 'danger', cancelLabel,
  confirmForm, confirmDisabled, onConfirm, onCancel, children,
}) {
  // Cerrado: no dibuja nada.
  if (!open) {
    return null
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[rgba(24,36,11,0.45)] p-4"
      onClick={onCancel}
    >
      {/* stopPropagation evita que un toque dentro del diálogo llegue al fondo y lo cierre */}
      {/* Si hay formulario, su primer campo toma el foco para dejar el comienzo del diálogo a la vista. */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-titulo"
        className="max-h-[90dvh] w-full max-w-[30rem] overflow-y-auto rounded-3xl bg-white p-6 shadow-lift sm:p-8"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            onCancel()
          }
        }}
      >
        <h2 id="dialog-titulo" className="font-display text-headline-md text-primary">{title}</h2>
        <p className="mt-2 text-body-md text-on-surface-variant">{message}</p>
        {children}
        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-secondary" onClick={onCancel} autoFocus={confirmForm === undefined}>{cancelLabel}</button>
          <button
            type={confirmForm ? 'submit' : 'button'}
            form={confirmForm}
            className={`btn btn-${confirmVariant}`}
            onClick={onConfirm}
            disabled={confirmDisabled}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export default Dialog
