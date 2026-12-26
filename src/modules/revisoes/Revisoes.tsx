import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Concurso } from '../../db/db'
import { Ponto, botao, campo, cartao, confirmar, link } from '../../shared/ui'
import { caminho } from '../materias/conteudos'
import { hoje } from '../ciclo/repo'
import { LIMITE, PADRAO, agendar, somarDias, useRevisoes, type Item } from './repo'

export function Revisoes({ concurso }: { concurso: Concurso }) {
  const todas = useRevisoes(concurso)
  const topicos = useLiveQuery(() => db.topicos.where({ concursoId: concurso.id }).toArray(), [concurso.id]) ?? []
  const [visao, setVisao] = useState<'semana' | 'mes'>('semana')
  const [ref, setRef] = useState(hoje)
  const [topico, setTopico] = useState(0)
  const [mostrar, setMostrar] = useState('tudo')
  const filtradas = todas.filter(r => mostrar === 'erro' ? r.tipo === 'erro' : mostrar === 'topico' ? !!r.conteudo : true)
  const livres = topicos.filter(t => !todas.some(r => r.tipo === 'topico' && r.alvoId === t.id))

  const primeiro = visao === 'semana' ? ref : ref.slice(0, 8) + '01'
  const recuo = (new Date(primeiro + 'T12:00').getDay() + 6) % 7 // semana começa na segunda
  const inicio = somarDias(primeiro, -recuo)
  const mes = ref.slice(0, 7)
  const tamanho = visao === 'semana' ? 7 : Math.ceil((recuo + new Date(+mes.slice(0, 4), +mes.slice(5), 0).getDate()) / 7) * 7
  const mover = (s: number) => {
    if (visao === 'semana') return setRef(somarDias(ref, 7 * s))
    const d = new Date(ref.slice(0, 8) + '01T12:00')
    d.setMonth(d.getMonth() + s)
    setRef(d.toLocaleDateString('sv'))
  }

  const Linha = ({ r }: { r: Item }) => (
    <p className={'flex items-center gap-1.5 text-xs ' + (r.feitaEm ? 'text-suave line-through' : r.data < hoje() ? 'text-red-600' : '')} title={`${r.materia}: ${r.titulo}`}>
      <Ponto id={r.materiaId} /><span className="truncate">{r.titulo}</span></p>
  )

  return (
    <div className="space-y-4">
      <section className={cartao + ' space-y-3'}>
        <p className="text-sm text-suave">Erros anotados entram sozinhos. Para um tópico, agende quando terminar de estudá-lo.</p>
        <div className="flex flex-wrap gap-2">
          <select className={campo} value={topico} onChange={e => setTopico(Number(e.target.value))} aria-label="Tópico estudado">
            <option value={0}>{livres.length ? 'Conteúdo ou tópico que estudei hoje' : 'Nenhum tópico sem agendamento'}</option>
            {livres.map(t => <option key={t.id} value={t.id}>{caminho(topicos, t.id)}</option>)}
          </select>
          <button className={botao} disabled={!topico} onClick={async () => { await agendar(concurso, 'topico', topico, hoje()); setTopico(0) }}>Agendar revisões</button>
        </div>
        <div className="flex flex-wrap gap-4 text-sm">
          <label>Intervalos em dias <input key={concurso.id} className="ml-1 w-32 rounded-lg border border-borda bg-fundo px-2 py-1" defaultValue={(concurso.intervalos ?? PADRAO).join(', ')}
            onBlur={e => { const n = e.target.value.split(/\D+/).map(Number).filter(x => x > 0).sort((a, b) => a - b); if (n.length) db.concursos.update(concurso.id, { intervalos: n }); e.target.value = (n.length ? n : PADRAO).join(', ') }} /></label>
          <label>Máximo por dia <input type="number" min="1" className="ml-1 w-20 rounded-lg border border-borda bg-fundo px-2 py-1" defaultValue={concurso.limiteRevisoes ?? LIMITE}
            onBlur={e => { const v = Number(e.target.value); if (v > 0) db.concursos.update(concurso.id, { limiteRevisoes: v }) }} /></label>
        </div>
        <p className="text-xs text-suave">Novos intervalos valem para os próximos agendamentos.</p>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        {(['semana', 'mes'] as const).map(v => <button key={v} aria-pressed={visao === v} className={link + ' aria-pressed:border-acento aria-pressed:text-acento'} onClick={() => setVisao(v)}>{v === 'mes' ? 'Mês' : 'Semana'}</button>)}
        <span className="flex-1 text-center font-semibold">{new Date((visao === 'mes' ? ref : inicio) + 'T12:00').toLocaleDateString('pt-BR', visao === 'mes' ? { month: 'long', year: 'numeric' } : { day: 'numeric', month: 'long' })}</span>
        <button className={link} onClick={() => mover(-1)}>Anterior</button>
        <button className={link} onClick={() => setRef(hoje())}>Hoje</button>
        <button className={link} onClick={() => mover(1)}>Próximo</button>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-suave">Mostrar:</span>
        {[['tudo', 'Tudo'], ['erro', 'Questões erradas'], ['topico', 'Por conteúdo'], ['materia', 'Por matéria']].map(([v, t]) =>
          <button key={v} aria-pressed={mostrar === v} className={link + ' aria-pressed:border-acento aria-pressed:bg-acento/12 aria-pressed:text-acento'} onClick={() => setMostrar(v)}>{t}</button>)}
      </div>

      <div className="grid gap-2 sm:grid-cols-7">
        {Array.from({ length: tamanho }, (_, i) => somarDias(inicio, i)).map(d => {
          let doDia = filtradas.filter(r => r.data === d)
          if (mostrar === 'materia' || mostrar === 'topico') {
            const chave = (r: Item) => mostrar === 'materia' ? r.materiaId : r.topicoId
            doDia = [...new Set(doDia.map(chave))].map(k => {
              const grupo = doDia.filter(r => chave(r) === k)
              const titulo = mostrar === 'materia' ? grupo[0].materia || 'Sem matéria' : grupo[0].conteudo
              return { ...grupo[0], titulo: `${titulo} (${grupo.length})`, feitaEm: grupo.every(r => r.feitaEm) ? grupo[0].feitaEm : '' }
            })
          }
          return (
            <div key={d} className={'min-h-24 space-y-1 rounded-xl border bg-painel p-2 ' + (d === hoje() ? 'border-acento ' : 'border-borda ') + (visao === 'mes' && !d.startsWith(mes) ? 'opacity-40' : '')}>
              <p className="text-xs font-semibold">{new Date(d + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'short' })} {+d.slice(8)}</p>
              {doDia.slice(0, visao === 'mes' ? 3 : 20).map(r => <Linha key={r.id} r={r} />)}
              {visao === 'mes' && doDia.length > 3 && <button className="text-xs text-acento" onClick={() => { setRef(d); setVisao('semana') }}>mais {doDia.length - 3}</button>}
            </div>
          )
        })}
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Conteúdos em revisão</h2>
        {!todas.some(r => r.conteudo) && <p className={cartao + ' text-sm text-suave'}>Nenhum ainda. Agende um conteúdo acima ou indique o conteúdo ao anotar um erro.</p>}
        <ul className="grid items-start gap-3 xl:grid-cols-2">
          {[...new Set(todas.filter(r => r.conteudo).map(r => r.topicoId!))].map(id => {
            const itens = todas.filter(r => r.topicoId === id && r.conteudo)
            const estudo = itens.filter(r => r.tipo === 'topico').sort((a, b) => a.etapa - b.etapa)
            const erros = new Set(itens.filter(r => r.tipo === 'erro').map(r => r.alvoId)).size
            const proxima = itens.find(r => !r.feitaEm)
            const curta = (d: string) => d.split('-').reverse().slice(0, 2).join('/')
            return (
              <li key={id} className={cartao + ' space-y-3'}>
                <div className="flex items-start gap-3">
                  <span className="mt-1.5"><Ponto id={itens[0].materiaId} /></span>
                  <div className="min-w-0 flex-1"><p className="font-bold">{itens[0].conteudo}</p><p className="text-sm text-suave">{itens[0].materia}</p></div>
                  <span className="rounded-full bg-acento/12 px-3 py-0.5 text-xs font-semibold text-acento">
                    {!proxima ? 'Concluído' : proxima.data < hoje() ? 'Atrasado' : proxima.data === hoje() ? 'Hoje' : `Próxima ${curta(proxima.data)}`}</span>
                </div>
                {estudo.length > 0 && (
                  <div className="flex gap-2">
                    {estudo.map(r => (
                      <div key={r.id} className="flex-1 text-center text-xs">
                        <div className={'mb-1 h-1.5 rounded-full ' + (r.feitaEm ? 'bg-acento' : 'bg-borda')} />
                        <b>{r.etapa}ª</b> <span className="text-suave">{curta(r.data)}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex items-center justify-between text-sm text-suave">
                  <span>{erros === 1 ? '1 erro anotado' : `${erros} erros anotados`}</span>
                  {estudo.length > 0 && <button className="hover:text-red-600" onClick={async () => { if (await confirmar(`Remover as revisões de estudo de "${itens[0].conteudo}"?`, 'Remover')) db.revisoes.bulkDelete(estudo.map(r => r.id)) }}>Remover agendamento</button>}
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
