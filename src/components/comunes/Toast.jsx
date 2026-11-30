// Aviso flotante abajo de la pantalla (App lo dibuja una vez). Solo muestra: el estado vive en quien lo usa.

// Ícono y colores según el tipo de aviso.
const ICONOS = {
  exito: { nombre: 'check_circle', color: 'text-primary-fixed-dim', barra: 'bg-primary-fixed-dim' },
  error: { nombre: 'error', color: 'text-error-container', barra: 'bg-error-container' },
}

// Props: message, tipo, visible, avisoId (reinicia la barra), duracion (milisegundos), onClose.
function Toast({ message, tipo = 'exito', visible, avisoId, duracion, onClose }) {
  const icono = ICONOS[tipo]

  return (
    // is-visible (en index.css) hace que el aviso suba desde abajo.
    <div className={`toast ${visible ? 'is-visible' : ''}`} role="status" aria-live="polite">
      <span className={`material-symbols-outlined fill text-[20px] ${icono.color}`} aria-hidden="true">{icono.nombre}</span>
      <span>{message}</span>
      <button type="button" onClick={onClose} className="font-semibold underline underline-offset-4" disabled={!visible}>
        Cerrar
      </button>
      {visible && (
        <span
          key={avisoId}
          className={`toast__barra ${icono.barra}`}
          style={{ '--duracion-aviso': `${duracion}ms` }}
          aria-hidden="true"
        />
      )}
    </div>
  )
}

export default Toast
