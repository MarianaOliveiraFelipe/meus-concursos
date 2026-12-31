import { useState } from 'react'
import { db, type Concurso } from '../../db/db'
import { Ponto, botao, campo, cartao, link } from '../../shared/ui'
import { hoje } from '../ciclo/repo'
import { useConteudos } from '../materias/conteudos'
import { PADRAO, agendar, somarDias, useRevisoes, type Item } from './repo'
import { useLiveQuery } from 'dexie-react-hooks'
import { Agendados, Ritmo } from './Agendados'
import { usePagina } from '../../shared/paginacao'
import { ParaFazer } from './ParaFazer'

const data = (d: string, o: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit' }) => new Date(d + 'T12:00').toLocaleDateString('pt-BR', o)

function Linha({ r }: { r: Item }) {
  return (
    <li className={cartao + ' flex items-start gap-3 !p-3'}>
      <span className="mt-1.5"><Ponto id={r.materiaId} /></span>
      <div className="min-w-0 flex-1 text-sm">
        <p className={'font-semibold ' + (r.feitaEm ? 'text-suave line-through' : '')}>{r.titulo}</p>
        <p className="text-suave">{r.nivel}{r.nivel !== 'Matéria' && ` de ${r.materia}`}, {r.etapa}ª revisão, {data(r.data)}</p>
        {r.erros > 0 && <details><summary className="text-acento">Rever {r.erros === 1 ? '1 erro' : `${r.erros} erros`}</summary><p className="mt-1 whitespace-pre-wrap">{r.detalhe}</p></details>}
      </div>
    </li>
  )
}

export function Revisoes({ concurso }: { concurso: Concurso }) {
  const todas = useRevisoes(concurso)
  const conteudos = useConteudos(concurso.id)
  const materias = useLiveQuery(() => db.materias.where({ concursoId: concurso.id }).toArray(), [concurso.id]) ?? []
  const dia = hoje()
  const [aba, setAba] = useState('fazer')
  const [materiaId, setMateria] = useState(0)
  const [conteudoId, setConteudo] = useState(0)
  const [topicoId, setTopico] = useState(0)
  const [quando, setQuando] = useState(dia)
  const [aviso, setAviso] = useState('')
  const [ref, setRef] = useState(dia)
  const [mensal, setMensal] = useState(false)

  const vistos = new Set<string>()
  const agora = todas.filter(r => !r.feitaEm && r.data <= dia && !vistos.has(r.tipo + r.alvoId) && !!vistos.add(r.tipo + r.alvoId))

  const doDia = usePagina(todas.filter(r => r.data === ref), 6)

  const inicio = mensal ? ref.slice(0, 8) + '01' : ref
  const recuo = (new Date(inicio + 'T12:00').getDay() + 6) % 7
  const total = mensal ? Math.ceil((recuo + new Date(+ref.slice(0, 4), +ref.slice(5, 7), 0).getDate()) / 7) * 7 : 7
  const mover = (s: number) => {
    if (!mensal) return setRef(somarDias(ref, 7 * s))
    const d = new Date(ref.slice(0, 8) + '01T12:00')
    d.setMonth(d.getMonth() + s)
    setRef(d.toLocaleDateString('sv'))
  }

  const Escolha = ({ n, rotulo, valor, opcoes, todos, onChange }: { n: number; rotulo: string; valor: number; opcoes: { id: number; nome: string }[]; todos: string; onChange: (id: number) => void }) => (
    <label className="flex flex-col gap-1 text-sm font-medium">{n}. {rotulo}
      <select className={campo} value={valor} disabled={!opcoes.length} onChange={e => { onChange(Number(e.target.value)); setAviso('') }}>
        <option value={0}>{todos}</option>{opcoes.map(o => <option key={o.id} value={o.id}>{o.nome}</option>)}
      </select>
    </label>
  )

  return (
    <div className="space-y-5">
      <nav className="grid grid-cols-3 gap-1 rounded-2xl border border-borda bg-painel p-1.5" aria-label="Menu de revisões">
        {[['fazer', 'Para fazer', 'O que revisar agora'], ['agendar', 'Agendar', 'Programar o que estudei'], ['calendario', 'Calendário', 'Semana e mês']].map(([v, t, dica]) => (
          <button key={v} aria-current={aba === v} onClick={() => setAba(v)} className="rounded-xl px-2 py-2.5 text-center hover:bg-fundo aria-[current=true]:bg-acento aria-[current=true]:text-white">
            <span className="block text-sm font-bold">{t}{v === 'fazer' && agora.length > 0 && ` (${agora.length})`}</span>
            <span className="hidden text-xs opacity-70 sm:block">{dica}</span>
          </button>
        ))}
      </nav>

      {aba === 'fazer' && <ParaFazer todas={todas} agendar={() => setAba('agendar')} />}

      {aba === 'agendar' && <>
        <section className={cartao + ' space-y-3'}>
          <h2 className="font-semibold">O que você estudou?</h2>
          {Escolha({ n: 1, rotulo: 'Matéria', valor: materiaId, opcoes: materias, todos: 'Selecione', onChange: id => { setMateria(id); setConteudo(0); setTopico(0) } })}
          {Escolha({ n: 2, rotulo: 'Conteúdo (opcional)', valor: conteudoId, opcoes: conteudos.filter(t => t.materiaId === materiaId && !t.paiId), todos: 'A matéria toda', onChange: id => { setConteudo(id); setTopico(0) } })}
          {Escolha({ n: 3, rotulo: 'Tópico (opcional)', valor: topicoId, opcoes: conteudos.filter(t => !!conteudoId && t.paiId === conteudoId), todos: 'O conteúdo todo', onChange: setTopico })}
          <label className="flex flex-col gap-1 text-sm font-medium">4. Quando estudou<input type="date" className={campo} value={quando} onChange={e => setQuando(e.target.value || dia)} /></label>
          <Ritmo concurso={concurso} />
          <p className="rounded-xl bg-fundo p-3 text-sm">Revisões em: <b>{(concurso.intervalos ?? PADRAO).map(n => data(somarDias(quando, n))).join(', ')}</b></p>
          <button className={botao} disabled={!materiaId} onClick={async () => {
            const alvo = topicoId || conteudoId
            await agendar(concurso, alvo ? 'topico' : 'materia', alvo || materiaId, quando)
            setAviso('Revisões agendadas.'); setMateria(0); setConteudo(0); setTopico(0)
          }}>Agendar revisões</button>
          <p role="status" className="text-sm font-semibold text-acento">{aviso}</p>
        </section>
        <Agendados concurso={concurso} todas={todas} />
      </>}

      {aba === 'calendario' && <>
        <div className="flex flex-wrap items-center gap-2">
          <button className={link} onClick={() => setMensal(!mensal)}>{mensal ? 'Ver semana' : 'Ver mês'}</button>
          <span className="flex-1 text-center font-semibold">{mensal ? data(ref, { month: 'long', year: 'numeric' }) : `${data(somarDias(inicio, -recuo))} a ${data(somarDias(inicio, 6 - recuo))}`}</span>
          <button className={link} onClick={() => mover(-1)}>Anterior</button>
          <button className={link} onClick={() => mover(1)}>Próximo</button>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: total }, (_, i) => somarDias(inicio, i - recuo)).map(d => {
            const n = todas.filter(r => r.data === d)
            return (
              <button key={d} aria-pressed={d === ref} onClick={() => setRef(d)}
                className={'flex min-h-20 flex-col items-center gap-1 rounded-xl border bg-painel p-1.5 text-xs aria-pressed:ring-2 aria-pressed:ring-acento ' + (d === dia ? 'border-acento ' : 'border-borda ') + (mensal && d.slice(0, 7) !== ref.slice(0, 7) ? 'opacity-40' : '')}>
                <span className="text-suave">{data(d, { weekday: 'short' })}</span><b className="text-base">{+d.slice(8)}</b>
                <span className="flex flex-wrap justify-center gap-0.5">{n.map(r => <Ponto key={r.id} id={r.materiaId} />)}</span>
              </button>
            )
          })}
        </div>
        <h2 className="font-semibold">{data(ref, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
        <ul className="space-y-2">{doDia.itens.map(r => <Linha key={r.id} r={r} />)}</ul>
        {doDia.barra}
        {!todas.some(r => r.data === ref) && <p className="text-sm text-suave">Nenhuma revisão neste dia.</p>}
      </>}
    </div>
  )
}
