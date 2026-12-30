// Mensaje de error o información, con un botón opcional para volver
export default function Message({ type, text, onBack }) {
  return (
    <div className={`message ${type}`}>
      <p>{text}</p>
      {onBack && (
        <button className="link" onClick={onBack}>
          ← Volver
        </button>
      )}
    </div>
  )
}
