import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Concurso, type Tarefa } from '../../db/db'
import { Adicionar, Icone, campo, cartao, confirmar, pedir } from '../../shared/ui'
import { hoje } from '../ciclo/repo'
import { somarDias, useRevisoes } from '../revisoes/repo'

const formatar = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d + 'T12:00').toLocaleDateString('pt-BR', o)

export function Tarefas({ concurso }: { concurso: Concurso }) {
  const dia = hoje()
  const [sel, setSel] = useState(dia)
  const todas = useLiveQuery(() => db.tarefas.where({ concursoId: concurso.id }).toArray(), [concurso.id]) ?? []
  const revisoes = useRevisoes(concurso).filter(r => !r.feitaEm)
  // Hoje também carrega o que ficou pendente de dias anteriores.
  const doDia = (d: string) => todas.filter(t => t.data === d || (d === dia && !t.feita && t.data < dia))
  const lista = doDia(sel)
  const abertas = lista.filter(t => !t.feita), feitas = lista.filter(t => t.feita)
  const revisar = sel > dia ? revisoes.filter(r => r.data === sel) : []
  const nome = sel === dia ? 'hoje' : sel === somarDias(dia, 1) ? 'amanhã' : formatar(sel, { day: '2-digit', month: '2-digit' })

  const Linha = ({ t }: { t: Tarefa }) => (
    <li className="flex items-center gap-3 rounded-xl bg-fundo px-3 py-2">
      <input type="checkbox" className="size-5 accent-acento" checked={!!t.feita} aria-label={t.texto}
        onChange={() => db.tarefas.update(t.id, { feita: t.feita ? 0 : 1, data: dia })} />
      <span className={'flex-1 text-sm ' + (t.feita ? 'text-suave line-through' : '')}>{t.texto}
        {!t.feita && t.data < dia && <span className="ml-2 rounded-full bg-red-600/10 px-2 py-0.5 text-xs text-red-600">de {formatar(t.data, { day: '2-digit', month: '2-digit' })}</span>}</span>
      <Icone nome="editar" rotulo="Editar" onClick={async () => { const n = await pedir('Editar tarefa', t.texto); if (n) db.tarefas.update(t.id, { texto: n }) }} />
      <Icone nome="excluir" rotulo="Excluir" onClick={async () => { if (await confirmar('Excluir esta tarefa?')) db.tarefas.delete(t.id) }} />
    </li>
  )

  return (
    <section className={cartao + ' space-y-4'}>
      <h2 className="text-lg font-bold">Lista de tarefas</h2>
      <div className="grid grid-cols-7 gap-1.5" aria-label="Escolha o dia">
        {Array.from({ length: 7 }, (_, i) => somarDias(dia, i)).map(d => {
          const n = doDia(d).filter(t => !t.feita).length
          return (
            <button key={d} aria-pressed={sel === d} onClick={() => setSel(d)}
              className="rounded-xl border border-borda py-1.5 text-center text-xs aria-pressed:border-acento aria-pressed:bg-acento aria-pressed:text-white">
              <span className="block">{d === dia ? 'Hoje' : formatar(d, { weekday: 'short' })}</span>
              <b className="block text-base">{+d.slice(8)}</b>
              <span className="block h-4">{n || ''}</span>
            </button>
          )
        })}
      </div>
      <label className="flex items-center gap-2 text-sm text-suave">Outra data<span className="flex w-44"><input type="date" min={dia} className={campo} value={sel} onChange={e => setSel(e.target.value || dia)} /></span></label>

      <Adicionar rotulo={`O que fazer ${sel === dia || nome === 'amanhã' ? nome : 'em ' + nome}?`} onAdd={texto => db.tarefas.add({ concursoId: concurso.id, data: sel, texto, feita: 0 })} />

      {lista.length + revisar.length === 0 && <p className="py-3 text-center text-sm text-suave">Nada planejado para {nome}.</p>}
      <ul className="space-y-1.5">{abertas.map(t => <Linha key={t.id} t={t} />)}</ul>
      {revisar.length > 0 && <div className="text-sm"><p className="pb-1 font-semibold">Revisões agendadas</p>{revisar.map(r => <p key={r.id} className="py-0.5">↻ {r.titulo}</p>)}</div>}
      {feitas.length > 0 && <div><p className="pb-1 text-sm font-semibold text-suave">Concluídas ({feitas.length})</p><ul className="space-y-1.5">{feitas.map(t => <Linha key={t.id} t={t} />)}</ul></div>}
    </section>
  )
}
