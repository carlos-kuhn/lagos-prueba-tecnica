// Resumen breve del score, con un enlace a la explicación completa (pestaña "¿Cómo funciona?")
export default function ScoreHelp({ onShowHelp }) {
  return (
    <div className="score-help">
      <p>
        <strong>¿Qué es el score?</strong> Un puntaje de 0 a 100 que combina precio, impacto ambiental y
        salud. Más alto es mejor.
      </p>
      {onShowHelp && (
        <button className="link" onClick={onShowHelp}>
          Ver cómo se calcula →
        </button>
      )}
    </div>
  )
}
