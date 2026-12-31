import { db } from '../../db/db'
import { Ponto, botao, cartao, cor, link } from '../../shared/ui'
import { hoje } from '../ciclo/repo'
import { usePagina } from '../../shared/paginacao'
import { concluir, somarDias, type Item } from './repo'

const data = (d: string, o: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit' }) => new Date(d + 'T12:00').toLocaleDateString('pt-BR', o)

export function ParaFazer({ todas, agendar }: { todas: Item[]; agendar: () => void }) {
  const dia = hoje()
  const vistos = new Set<string>()
  const agora = todas.filter(r => !r.feitaEm && r.data <= dia && !vistos.has(r.tipo + r.alvoId) && !!vistos.add(r.tipo + r.alvoId))
  const feitas = todas.filter(r => r.feitaEm === dia)
  const proximas = todas.filter(r => !r.feitaEm && r.data > dia && r.data <= somarDias(dia, 7))
  const total = agora.length + feitas.length
  const pAgora = usePagina(agora, 5)
  const pFeitas = usePagina(feitas, 5)
  const pProximas = usePagina(proximas, 8)
  const numeros = [
    ['Atrasadas', agora.filter(r => r.data < dia).length, 'text-red-600'],
    ['Para hoje', agora.filter(r => r.data === dia).length, 'text-acento'],
    ['Feitas hoje', feitas.length, 'text-emerald-600'],
    ['Próximos 7 dias', proximas.length, ''],
  ] as const

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {numeros.map(([t, n, tom]) => <div key={t} className={cartao + ' !p-4'}><p className={'text-3xl font-extrabold ' + (n ? tom : 'text-suave')}>{n}</p><p className="text-sm text-suave">{t}</p></div>)}
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
        <section className="space-y-3">
          <h2 className="text-lg font-bold">Revisar agora</h2>
          {total > 0 && (
            <div className="space-y-1">
              <div className="h-2 overflow-hidden rounded-full bg-borda"><div className="h-full bg-acento transition-all" style={{ width: `${(feitas.length / total) * 100}%` }} /></div>
              <p className="text-sm text-suave">{feitas.length} de {total} concluídas</p>
            </div>
          )}
          {agora.length === 0 && (
            <div className={cartao + ' space-y-3 !py-10 text-center'}>
              <p className="font-semibold">{feitas.length ? 'Tudo revisado por hoje.' : 'Nenhuma revisão para hoje.'}</p>
              <button className={link} onClick={agendar}>Agendar o que estudei</button>
            </div>
          )}
          {pAgora.itens.map(r => (
            <article key={r.id} className={cartao + ' space-y-3 border-l-4'} style={{ borderLeftColor: cor(r.materiaId) }}>
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-suave">{r.materia}</p>
                  <p className="text-lg font-bold">{r.titulo}</p>
                  <div className="mt-1 flex flex-wrap gap-2 text-xs font-semibold">
                    <span className="rounded-full bg-fundo px-2 py-0.5">{r.nivel}</span>
                    <span className="rounded-full bg-acento/12 px-2 py-0.5 text-acento">{r.etapa}ª revisão</span>
                    {r.data < dia && <span className="rounded-full bg-red-600/10 px-2 py-0.5 text-red-600">Atrasada desde {data(r.data)}</span>}
                  </div>
                </div>
                <button className={botao} onClick={() => concluir(r)}>Revisei</button>
              </div>
              {r.erros > 0 && <details className="border-t border-borda pt-2 text-sm"><summary className="font-medium text-acento">Rever {r.erros === 1 ? '1 erro' : `${r.erros} erros`} deste assunto</summary><p className="mt-2 whitespace-pre-wrap">{r.detalhe}</p></details>}
            </article>
          ))}
          {pAgora.barra}
          {pFeitas.itens.map(r => (
            <p key={r.id} className="flex items-center gap-2 px-2 text-sm text-suave"><span className="text-emerald-600">✓</span><span className="flex-1 line-through">{r.titulo}</span>
              <button className="underline" onClick={() => db.revisoes.update(r.id, { feitaEm: '' })}>Desfazer</button></p>
          ))}
          {pFeitas.barra}
        </section>

        <section className={cartao + ' space-y-4'}>
          <h2 className="text-lg font-bold">Vem por aí</h2>
          {proximas.length === 0 && <p className="text-sm text-suave">Nada nos próximos 7 dias.</p>}
          {[...new Set(pProximas.itens.map(r => r.data))].map(d => (
            <div key={d} className="flex gap-3">
              <div className="w-12 shrink-0 rounded-xl bg-fundo py-1 text-center">
                <p className="text-xs text-suave">{data(d, { weekday: 'short' })}</p><p className="text-lg font-extrabold">{+d.slice(8)}</p>
              </div>
              <ul className="min-w-0 flex-1 space-y-1.5 text-sm">
                {pProximas.itens.filter(r => r.data === d).map(r => (
                  <li key={r.id} className="flex items-start gap-2"><span className="mt-1"><Ponto id={r.materiaId} /></span><span><b>{r.titulo}</b> <span className="text-suave">({r.etapa}ª)</span></span></li>
                ))}
              </ul>
            </div>
          ))}
          {pProximas.barra}
        </section>
      </div>
    </div>
  )
}
