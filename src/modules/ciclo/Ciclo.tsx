import { db, type Bloco, type Concurso } from '../../db/db'
import { Icone, Ponto, campo, cartao, cor, link } from '../../shared/ui'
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
    <div className="space-y-5">
      <section className={cartao + ' space-y-3'}>
        <h2 className="font-semibold">Como funciona o ciclo</h2>
        <p className="text-sm text-suave">É uma fila de matérias que se repete, sem dia fixo. Se você não estudar hoje, nada atrasa: amanhã continua de onde parou.</p>
        <ol className="grid gap-3 text-sm sm:grid-cols-3">
          {[['1. Monte a fila', 'Adicione as matérias e o tempo de cada uma. As mais importantes podem aparecer mais vezes.'],
            ['2. Estude a atual', 'Na tela Meu dia, inicie o cronômetro. Ao terminar, clique em "Concluir bloco".'],
            ['3. Repita', 'A próxima assume o lugar. Depois da última, o ciclo volta para a primeira.']].map(([t, d]) =>
            <li key={t} className="rounded-xl bg-fundo p-3"><b>{t}</b><p className="text-suave">{d}</p></li>)}
        </ol>
      </section>

      {blocos.length > 0 && (
        <section className={cartao + ' space-y-3'}>
          <p className="text-sm text-suave">Uma volta completa: <b className="text-texto">{Math.floor(total / 60)}h {total % 60}min</b></p>
          <div className="flex h-4 gap-0.5 overflow-hidden rounded-full">
            {blocos.map(b => <div key={b.id} title={`${nome(b.materiaId)}, ${b.minutos} min`} style={{ flexGrow: b.minutos, background: cor(b.materiaId), opacity: b.id === atual?.id ? 1 : 0.4 }} />)}
          </div>
          <p className="text-sm">Você está em <b>{atual && nome(atual.materiaId)}</b></p>
        </section>
      )}

      <select className={campo + ' w-full'} value="" onChange={e => adicionar(Number(e.target.value))} aria-label="Adicionar matéria ao ciclo">
        <option value="" disabled>{materias.length ? '+ Adicionar matéria à fila' : 'Cadastre matérias primeiro'}</option>
        {materias.map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}
      </select>

      <ol className="space-y-2">
        {blocos.map((b, i) => (
          <li key={b.id} className={cartao + ' flex flex-wrap items-center gap-3 ' + (b.id === atual?.id ? 'ring-2 ring-acento' : '')}>
            <span className="grid size-8 place-items-center rounded-full bg-fundo text-sm font-bold">{i + 1}</span>
            <Ponto id={b.materiaId} />
            <span className="flex-1 font-semibold">{nome(b.materiaId)}{b.id === atual?.id && <span className="ml-2 rounded-full bg-acento px-2 py-0.5 text-xs text-white">Agora</span>}</span>
            <span className="flex w-52"><SeletorConteudo lista={conteudos} materiaId={b.materiaId} valor={b.topicoId} onChange={topicoId => db.ciclo.update(b.id, { topicoId })} /></span>
            <label className="text-sm text-suave"><input type="number" min="5" step="5" className="w-20 rounded-lg border border-borda bg-fundo px-2 py-1 text-texto"
              defaultValue={b.minutos} onBlur={e => { const v = Number(e.target.value); if (v > 0) db.ciclo.update(b.id, { minutos: v }) }} /> min</label>
            {b.id !== atual?.id && <button className={link} onClick={() => db.concursos.update(concurso.id, { cicloAtual: b.id })}>Estudar agora</button>}
            <Icone nome="subir" rotulo="Subir na fila" disabled={i === 0} onClick={() => trocar(b, blocos[i - 1])} />
            <Icone nome="descer" rotulo="Descer na fila" disabled={i === blocos.length - 1} onClick={() => trocar(b, blocos[i + 1])} />
            <Icone nome="excluir" rotulo="Tirar da fila" onClick={() => db.ciclo.delete(b.id)} />
          </li>
        ))}
      </ol>
    </div>
  )
}
