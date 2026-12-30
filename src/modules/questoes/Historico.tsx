import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Concurso, type Materia, type Registro } from '../../db/db'
import { Icone, Ponto, campo, cartao, confirmar, link } from '../../shared/ui'
import type { Rascunho } from '../erros/Erros'
import { caminho, useConteudos } from '../materias/conteudos'
import { aproveitamento, situacao } from './calculo'
import { Grade } from './Grade'

const POR_PAGINA = 8
const data = (d: string) => d.split('-').reverse().join('/')

interface Props { concurso: Concurso; materias: Materia[]; registros: Registro[]; editar: (r: Registro) => void; anotar: (r: Rascunho) => void }

export function Historico({ concurso, materias, registros, editar, anotar }: Props) {
  const conteudos = useConteudos(concurso.id)
  const anotados = useLiveQuery(async () => new Set((await db.erros.where({ concursoId: concurso.id }).toArray()).map(e => e.origem)), [concurso.id])
  const [filtro, setFiltro] = useState({ materia: 0, conteudo: 0, topico: 0 })
  const [pagina, setPagina] = useState(1)
  const filtrar = (parte: Partial<typeof filtro>) => { setFiltro({ ...filtro, ...parte }); setPagina(1) }

  // Filtrar por um conteúdo inclui os tópicos dele.
  const ids = new Set(conteudos.filter(t => t.id === filtro.conteudo || t.paiId === filtro.conteudo).map(t => t.id))
  const lista = registros.filter(r => (!filtro.materia || r.materiaId === filtro.materia)
    && (!filtro.conteudo || ids.has(r.topicoId ?? 0)) && (!filtro.topico || r.topicoId === filtro.topico))
  const paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA))
  const atual = Math.min(pagina, paginas)
  const soma = (k: 'total' | 'certas' | 'erradas') => lista.reduce((s, r) => s + r[k], 0)

  const selecao = (rotulo: string, valor: number, todos: string, opcoes: { id: number; nome: string }[], onChange: (id: number) => void) => (
    <label className="flex min-w-48 flex-1 flex-col gap-1 text-sm font-medium">{rotulo}
      <select className={campo} value={valor} disabled={!opcoes.length} onChange={e => onChange(Number(e.target.value))}>
        <option value={0}>{todos}</option>{opcoes.map(o => <option key={o.id} value={o.id}>{o.nome}</option>)}
      </select>
    </label>
  )

  return (
    <div className="space-y-4">
      <section className={cartao + ' space-y-3'}>
        <div className="flex flex-wrap gap-3">
          {selecao('Matéria', filtro.materia, 'Todas', materias, materia => filtrar({ materia, conteudo: 0, topico: 0 }))}
          {selecao('Conteúdo', filtro.conteudo, 'Todos', conteudos.filter(t => t.materiaId === filtro.materia && !t.paiId), conteudo => filtrar({ conteudo, topico: 0 }))}
          {selecao('Tópico', filtro.topico, 'Todos', conteudos.filter(t => !!filtro.conteudo && t.paiId === filtro.conteudo), topico => filtrar({ topico }))}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="flex-1 text-suave">{lista.length} registros, {soma('total')} questões, aproveitamento: <b className="text-texto">{aproveitamento(soma('certas'), soma('erradas'))}</b></span>
          {filtro.materia > 0 && <button className={link} onClick={() => filtrar({ materia: 0, conteudo: 0, topico: 0 })}>Limpar filtros</button>}
        </div>
      </section>

      {lista.length === 0 && <p className="text-sm text-suave">{registros.length ? 'Nenhum registro com esses filtros.' : 'Seus registros salvos aparecem aqui.'}</p>}
      <ul className="space-y-2">
        {lista.slice((atual - 1) * POR_PAGINA, atual * POR_PAGINA).map(r => (
          <li key={r.id} className={cartao + ' space-y-2'}>
            <div className="flex items-center gap-2">
              <Ponto id={r.materiaId} />
              <span className="flex-1 font-semibold">{materias.find(m => m.id === r.materiaId)?.nome}</span>
              <span className="text-sm text-suave">{data(r.data)}</span>
              <Icone nome="editar" rotulo="Editar" onClick={() => editar(r)} />
              <Icone nome="excluir" rotulo="Excluir" onClick={async () => { if (await confirmar('Excluir este registro?')) db.registros.delete(r.id) }} />
            </div>
            <p className="text-sm text-suave">
              {[caminho(conteudos, r.topicoId), r.descricao].filter(Boolean).map(t => `${t}. `)}{r.certas} certas e {r.erradas} erradas de {r.total} ({aproveitamento(r.certas, r.erradas)})
              {r.penalidade && `. Nota líquida: ${r.certas - r.erradas}`}
            </p>
            {r.modo === 'questao' && <Grade respostas={r.respostas} gabarito={r.gabarito} />}
            <div className="flex flex-wrap gap-2">
              {[...r.respostas].map((resposta, i) => {
                if (situacao(resposta, r.gabarito[i]) !== 'errada') return null
                const origem = `${r.id}-${i}`
                return anotados?.has(origem)
                  ? <span key={i} className="self-center text-sm text-suave">Questão {i + 1} já está no caderno</span>
                  : <button key={i} className={link} onClick={() => anotar({ materiaId: r.materiaId, topicoId: r.topicoId, origem, identificador: `${r.descricao || data(r.data)}, questão ${i + 1}` })}>Anotar questão {i + 1} no caderno</button>
              })}
            </div>
          </li>
        ))}
      </ul>

      {paginas > 1 && (
        <nav className="flex items-center justify-center gap-3 text-sm" aria-label="Paginação">
          <button className={link} disabled={atual === 1} onClick={() => setPagina(atual - 1)}>Anterior</button>
          <span>Página {atual} de {paginas}</span>
          <button className={link} disabled={atual === paginas} onClick={() => setPagina(atual + 1)}>Próxima</button>
        </nav>
      )}
    </div>
  )
}
