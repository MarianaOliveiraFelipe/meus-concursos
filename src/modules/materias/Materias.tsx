import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Concurso, type Materia, type Topico } from '../../db/db'
import { Adicionar, Icone, cartao, confirmar, cor, link, pedir } from '../../shared/ui'
import { hoje } from '../ciclo/repo'
import { aproveitamento } from '../questoes/calculo'
import { agendar } from '../revisoes/repo'

function Cartao({ materia, concurso, aberta }: { materia: Materia; concurso: Concurso; aberta: boolean }) {
  const [aberto, setAberto] = useState(aberta)
  const dados = useLiveQuery(async () => ({
    topicos: await db.topicos.where({ materiaId: materia.id }).toArray(),
    registros: await db.registros.where({ materiaId: materia.id }).toArray(),
    erros: await db.erros.where({ materiaId: materia.id }).count(),
    agendados: new Set((await db.revisoes.where({ concursoId: concurso.id }).toArray()).filter(r => r.tipo === 'topico').map(r => r.alvoId)),
  }), [materia.id])
  const topicos = dados?.topicos ?? []
  const registros = dados?.registros ?? []
  const soma = (k: 'total' | 'certas' | 'erradas') => registros.reduce((s, r) => s + r[k], 0)
  const certas = soma('certas'), erradas = soma('erradas')

  const excluir = async () => {
    if (!await confirmar(`Excluir "${materia.nome}" com seus conteúdos, blocos do ciclo, registros de questões e erros anotados?`)) return
    await db.transaction('rw', [db.materias, db.topicos, db.ciclo, db.registros, db.erros], async () => {
      for (const t of [db.topicos, db.ciclo, db.registros, db.erros] as typeof db.topicos[]) await t.where({ materiaId: materia.id }).delete()
      await db.materias.delete(materia.id)
    })
  }

  const Linha = ({ t, forte }: { t: Topico; forte?: boolean }) => (
    <div className="flex items-center gap-2 py-1.5 text-sm">
      <span className={'flex-1 ' + (forte ? 'font-bold' : '')}>{t.nome}</span>
      {dados?.agendados.has(t.id)
        ? <span className="rounded-full bg-acento/12 px-2 py-0.5 text-xs font-semibold text-acento">Em revisão</span>
        : <button className="text-xs font-semibold text-acento hover:underline" onClick={() => agendar(concurso, 'topico', t.id, hoje())}>Estudei hoje</button>}
      <Icone nome="editar" rotulo="Renomear" onClick={async () => { const n = await pedir('Novo nome', t.nome); if (n) db.topicos.update(t.id, { nome: n }) }} />
      <Icone nome="excluir" rotulo="Excluir" onClick={async () => {
        if (!await confirmar(`Excluir "${t.nome}"${t.paiId ? '' : ' e os tópicos dele'}?`)) return
        await db.topicos.bulkDelete(topicos.filter(x => x.id === t.id || x.paiId === t.id).map(x => x.id))
      }} />
    </div>
  )

  return (
    <li className={cartao + ' space-y-4 border-t-4'} style={{ borderTopColor: cor(materia.id) }}>
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl text-lg font-extrabold text-white" style={{ background: cor(materia.id) }}>{materia.nome[0].toUpperCase()}</span>
        <h2 className="min-w-0 flex-1 truncate text-lg font-bold">{materia.nome}</h2>
        <Icone nome="editar" rotulo="Renomear matéria" onClick={async () => { const n = await pedir('Nome da matéria', materia.nome); if (n) db.materias.update(materia.id, { nome: n }) }} />
        <Icone nome="excluir" rotulo="Excluir matéria" onClick={excluir} />
      </div>

      <dl className="grid grid-cols-4 gap-2 text-center">
        {[['Conteúdos', topicos.filter(t => !t.paiId).length], ['Questões', soma('total')], ['Acertos', certas + erradas ? aproveitamento(certas, erradas) : '–'], ['Erros', dados?.erros ?? 0]].map(([t, v]) =>
          <div key={t} className="rounded-xl bg-fundo py-2"><dd className="font-extrabold">{v}</dd><dt className="text-xs text-suave">{t}</dt></div>)}
      </dl>

      <button className={link + ' w-full'} aria-expanded={aberto} onClick={() => setAberto(!aberto)}>{aberto ? 'Ocultar conteúdos' : 'Ver conteúdos'}</button>

      {aberto && (
        <div className="space-y-3">
          {topicos.length === 0 && <p className="text-sm text-suave">Exemplo em Português: o conteúdo "Gramática" com os tópicos "Crase" e "Concordância".</p>}
          {topicos.filter(c => !c.paiId).map(c => (
            <div key={c.id} className="rounded-xl border border-borda p-3">
              <Linha t={c} forte />
              <div className="ml-2 border-l-2 pl-3" style={{ borderColor: cor(materia.id) }}>
                {topicos.filter(t => t.paiId === c.id).map(t => <Linha key={t.id} t={t} />)}
                <div className="pt-2"><Adicionar rotulo={`Novo tópico em ${c.nome}`} onAdd={nome => db.topicos.add({ concursoId: concurso.id, materiaId: materia.id, paiId: c.id, nome })} /></div>
              </div>
            </div>
          ))}
          <Adicionar rotulo="Novo conteúdo" onAdd={nome => db.topicos.add({ concursoId: concurso.id, materiaId: materia.id, nome })} />
        </div>
      )}
    </li>
  )
}

export function Materias({ concurso, foco }: { concurso: Concurso; foco?: number }) {
  const materias = useLiveQuery(() => db.materias.where({ concursoId: concurso.id }).toArray(), [concurso.id]) ?? []
  return (
    <div className="space-y-4">
      <p className="text-sm text-suave">Cadastre as disciplinas do edital. Organize em conteúdos e tópicos. "Estudei hoje" agenda as revisões.</p>
      <Adicionar rotulo="Nova matéria" onAdd={nome => db.materias.add({ concursoId: concurso.id, nome })} />
      {materias.length === 0 && <p className={cartao + ' text-center text-suave'}>Adicione a primeira matéria do edital.</p>}
      <ul className="grid items-start gap-4 xl:grid-cols-2">
        {materias.map(m => <Cartao key={`${m.id}-${m.id === foco}`} materia={m} concurso={concurso} aberta={m.id === foco} />)}
      </ul>
    </div>
  )
}
