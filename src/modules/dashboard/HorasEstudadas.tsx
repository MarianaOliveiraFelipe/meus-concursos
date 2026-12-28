import { useState } from 'react'
import { db, type Materia, type Tarefa } from '../../db/db'
import { Icone, Ponto, cartao, confirmar, cor, link } from '../../shared/ui'
import { hoje } from '../ciclo/repo'
import { somarDias } from '../revisoes/repo'

const duracao = (min: number) => `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, '0')}min`
const formatar = (data: string, o: Intl.DateTimeFormatOptions) => new Date(data + 'T12:00').toLocaleDateString('pt-BR', o)
const periodos = { semana: 'Semana', mes: 'Mês', geral: 'Geral' }

export function HorasEstudadas({ tarefas, materias }: { tarefas: Tarefa[]; materias: Materia[] }) {
  const [periodo, setPeriodo] = useState<keyof typeof periodos>('semana')
  const dia = hoje()

  // Registros antigos não guardavam matéria e minutos: são lidos do texto "Matéria, 60 min".
  const blocos = tarefas.filter(t => t.feita).flatMap(t => {
    if (t.materiaId && t.minutos) return [{ id: t.id, data: t.data, materiaId: t.materiaId, minutos: t.minutos }]
    const achado = t.texto.match(/^(.*), (\d+) min$/)
    const materia = achado && materias.find(m => m.nome === achado[1])
    return materia ? [{ id: t.id, data: t.data, materiaId: materia.id, minutos: Number(achado[2]) }] : []
  })

  // Cada barra é um prefixo de data: um dia (AAAA-MM-DD) ou um mês (AAAA-MM).
  const barras = periodo === 'semana'
    ? Array.from({ length: 7 }, (_, i) => somarDias(dia, i - 6))
    : periodo === 'mes'
      ? Array.from({ length: Number(dia.slice(8)) }, (_, i) => dia.slice(0, 8) + String(i + 1).padStart(2, '0'))
      : [...new Set([...blocos.map(b => b.data.slice(0, 7)), dia.slice(0, 7)])].sort()
  const noPeriodo = blocos.filter(b => barras.some(p => b.data.startsWith(p)))
  const somar = (lista: typeof blocos) => lista.reduce((s, b) => s + b.minutos, 0)
  const colunas = barras.map(p => ({ p, min: somar(noPeriodo.filter(b => b.data.startsWith(p))) }))
  const maximo = Math.max(1, ...colunas.map(c => c.min))
  const horas = materias.map(m => ({ ...m, min: somar(noPeriodo.filter(b => b.materiaId === m.id)) })).sort((a, b) => b.min - a.min)
  const rotulo = (p: string) => periodo === 'semana' ? formatar(p, { weekday: 'short' })
    : periodo === 'mes' ? String(Number(p.slice(8))) : formatar(p + '-01', { month: 'short', year: '2-digit' })

  return (
    <section className={cartao + ' space-y-4'}>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="flex-1 font-semibold">Horas estudadas</h2>
        {(Object.keys(periodos) as (keyof typeof periodos)[]).map(p =>
          <button key={p} aria-pressed={periodo === p} onClick={() => setPeriodo(p)}
            className={link + ' aria-pressed:border-acento aria-pressed:bg-acento/12 aria-pressed:text-acento'}>{periodos[p]}</button>)}
      </div>
      <p className="text-3xl font-extrabold">{duracao(somar(noPeriodo))}</p>

      <div className="overflow-x-auto">
        <div className="flex h-48 items-end gap-1.5">
          {colunas.map(({ p, min }) => (
            <div key={p} title={`${rotulo(p)}: ${duracao(min)}`} className="flex h-full min-w-5 flex-1 flex-col items-center justify-end gap-1 text-xs">
              {periodo !== 'mes' && <span>{min ? `${(min / 60).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}h` : ''}</span>}
              <div className={'w-full max-w-16 rounded-md ' + (min ? 'bg-acento' : 'bg-borda')} style={{ height: min ? `${(min / maximo) * 70}%` : 4 }} />
              <span className="whitespace-nowrap text-suave">{rotulo(p)}</span>
            </div>
          ))}
        </div>
      </div>

      {horas.map(m => (
        <div key={m.id} className="space-y-1 text-sm">
          <p className="flex items-center gap-2"><Ponto id={m.id} /><span className="flex-1">{m.nome}</span><b>{duracao(m.min)}</b></p>
          <div className="h-2 rounded-full bg-borda"><div className="h-full rounded-full" style={{ width: `${(m.min / (horas[0].min || 1)) * 100}%`, background: cor(m.id) }} /></div>
        </div>
      ))}

      {noPeriodo.length > 0 && (
        <details className="border-t border-borda pt-3 text-sm">
          <summary className="font-medium">Ver e apagar registros deste período</summary>
          <ul className="mt-2">
            {[...noPeriodo].sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id).map(b => (
              <li key={b.id} className="flex items-center gap-2 border-b border-borda py-1">
                <span className="text-suave">{formatar(b.data, { day: '2-digit', month: '2-digit' })}</span>
                <Ponto id={b.materiaId} />
                <span className="flex-1">{materias.find(m => m.id === b.materiaId)?.nome}</span>
                <span>{duracao(b.minutos)}</span>
                <Icone nome="excluir" rotulo="Apagar registro" onClick={async () => { if (await confirmar('Apagar este tempo de estudo?', 'Apagar')) db.tarefas.delete(b.id) }} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
