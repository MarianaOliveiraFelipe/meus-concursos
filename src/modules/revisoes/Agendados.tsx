import { db, type Concurso } from '../../db/db'
import { Icone, cartao, confirmar, cor } from '../../shared/ui'
import { usePagina } from '../../shared/paginacao'
import { LIMITE, PADRAO, type Item } from './repo'

const curta = (d: string) => d.split('-').reverse().slice(0, 2).join('/')
const modelos = [['Padrão', [1, 7, 30]], ['Intensivo', [1, 3, 7, 15]], ['Longo prazo', [1, 7, 30, 90]]] as const

export function Ritmo({ concurso }: { concurso: Concurso }) {
  const atuais = concurso.intervalos ?? PADRAO
  const definir = (intervalos: number[]) => db.concursos.update(concurso.id, { intervalos })
  return (
    <div className="space-y-3">
        <div><p className="text-sm font-medium">5. Intervalos das revisões</p><p className="text-sm text-suave">Dias depois do estudo. A escolha fica salva para os próximos agendamentos.</p></div>
        <div className="grid gap-2 sm:grid-cols-3">
          {modelos.map(([nome, n]) => (
            <button key={nome} aria-pressed={n.join() === atuais.join()} onClick={() => definir([...n])}
              className="rounded-xl border border-borda p-3 text-left aria-pressed:border-acento aria-pressed:bg-acento/12">
              <b className="block text-sm">{nome}</b><span className="text-xs text-suave">{n.join(', ')} dias</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-4 text-sm font-medium">
          <label className="flex flex-col gap-1">Personalizado (dias)<input key={atuais.join()} className="rounded-xl border border-borda bg-fundo px-3 py-2" defaultValue={atuais.join(', ')}
            onBlur={e => { const n = e.target.value.split(/\D+/).map(Number).filter(x => x > 0).sort((a, b) => a - b); if (n.length) definir(n) }} /></label>
          <label className="flex flex-col gap-1">Máximo de revisões por dia<input type="number" min="1" className="rounded-xl border border-borda bg-fundo px-3 py-2" defaultValue={concurso.limiteRevisoes ?? LIMITE}
            onBlur={e => { const v = Number(e.target.value); if (v > 0) db.concursos.update(concurso.id, { limiteRevisoes: v }) }} /></label>
        </div>
      </div>
  )
}

export function Agendados({ concurso, todas }: { concurso: Concurso; todas: Item[] }) {
  const itens = [...new Set(todas.map(r => r.tipo + r.alvoId))].map(k => todas.filter(r => r.tipo + r.alvoId === k).sort((a, b) => a.etapa - b.etapa))
  const paginado = usePagina(itens, 6)

  return (
    <>
      <section className="space-y-3">
        <h2 className="text-lg font-bold">Já agendados <span className="text-suave">({itens.length})</span></h2>
        {itens.length === 0 && <p className={cartao + ' text-center text-sm text-suave'}>Nada agendado ainda.</p>}
        <div className="grid items-start gap-3 xl:grid-cols-2">
          {paginado.itens.map(etapas => {
            const r = etapas[0]
            return (
              <article key={r.tipo + r.alvoId} className={cartao + ' space-y-3 border-l-4'} style={{ borderLeftColor: cor(r.materiaId) }}>
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1"><p className="text-xs text-suave">{r.nivel}{r.nivel !== 'Matéria' && ` de ${r.materia}`}</p><p className="font-bold">{r.titulo}</p></div>
                  <Icone nome="excluir" rotulo="Remover agendamento" onClick={async () => { if (await confirmar(`Remover as revisões de "${r.titulo}"?`, 'Remover')) db.revisoes.bulkDelete(etapas.map(e => e.id)) }} />
                </div>
                <div className="flex gap-2">
                  {etapas.map(e => (
                    <div key={e.id} className="flex-1 text-center text-xs">
                      <div className={'mb-1 h-1.5 rounded-full ' + (e.feitaEm ? 'bg-acento' : 'bg-borda')} />
                      <b className="block">{curta(e.data)}</b><span className="text-suave">{e.feitaEm ? 'feita' : `${e.etapa}ª`}</span>
                    </div>
                  ))}
                </div>
              </article>
            )
          })}
        </div>
        {paginado.barra}
      </section>

    </>
  )
}
