import { db, type Bloco, type Concurso } from '../../db/db'
import { Icone, Ponto, campo, cartao, cor } from '../../shared/ui'
import { SeletorConteudo, useConteudos } from '../materias/conteudos'
import { useCiclo } from './repo'

export function Ciclo({ concurso }: { concurso: Concurso }) {
  const { blocos, materias, nome, atual } = useCiclo(concurso)
  const conteudos = useConteudos(concurso.id)
  const total = blocos.reduce((s, b) => s + b.minutos, 0)
  const adicionar = (materiaId: number) =>
    db.ciclo.add({ concursoId: concurso.id, materiaId, minutos: 60, ordem: (blocos.at(-1)?.ordem ?? 0) + 1 })
  const trocar = (a: Bloco, b: Bloco) =>
    db.transaction('rw', db.ciclo, async () => {
      await db.ciclo.update(a.id, { ordem: b.ordem })
      await db.ciclo.update(b.id, { ordem: a.ordem })
    })

  return (
    <div className="space-y-4">
      <p className="text-sm text-suave">Sua fila de matérias. Estude a atual em <b>Meu dia</b>; ao concluir, a próxima assume.</p>

      <section className={cartao + ' space-y-3'}>
        <div className="flex">
          <select className={campo} value="" onChange={e => adicionar(Number(e.target.value))} aria-label="Adicionar matéria ao ciclo">
            <option value="" disabled>{materias.length ? '+ Adicionar matéria' : 'Cadastre matérias primeiro'}</option>
            {materias.map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}
          </select>
        </div>

        {blocos.length === 0 ? <p className="py-4 text-center text-sm text-suave">Adicione a primeira matéria da fila.</p> : <>
          <div className="flex items-center gap-3">
            <div className="flex h-2.5 flex-1 gap-0.5 overflow-hidden rounded-full">
              {blocos.map(b => <div key={b.id} title={`${nome(b.materiaId)}, ${b.minutos} min`} style={{ flexGrow: b.minutos, background: cor(b.materiaId), opacity: b.id === atual?.id ? 1 : 0.35 }} />)}
            </div>
            <span className="text-sm font-semibold">{Math.floor(total / 60)}h {total % 60}min</span>
          </div>

          <ol>
            {blocos.map((b, i) => (
              <li key={b.id} className={'flex flex-wrap items-center gap-2 border-t border-borda px-2 py-2 ' + (b.id === atual?.id ? 'rounded-xl bg-acento/12' : '')}>
                <Ponto id={b.materiaId} />
                <span className="min-w-32 flex-1 font-semibold">{nome(b.materiaId)}{b.id === atual?.id && <span className="ml-2 text-xs text-acento">agora</span>}</span>
                <span className="flex w-48"><SeletorConteudo lista={conteudos} materiaId={b.materiaId} valor={b.topicoId} onChange={topicoId => db.ciclo.update(b.id, { topicoId })} /></span>
                <label className="text-sm text-suave"><input type="number" min="5" step="5" className="w-16 rounded-lg border border-borda bg-painel px-2 py-1 text-texto"
                  defaultValue={b.minutos} onBlur={e => { const v = Number(e.target.value); if (v > 0) db.ciclo.update(b.id, { minutos: v }) }} /> min</label>
                <Icone nome="iniciar" rotulo="Estudar agora" disabled={b.id === atual?.id} onClick={() => db.concursos.update(concurso.id, { cicloAtual: b.id })} />
                <Icone nome="subir" rotulo="Subir na fila" disabled={i === 0} onClick={() => trocar(b, blocos[i - 1])} />
                <Icone nome="descer" rotulo="Descer na fila" disabled={i === blocos.length - 1} onClick={() => trocar(b, blocos[i + 1])} />
                <Icone nome="excluir" rotulo="Tirar da fila" onClick={() => db.ciclo.delete(b.id)} />
              </li>
            ))}
          </ol>
        </>}
      </section>
    </div>
  )
}
