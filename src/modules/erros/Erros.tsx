import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Concurso, type Erro } from '../../db/db'
import { Icone, Ponto, botao, campo, cartao, confirmar, link } from '../../shared/ui'
import { SeletorConteudo, caminho, useConteudos } from '../materias/conteudos'
import { hoje } from '../ciclo/repo'

export type Rascunho = { materiaId: number; topicoId?: number; identificador: string; origem: string }
const motivos = ['Não sabia o conteúdo', 'Confundi conceitos', 'Esqueci', 'Falta de atenção', 'Interpretei errado', 'Chute']
const vazio = () => ({ id: 0, materiaId: 0, topicoId: 0 as number | undefined, identificador: '', enunciado: '', motivo: '', explicacao: '', revisao: '', origem: '' })
const area = campo + ' min-h-24 w-full'

const Rotulo = ({ nome, children }: { nome: string; children: React.ReactNode }) => (
  <label className="flex flex-col gap-1 text-sm font-medium">{nome}{children}</label>
)

export function Erros({ concurso, rascunho }: { concurso: Concurso; rascunho?: Rascunho }) {
  const materias = useLiveQuery(() => db.materias.where({ concursoId: concurso.id }).toArray(), [concurso.id]) ?? []
  const erros = useLiveQuery(() => db.erros.where({ concursoId: concurso.id }).reverse().sortBy('id'), [concurso.id]) ?? []
  const conteudos = useConteudos(concurso.id)
  const [f, setF] = useState(() => ({ ...vazio(), ...rascunho }))
  const [aberto, setAberto] = useState(!!rascunho)
  const [aviso, setAviso] = useState('')
  const [filtro, setFiltro] = useState(0)
  const [busca, setBusca] = useState('')
  const [expandido, setExpandido] = useState(0)
  const mudar = (parte: Partial<ReturnType<typeof vazio>>) => { setF(a => ({ ...a, ...parte })); setAviso('') }
  const fechar = () => { setF(vazio()); setAberto(false); setAviso('') }
  const nome = (id: number) => materias.find(m => m.id === id)?.nome ?? ''
  const visiveis = erros.filter(e => (!filtro || e.materiaId === filtro) &&
    `${e.identificador} ${e.enunciado} ${e.motivo} ${e.explicacao} ${e.revisao}`.toLowerCase().includes(busca.toLowerCase()))

  async function salvar(ev: React.FormEvent) {
    ev.preventDefault()
    if (![f.identificador, f.enunciado, f.motivo, f.explicacao, f.revisao].some(v => v.trim())) return setAviso('Preencha pelo menos um campo de texto.')
    const { id, ...dados } = f
    if (id) await db.erros.update(id, dados)
    else await db.erros.add({ ...dados, concursoId: concurso.id, criadoEm: hoje() })
    fechar()
  }

  return (
    <div className="space-y-4">
      {!aberto && <button className={botao} onClick={() => setAberto(true)}>Anotar um erro</button>}
      {aberto && (
        <form onSubmit={salvar} className={cartao + ' space-y-3'}>
          <h2 className="text-lg font-semibold">{f.id ? 'Editar erro' : 'Novo erro'}</h2>
          <p className="text-sm text-suave">Todos os campos são opcionais. Preencha o que for útil.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Rotulo nome="Identificador da questão"><input className={campo} value={f.identificador} onChange={e => mudar({ identificador: e.target.value })} placeholder="Q123, prova 2025" /></Rotulo>
            <Rotulo nome="Matéria">
              <select className={campo} value={f.materiaId || ''} onChange={e => mudar({ materiaId: Number(e.target.value), topicoId: 0 })}>
                <option value="">Sem matéria</option>
                {materias.map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}
              </select>
            </Rotulo>
          </div>
          <Rotulo nome="Conteúdo"><SeletorConteudo lista={conteudos} materiaId={f.materiaId} valor={f.topicoId} onChange={topicoId => mudar({ topicoId })} /></Rotulo>
          <Rotulo nome="Enunciado"><textarea className={area} value={f.enunciado} onChange={e => mudar({ enunciado: e.target.value })} placeholder="Cole ou resuma a questão" /></Rotulo>
          <Rotulo nome="Por que errei?"><input className={campo} list="motivos" value={f.motivo} onChange={e => mudar({ motivo: e.target.value })} placeholder="Escolha uma sugestão ou escreva" /></Rotulo>
          <datalist id="motivos">{motivos.map(m => <option key={m} value={m} />)}</datalist>
          <Rotulo nome="Explicação e como corrigir"><textarea className={area} value={f.explicacao} onChange={e => mudar({ explicacao: e.target.value })} placeholder="Qual é o raciocínio certo?" /></Rotulo>
          <Rotulo nome="O que revisar"><textarea className={area} value={f.revisao} onChange={e => mudar({ revisao: e.target.value })} placeholder="Artigo, regra ou tópico para rever" /></Rotulo>
          {aviso && <p role="alert" className="text-sm text-red-600">{aviso}</p>}
          <div className="flex gap-2"><button className={botao}>Salvar erro</button><button type="button" className={link} onClick={fechar}>Cancelar</button></div>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        <select className={campo} value={filtro} onChange={e => setFiltro(Number(e.target.value))} aria-label="Caderno">
          <option value={0}>Todos os cadernos ({erros.length})</option>
          {materias.map(m => <option key={m.id} value={m.id}>{m.nome} ({erros.filter(e => e.materiaId === m.id).length})</option>)}
        </select>
        <input className={campo} value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar no caderno" aria-label="Buscar no caderno" />
      </div>
      {visiveis.length === 0 && <p className="text-sm text-suave">{erros.length ? 'Nenhum erro encontrado com esse filtro.' : 'Os erros que você anotar aparecem aqui.'}</p>}
      {visiveis.length > 0 && (
        <>
          <p className="text-sm text-suave">Clique em uma linha para ver o texto completo.</p>
          <div className="overflow-x-auto rounded-2xl border border-borda bg-painel">
            <table className="w-full min-w-[60rem] border-collapse text-left text-sm">
              <thead className="bg-fundo">
                <tr>{['Identificador', 'Matéria', 'Enunciado', 'Motivo do erro', 'Explicação e como corrigir', 'O que revisar', 'Ações'].map(t =>
                  <th key={t} className="border border-borda px-3 py-2 font-semibold">{t}</th>)}</tr>
              </thead>
              <tbody>
                {visiveis.map((e: Erro) => {
                  const celula = 'border border-borda px-3 py-2 align-top'
                  const texto = (v: string) => <div className={'whitespace-pre-wrap break-words ' + (expandido === e.id ? '' : 'line-clamp-2')}>{v}</div>
                  return (
                    <tr key={e.id} className="cursor-pointer hover:bg-fundo" onClick={() => setExpandido(expandido === e.id ? 0 : e.id)}>
                      <td className={celula + ' font-medium'}>{e.identificador}</td>
                      <td className={celula}><span className="flex items-center gap-2"><Ponto id={e.materiaId} />{nome(e.materiaId)}</span><span className="text-xs text-suave">{caminho(conteudos, e.topicoId)}</span></td>
                      <td className={celula + ' w-1/4'}>{texto(e.enunciado)}</td>
                      <td className={celula}>{texto(e.motivo)}</td>
                      <td className={celula + ' w-1/4'}>{texto(e.explicacao)}</td>
                      <td className={celula}>{texto(e.revisao)}</td>
                      <td className={celula} onClick={ev => ev.stopPropagation()}>
                        <div className="flex">
                          <Icone nome="editar" rotulo="Editar" onClick={() => { setF({ ...e, topicoId: e.topicoId }); setAberto(true); window.scrollTo({ top: 0 }) }} />
                          <Icone nome="excluir" rotulo="Excluir" onClick={async () => { if (await confirmar('Excluir este erro?')) db.erros.delete(e.id) }} />
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
