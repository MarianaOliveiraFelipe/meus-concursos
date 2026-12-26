import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Concurso, type Registro } from '../../db/db'
import { Icone, Ponto, botao, campo, cartao, confirmar, link } from '../../shared/ui'
import type { Rascunho } from '../erros/Erros'
import { SeletorConteudo, caminho, useConteudos } from '../materias/conteudos'
import { hoje } from '../ciclo/repo'
import { aproveitamento, corrigir, limparGabarito, limparRespostas, situacao } from './calculo'

const vazio = () => ({ id: 0, materiaId: 0, topicoId: 0, data: hoje(), modo: 'total' as Registro['modo'], descricao: '', penalidade: false, feitas: '', certas: '', respostas: '', gabarito: '' })
const tons = { certa: 'bg-emerald-600 text-white', errada: 'bg-red-600 text-white', branca: 'border border-borda text-suave', pendente: 'border border-acento text-acento' }
const data = (d: string) => d.split('-').reverse().join('/')

const Grade = ({ respostas, gabarito }: { respostas: string; gabarito: string }) => (
  <div className="flex flex-wrap gap-1.5">
    {[...respostas].map((r, i) => {
      const s = situacao(r, gabarito[i])
      return (
        <span key={i} title={`Questão ${i + 1}: ${s}`} className={'flex w-11 flex-col items-center rounded-lg py-1 ' + tons[s]}>
          <span className="text-[10px] opacity-80">{i + 1}</span>
          <span className="text-sm font-bold">{r === '-' ? '–' : r}</span>
          <span className="h-4 text-[10px]">{s === 'errada' ? `era ${gabarito[i]}` : ''}</span>
        </span>
      )
    })}
  </div>
)

const Legenda = () => (
  <div className="flex flex-wrap gap-3 text-xs text-suave">
    {([['certa', 'Certa'], ['errada', 'Errada'], ['branca', 'Em branco'], ['pendente', 'Sem gabarito']] as const).map(([s, nome]) => (
      <span key={s} className="flex items-center gap-1.5"><span className={'size-3 rounded ' + tons[s]} />{nome}</span>
    ))}
  </div>
)

const Passo = ({ n, titulo, ajuda, children }: { n: number; titulo: string; ajuda: string; children: React.ReactNode }) => (
  <fieldset className="space-y-2 border-t border-borda pt-4">
    <legend className="sr-only">{titulo}</legend>
    <p className="flex items-center gap-2 font-semibold"><span className="grid size-6 place-items-center rounded-full bg-acento text-xs text-white">{n}</span>{titulo}</p>
    <p className="text-sm text-suave">{ajuda}</p>
    {children}
  </fieldset>
)

const Campo = ({ rotulo, children }: { rotulo: string; children: React.ReactNode }) => (
  <label className="flex min-w-40 flex-1 flex-col gap-1 text-sm font-medium">{rotulo}{children}</label>
)

export function Questoes({ concurso, anotar }: { concurso: Concurso; anotar: (r: Rascunho) => void }) {
  const anotados = useLiveQuery(async () => new Set((await db.erros.where({ concursoId: concurso.id }).toArray()).map(e => e.origem)), [concurso.id])
  const materias = useLiveQuery(() => db.materias.where({ concursoId: concurso.id }).toArray(), [concurso.id]) ?? []
  const registros = useLiveQuery(async () =>
    (await db.registros.where({ concursoId: concurso.id }).toArray()).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id), [concurso.id]) ?? []
  const [f, setF] = useState(vazio)
  const conteudos = useConteudos(concurso.id)
  const [erro, setErro] = useState('')
  const mudar = (parte: Partial<ReturnType<typeof vazio>>) => { setF(atual => ({ ...atual, ...parte })); setErro('') }

  const deHoje = registros.filter(r => r.data === hoje())
  const soma = (k: 'total' | 'certas' | 'erradas') => deHoje.reduce((s, r) => s + r[k], 0)

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    const porQuestao = f.modo === 'questao'
    const total = Number(f.feitas), certas = Number(f.certas)
    if (!f.materiaId) return setErro('Escolha a matéria.')
    if (porQuestao && !f.respostas) return setErro('Digite suas respostas.')
    if (porQuestao && f.gabarito.length > f.respostas.length) return setErro('O gabarito tem mais letras que as respostas.')
    if (!porQuestao && !(Number.isInteger(total) && total > 0 && f.certas !== '' && Number.isInteger(certas) && certas >= 0 && certas <= total))
      return setErro('Informe as questões feitas e quantas acertou (no máximo o total).')
    const numeros = porQuestao ? corrigir(f.respostas, f.gabarito) : { total, certas, erradas: total - certas }
    const registro = {
      concursoId: concurso.id, materiaId: f.materiaId, topicoId: f.topicoId, data: f.data || hoje(), modo: f.modo, descricao: f.descricao.trim(),
      penalidade: f.penalidade, respostas: porQuestao ? f.respostas : '', gabarito: porQuestao ? f.gabarito : '', ...numeros,
    }
    if (f.id) await db.registros.update(f.id, registro)
    else await db.registros.add(registro)
    setF({ ...vazio(), materiaId: f.materiaId, modo: f.modo, penalidade: f.penalidade })
  }

  const editar = (r: Registro) => {
    setF({ ...r, topicoId: r.topicoId ?? 0, feitas: String(r.total), certas: String(r.certas) })
    setErro('')
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        {[['Feitas hoje', soma('total')], ['Acertos', soma('certas')], ['Aproveitamento', aproveitamento(soma('certas'), soma('erradas'))]].map(([rotulo, valor]) => (
          <div key={rotulo} className={cartao}><p className="text-sm text-suave">{rotulo}</p><p className="text-2xl font-extrabold">{valor}</p></div>
        ))}
      </div>

      <form onSubmit={salvar} className={cartao + ' space-y-4'}>
        <h2 className="text-lg font-semibold">{f.id ? 'Editar registro' : 'Registrar questões'}</h2>

        <Passo n={1} titulo="Sobre o que foram as questões?" ajuda="Escolha a matéria e o dia. A fonte ajuda a lembrar de onde vieram.">
          <div className="flex flex-wrap gap-3">
            <Campo rotulo="Matéria">
              <select className={campo} value={f.materiaId || ''} onChange={e => mudar({ materiaId: Number(e.target.value), topicoId: 0 })}>
                <option value="" disabled>{materias.length ? 'Selecione' : 'Cadastre matérias primeiro'}</option>
                {materias.map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}
              </select>
            </Campo>
            <Campo rotulo="Conteúdo"><SeletorConteudo lista={conteudos} materiaId={f.materiaId} valor={f.topicoId} onChange={topicoId => mudar({ topicoId })} /></Campo>
            <Campo rotulo="Data"><input type="date" className={campo} value={f.data} onChange={e => mudar({ data: e.target.value })} /></Campo>
            <Campo rotulo="Fonte ou assunto (opcional)"><input className={campo} value={f.descricao} onChange={e => mudar({ descricao: e.target.value })} placeholder="Prova 2025, crase" /></Campo>
          </div>
        </Passo>

        <Passo n={2} titulo="Como você quer anotar?" ajuda={f.modo === 'total' ? 'Rápido: só os números do bloco de questões.' : 'Detalhado: cada letra digitada vale uma questão, na ordem.'}>
          <div className="flex flex-wrap gap-2">
            {(['total', 'questao'] as const).map(m => (
              <button type="button" key={m} aria-pressed={f.modo === m} onClick={() => mudar({ modo: m })}
                className={link + ' aria-pressed:border-acento aria-pressed:bg-acento/12 aria-pressed:text-acento'}>{m === 'total' ? 'Só o total' : 'Questão por questão'}</button>
            ))}
          </div>
          {f.modo === 'total' ? (
            <div className="flex flex-wrap gap-3">
              <Campo rotulo="Quantas você fez?"><input type="number" min="1" className={campo} value={f.feitas} onChange={e => mudar({ feitas: e.target.value })} placeholder="30" /></Campo>
              <Campo rotulo="Quantas acertou?"><input type="number" min="0" className={campo} value={f.certas} onChange={e => mudar({ certas: e.target.value })} placeholder="22" /></Campo>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="rounded-xl bg-fundo p-3 text-sm">Exemplo: digitar <b>AC-E</b> significa 1 = A, 2 = C, 3 = em branco e 4 = E. Em provas de certo ou errado, use <b>C</b> e <b>E</b>.</p>
              <Campo rotulo={`Suas respostas (${f.respostas.length} questões)`}><input className={campo + ' tracking-widest'} value={f.respostas} onChange={e => mudar({ respostas: limparRespostas(e.target.value) })} placeholder="ABDCE" /></Campo>
              <Campo rotulo={`Gabarito oficial (${f.gabarito.length} de ${f.respostas.length})`}><input className={campo + ' tracking-widest'} value={f.gabarito} onChange={e => mudar({ gabarito: limparGabarito(e.target.value) })} placeholder="Pode deixar para depois. X = anulada" /></Campo>
              {f.respostas && <><Grade respostas={f.respostas} gabarito={f.gabarito} /><Legenda /></>}
            </div>
          )}
        </Passo>

        <Passo n={3} titulo="Confira e salve" ajuda="Marque a opção abaixo só se a banca descontar um ponto certo a cada erro.">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-acento" checked={f.penalidade} onChange={e => mudar({ penalidade: e.target.checked })} />Errada anula uma certa (estilo Cebraspe)</label>
          {f.modo === 'questao' && f.respostas && (() => {
            const c = corrigir(f.respostas, f.gabarito)
            return <p className="text-sm font-medium">{c.certas} certas, {c.erradas} erradas, {c.total - c.certas - c.erradas} em branco ou sem gabarito</p>
          })()}
          {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}
          <div className="flex gap-2">
            <button className={botao}>{f.id ? 'Salvar alterações' : 'Salvar registro'}</button>
            {f.id > 0 && <button type="button" className={link} onClick={() => { setF(vazio()); setErro('') }}>Cancelar</button>}
          </div>
        </Passo>
      </form>

      <h2 className="text-lg font-semibold">Histórico</h2>
      {registros.length === 0 && <p className="text-sm text-suave">Seus registros salvos aparecem aqui.</p>}
      <ul className="space-y-2">
        {registros.map(r => (
          <li key={r.id} className={cartao + ' space-y-2'}>
            <div className="flex items-center gap-2">
              <Ponto id={r.materiaId} />
              <span className="flex-1 font-semibold">{materias.find(m => m.id === r.materiaId)?.nome}</span>
              <span className="text-sm text-suave">{data(r.data)}</span>
              <Icone nome="editar" rotulo="Editar" onClick={() => editar(r)} />
              <Icone nome="excluir" rotulo="Excluir" onClick={async () => { if (await confirmar('Excluir este registro?')) db.registros.delete(r.id) }} />
            </div>
            <p className="text-sm text-suave">
              {caminho(conteudos, r.topicoId) && `${caminho(conteudos, r.topicoId)}. `}{r.descricao && `${r.descricao}. `}{r.certas} certas e {r.erradas} erradas de {r.total} ({aproveitamento(r.certas, r.erradas)})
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
    </div>
  )
}
