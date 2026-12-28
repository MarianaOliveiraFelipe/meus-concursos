import { db, type Concurso } from '../../db/db'
import { Ponto, cartao, link } from '../../shared/ui'
import { hoje } from '../ciclo/repo'
import { LIMITE, concluir, useRevisoes } from './repo'

export function RevisoesHoje({ concurso }: { concurso: Concurso }) {
  const todas = useRevisoes(concurso)
  const dia = hoje()
  const feitas = todas.filter(r => r.feitaEm === dia)
  // Uma etapa por item, as mais antigas primeiro.
  const vistos = new Set<string>()
  const pendentes = todas.filter(r => {
    const chave = r.tipo + r.alvoId
    if (r.feitaEm || r.data > dia || vistos.has(chave)) return false
    vistos.add(chave)
    return !feitas.some(f => f.tipo + f.alvoId === chave)
  })
  const visiveis = pendentes.slice(0, Math.max(0, (concurso.limiteRevisoes ?? LIMITE) - feitas.length))

  return (
    <section className={cartao + ' space-y-3'}>
      <div className="flex justify-between"><h2 className="font-semibold">Revisões de hoje</h2><span className="text-sm text-suave">{feitas.length} feitas</span></div>
      {visiveis.length === 0 && <p className="text-sm text-suave">{pendentes.length ? 'Limite de hoje alcançado.' : 'Nenhuma revisão pendente.'}</p>}
      {visiveis.map(r => (
        <div key={r.id} className="flex items-start gap-3 border-t border-borda pt-3">
          <span className="mt-1.5"><Ponto id={r.materiaId} /></span>
          <details className="min-w-0 flex-1 text-sm">
            <summary><b>{r.titulo}</b> <span className="text-suave">{r.materia}, {r.etapa}ª revisão{r.data < dia && ', atrasada'}</span></summary>
            <p className="mt-2 whitespace-pre-wrap">{r.detalhe || 'Releia seu material sobre este assunto.'}</p>
          </details>
          <button className={link} onClick={() => concluir(r)}>Revisei</button>
        </div>
      ))}
      {pendentes.length > visiveis.length && <p className="text-sm text-suave">Mais {pendentes.length - visiveis.length} aguardando.</p>}
      {feitas.map(r => (
        <p key={r.id} className="flex gap-3 text-sm text-suave"><span className="flex-1 line-through">{r.titulo}</span>
          <button className="underline" onClick={() => db.revisoes.update(r.id, { feitaEm: '' })}>Desfazer</button></p>
      ))}
    </section>
  )
}
