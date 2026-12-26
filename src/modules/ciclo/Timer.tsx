import { useEffect, useState } from 'react'
import { botao, link } from '../../shared/ui'

let audio: AudioContext | undefined
function tocar() {
  audio ??= new AudioContext()
  for (const i of [0, 1, 2]) {
    const o = audio.createOscillator()
    o.connect(audio.destination)
    o.frequency.value = 880
    o.start(audio.currentTime + i * 0.5)
    o.stop(audio.currentTime + i * 0.5 + 0.25)
  }
}

interface Estado { total: number; restante: number; fim: number }

/** Guarda o horário de término, então a contagem segue mesmo ao trocar de tela ou recarregar. */
export function Timer({ chave, minutos, onConcluir, onPular }: { chave: string; minutos: number; onConcluir: (estudados: number) => void; onPular: () => void }) {
  const total = minutos * 60
  const [estado, setEstado] = useState<Estado>(() => {
    const salvo = JSON.parse(localStorage.getItem(chave) ?? 'null') as Estado | null
    return salvo?.total === total ? salvo : { total, restante: total, fim: 0 }
  })
  const [agora, setAgora] = useState(Date.now())
  const rodando = estado.fim > 0
  const restante = rodando ? Math.max(0, Math.ceil((estado.fim - agora) / 1000)) : estado.restante
  const relogio = [Math.floor(restante / 60), restante % 60].map(n => String(n).padStart(2, '0')).join(':')

  const guardar = (e: Estado) => { setEstado(e); setAgora(Date.now()); localStorage.setItem(chave, JSON.stringify(e)) }

  useEffect(() => {
    if (!rodando) return
    const id = setInterval(() => setAgora(Date.now()), 500)
    return () => clearInterval(id)
  }, [rodando])

  useEffect(() => {
    if (rodando && restante === 0) { tocar(); guardar({ total, restante: 0, fim: 0 }) }
  }, [rodando, restante])

  useEffect(() => {
    if (!rodando) return
    const titulo = document.title
    document.title = `${relogio} estudando`
    return () => { document.title = titulo }
  }, [rodando, relogio])

  const encerrar = (acao: () => void) => { localStorage.removeItem(chave); acao() }
  const estudados = Math.round((total - restante) / 60)

  return (
    <div className="space-y-4">
      <p role="timer" className="text-center text-7xl font-extrabold tabular-nums">{relogio}</p>
      <div className="h-2 overflow-hidden rounded-full bg-borda"><div className="h-full bg-acento" style={{ width: `${(1 - restante / total) * 100}%` }} /></div>
      {restante === 0 && <p role="status" className="text-center font-semibold text-acento">Tempo concluído!</p>}
      <div className="flex flex-wrap justify-center gap-2">
        {restante > 0 && (
          <button className={botao} onClick={() => {
            audio ??= new AudioContext()
            guardar(rodando ? { total, restante, fim: 0 } : { total, restante, fim: Date.now() + restante * 1000 })
          }}>{rodando ? 'Pausar' : restante < total ? 'Continuar' : 'Iniciar'}</button>
        )}
        {restante < total && <button className={link} onClick={() => guardar({ total, restante: total, fim: 0 })}>Zerar</button>}
        <button className={link} onClick={() => encerrar(() => onConcluir(estudados || minutos))}>Concluir bloco</button>
        <button className={link} onClick={() => encerrar(onPular)}>Pular</button>
      </div>
    </div>
  )
}
