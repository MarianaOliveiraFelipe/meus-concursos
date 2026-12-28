import { type Concurso } from '../../db/db'
import { Ponto, cartao, cor } from '../../shared/ui'
import { RevisoesHoje } from '../revisoes/RevisoesHoje'
import { caminho, useConteudos } from '../materias/conteudos'
import { Timer } from '../ciclo/Timer'
import { Tarefas } from './Tarefas'
import { avancar, useCiclo } from '../ciclo/repo'

export function Hoje({ concurso }: { concurso: Concurso }) {
  const { blocos, atual, nome } = useCiclo(concurso)
  const conteudos = useConteudos(concurso.id)
  const i = blocos.findIndex(b => b.id === atual?.id)
  const proximos = [...blocos.slice(i + 1), ...blocos.slice(0, i)].slice(0, 3)

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
      {atual ? (
        <section className={cartao + ' space-y-4 !p-7'} style={{ backgroundImage: `linear-gradient(135deg, color-mix(in srgb, ${cor(atual.materiaId)} 18%, transparent), transparent 65%)` }}>
          <p className="flex items-center gap-2 text-sm font-medium text-suave"><Ponto id={atual.materiaId} />Agora no ciclo</p>
          <p className="text-4xl font-extrabold tracking-tight">{nome(atual.materiaId)}</p>
          <p className="text-suave">{caminho(conteudos, atual.topicoId) && `${caminho(conteudos, atual.topicoId)}, `}{atual.minutos} minutos</p>
          <Timer key={`${atual.id}-${atual.minutos}`} chave={`timer-${atual.id}`} minutos={atual.minutos}
            onConcluir={min => avancar(concurso.id, { texto: `${nome(atual.materiaId)}, ${min} min`, materiaId: atual.materiaId, minutos: min })} onPular={() => avancar(concurso.id)} />
          {proximos.length > 0 && <div className="flex flex-wrap items-center gap-3 border-t border-borda pt-3 text-sm text-suave">
            <span>Depois:</span>
            {proximos.map(b => <span key={b.id} className="flex items-center gap-1.5"><Ponto id={b.materiaId} />{nome(b.materiaId)}</span>)}
          </div>}
        </section>
      ) : <p className={cartao + ' text-suave'}>Monte seu ciclo na seção Ciclo para ver a próxima matéria aqui.</p>}

      <Tarefas concurso={concurso} />
      <RevisoesHoje concurso={concurso} />
    </div>
  )
}
