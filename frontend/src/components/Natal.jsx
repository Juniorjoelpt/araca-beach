import { useEffect, useState } from 'react'
import { emNatal } from './periodoNatal.js'
import papaiNoel from '../assets/natal/papai-noel.png'
import '../styles/natal.css'

// Flocos gerados uma vez só: posição, tamanho e velocidade variados.
const FLOCOS = Array.from({ length: 28 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  size: `${10 + (i % 4) * 4}px`,
  dur: `${9 + (i % 7) * 2}s`,
  delay: `-${(i * 1.3) % 14}s`,
}))

// Neve caindo sobre a página, abaixo dos modais e sem capturar cliques.
export default function NeveNatal() {
  if (!emNatal()) return null
  return (
    <div className="natal-neve" aria-hidden="true">
      {FLOCOS.map((f, i) => (
        <span key={i} style={{ left: f.left, fontSize: f.size, animationDuration: f.dur, animationDelay: f.delay }}>❄</span>
      ))}
    </div>
  )
}

// Gorrinho de Papai Noel; vai dentro de um .natal-logo junto com a logo e acompanha o tamanho dela.
export function GorroNatal() {
  if (!emNatal()) return null
  return (
    <svg className="natal-gorro" viewBox="0 0 40 32" aria-hidden="true">
      <path d="M6 24 C10 10 20 3 32 6 C28 10 27 16 30 22 Z" fill="#c62828" />
      <rect x="3" y="21" width="30" height="7" rx="3.5" fill="#fff" />
      <circle cx="33" cy="6" r="4" fill="#fff" />
    </svg>
  )
}

// Papai Noel espiando pela borda direita do menu (só no computador), em momentos aleatórios.
export function PapaiNoelNatal() {
  const [visita, setVisita] = useState(null)

  useEffect(() => {
    if (!emNatal()) return
    let timer
    const agendar = (minSeg, maxSeg) => {
      timer = setTimeout(() => {
        setVisita({ id: Date.now(), top: 15 + Math.random() * 50 })
        agendar(40, 120)
      }, (minSeg + Math.random() * (maxSeg - minSeg)) * 1000)
    }
    agendar(8, 25)
    return () => clearTimeout(timer)
  }, [])

  if (!visita) return null

  // Duas cópias: o corpo fica atrás do menu e só a luva passa por cima da borda.
  return (
    <div key={visita.id} className="natal-noel" style={{ '--noel-top': `${visita.top}%` }} aria-hidden="true">
      <img src={papaiNoel} alt="" className="natal-noel-corpo" onAnimationEnd={() => setVisita(null)} />
      <img src={papaiNoel} alt="" className="natal-noel-luva" />
    </div>
  )
}
