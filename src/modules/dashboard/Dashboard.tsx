import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Concurso } from '../../db/db'
import { Ponto, botao, cartao, cor, link } from '../../shared/ui'
import { HorasEstudadas } from './HorasEstudadas'
import { hoje, useCiclo } from '../ciclo/repo'
import { caminho, useConteudos } from '../materias/conteudos'
import { aproveitamento } from '../questoes/calculo'
import { somarDias, useRevisoes } from '../revisoes/repo'

export function Dashboard({ concurso, ir }: { concurso: Concurso; ir: (aba: string) => void }) {
  const { atual, materias, nome } = useCiclo(concurso)
  const conteudos = useConteudos(concurso.id)
  const revisoes = useRevisoes(concurso)
  const dia = hoje()
  const dados = useLiveQuery(async () => ({
    tarefas: await db.tarefas.where({ concursoId: concurso.id }).toArray(),
    registros: await db.registros.where({ concursoId: concurso.id }).toArray(),
    erros: await db.erros.where({ concursoId: concurso.id }).toArray(),
  }), [concurso.id])
  const registros = dados?.registros ?? [], erros = dados?.erros ?? []
  const tarefas = (dados?.tarefas ?? []).filter(t => t.data === dia || (!t.feita && t.data < dia))
  const pendentes = new Set(revisoes.filter(r => !r.feitaEm && r.data <= dia).map(r => r.tipo + r.alvoId)).size

  const semana = Array.from({ length: 7 }, (_, i) => somarDias(dia, i - 6))
    .map(d => ({ d, total: registros.filter(r => r.data === d).reduce((s, r) => s + r.total, 0) }))
  const maximo = Math.max(1, ...semana.map(x => x.total))
  const naSemana = semana.reduce((s, x) => s + x.total, 0)
  const anterior = registros.filter(r => r.data >= somarDias(dia, -13) && r.data <= somarDias(dia, -7)).reduce((s, r) => s + r.total, 0)
  const certas = registros.reduce((s, r) => s + r.certas, 0), erradas = registros.reduce((s, r) => s + r.erradas, 0)

  const ativos = new Set([...registros.map(r => r.data), ...(dados?.tarefas ?? []).filter(t => t.feita).map(t => t.data), ...revisoes.map(r => r.feitaEm)])
  let sequencia = 0
  for (let d = ativos.has(dia) ? dia : somarDias(dia, -1); ativos.has(d); d = somarDias(d, -1)) sequencia++

  const grupos = new Map<string, { nome: string; materiaId: number; n: number }>()
  for (const e of erros) {
    const conteudo = caminho(conteudos, e.topicoId)
    const chave = conteudo ? `t${e.topicoId}` : `m${e.materiaId}`
    const g = grupos.get(chave) ?? { nome: conteudo || materias.find(m => m.id === e.materiaId)?.nome || 'Sem matéria', materiaId: e.materiaId, n: 0 }
    grupos.set(chave, { ...g, n: g.n + 1 })
  }
  const fracos = [...grupos.values()].sort((a, b) => b.n - a.n).slice(0, 5)
  const semBackup = Date.now() - Number(localStorage.getItem('ultimoBackup') ?? 0) > 7 * 864e5

  const plano = [
    { texto: 'Revisões para hoje', n: pendentes, aba: 'Meu dia' },
    { texto: 'Tarefas pendentes', n: tarefas.filter(t => !t.feita).length, aba: 'Meu dia' },
  ]
  const numeros = [
    ['Questões em 7 dias', naSemana, anterior ? `${naSemana >= anterior ? '+' : ''}${naSemana - anterior} que nos 7 anteriores` : 'sem período anterior'],
    ['Aproveitamento geral', certas + erradas ? aproveitamento(certas, erradas) : '–', `${certas} acertos`],
    ['Sequência', sequencia, sequencia === 1 ? 'dia estudando' : 'dias seguidos'],
    ['Erros anotados', erros.length, 'no caderno'],
  ]

  return (
    <div className="space-y-5">
      {semBackup && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-500/50 bg-amber-500/10 p-4 text-sm">
          <span className="flex-1">Seu backup está atrasado ou ainda não foi feito.</span>
          <button className={link} onClick={() => ir('Ajustes')}>Fazer backup</button>
        </div>
      )}

      <section className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <div className={cartao + ' space-y-3 !p-6'} style={atual && { backgroundImage: `linear-gradient(135deg, color-mix(in srgb, ${cor(atual.materiaId)} 22%, transparent), transparent 70%)` }}>
          <p className="text-sm font-medium text-suave">Próximo no ciclo</p>
          <p className="text-3xl font-extrabold">{atual ? nome(atual.materiaId) : 'Monte seu ciclo'}</p>
          {atual && <p className="text-suave">{caminho(conteudos, atual.topicoId) && `${caminho(conteudos, atual.topicoId)}, `}{atual.minutos} minutos</p>}
          <div className="flex flex-wrap gap-2">
            <button className={botao} onClick={() => ir(atual ? 'Meu dia' : 'Ciclo')}>{atual ? 'Começar a estudar' : 'Montar ciclo'}</button>
            <button className={link} onClick={() => ir('Questões')}>Registrar questões</button>
            <button className={link} onClick={() => ir('Caderno de erros')}>Anotar erro</button>
          </div>
        </div>
        <div className={cartao + ' space-y-2'}>
          <h2 className="font-semibold">Plano de hoje</h2>
          {plano.map(p => (
            <button key={p.texto} onClick={() => ir(p.aba)} className="flex w-full items-center gap-3 rounded-xl bg-fundo p-3 text-left text-sm hover:text-acento">
              <span className="text-2xl font-extrabold">{p.n}</span><span className="flex-1">{p.texto}</span><span aria-hidden>›</span>
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {numeros.map(([t, v, nota]) => <div key={t} className={cartao}><p className="text-sm text-suave">{t}</p><p className="text-3xl font-extrabold">{v}</p><p className="text-xs text-suave">{nota}</p></div>)}
      </div>

      <HorasEstudadas tarefas={dados?.tarefas ?? []} materias={materias} />

      <div className="grid items-start gap-5 xl:grid-cols-3">
        <section className={cartao + ' space-y-3'}>
          <h2 className="font-semibold">Ritmo da semana</h2>
          <div className="flex h-40 items-end gap-2">
            {semana.map(({ d, total }) => (
              <div key={d} className="flex h-full flex-1 flex-col items-center justify-end gap-1 text-xs">
                <span>{total || ''}</span>
                <div className={'w-full rounded-md ' + (total ? 'bg-acento' : 'bg-borda')} style={{ height: total ? `${(total / maximo) * 70}%` : 4 }} />
                <span className="text-suave">{new Date(d + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'narrow' })}</span>
              </div>
            ))}
          </div>
        </section>
        <section className={cartao + ' space-y-3'}>
          <h2 className="font-semibold">Aproveitamento por matéria</h2>
          {materias.length === 0 && <button className={link} onClick={() => ir('Matérias')}>Cadastrar matérias</button>}
          {materias.map(m => {
            const rs = registros.filter(r => r.materiaId === m.id)
            const c = rs.reduce((s, r) => s + r.certas, 0), e = rs.reduce((s, r) => s + r.erradas, 0)
            return (
              <div key={m.id} className="space-y-1 text-sm">
                <p className="flex items-center gap-2"><Ponto id={m.id} /><span className="flex-1">{m.nome}</span><b>{c + e ? aproveitamento(c, e) : '–'}</b></p>
                <div className="h-1.5 rounded-full bg-borda"><div className="h-full rounded-full" style={{ width: `${(c / (c + e || 1)) * 100}%`, background: cor(m.id) }} /></div>
              </div>
            )
          })}
        </section>
        <section className={cartao + ' space-y-3'}>
          <h2 className="font-semibold">Pontos fracos</h2>
          {fracos.length === 0 && <p className="text-sm text-suave">Anote erros para descobrir onde focar.</p>}
          {fracos.map(g => <p key={g.nome + g.materiaId} className="flex items-center gap-2 text-sm"><Ponto id={g.materiaId} /><span className="flex-1">{g.nome}</span><span className="text-suave">{g.n === 1 ? '1 erro' : `${g.n} erros`}</span></p>)}
        </section>
      </div>
    </div>
  )
}
