import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Concurso, type Registro } from '../../db/db'
import { botao, campo, cartao, link } from '../../shared/ui'
import type { Rascunho } from '../erros/Erros'
import { useConteudos } from '../materias/conteudos'
import { hoje } from '../ciclo/repo'
import { Grade, tons } from './Grade'
import { Historico } from './Historico'
import { aproveitamento, corrigir, limparGabarito, limparRespostas } from './calculo'

const vazio = () => ({ id: 0, materiaId: 0, topicoId: 0, data: hoje(), modo: 'total' as Registro['modo'], descricao: '', penalidade: false, feitas: '', certas: '', respostas: '', gabarito: '' })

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
  const materias = useLiveQuery(() => db.materias.where({ concursoId: concurso.id }).toArray(), [concurso.id]) ?? []
  const registros = useLiveQuery(async () =>
    (await db.registros.where({ concursoId: concurso.id }).toArray()).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id), [concurso.id]) ?? []
  const [f, setF] = useState(vazio)
  const conteudos = useConteudos(concurso.id)
  const [erro, setErro] = useState('')
  const [aba, setAba] = useState<'registrar' | 'historico'>('registrar')
  const [salvo, setSalvo] = useState(false)
  const mudar = (parte: Partial<ReturnType<typeof vazio>>) => { setF(atual => ({ ...atual, ...parte })); setErro(''); setSalvo(false) }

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
    setSalvo(true)
    setF({ ...vazio(), materiaId: f.materiaId, modo: f.modo, penalidade: f.penalidade })
  }

  const editar = (r: Registro) => {
    setF({ ...r, topicoId: r.topicoId ?? 0, feitas: String(r.total), certas: String(r.certas) })
    setErro('')
    setAba('registrar')
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        {[['Feitas hoje', soma('total')], ['Acertos', soma('certas')], ['Aproveitamento', aproveitamento(soma('certas'), soma('erradas'))]].map(([rotulo, valor]) => (
          <div key={rotulo} className={cartao}><p className="text-sm text-suave">{rotulo}</p><p className="text-2xl font-extrabold">{valor}</p></div>
        ))}
      </div>

      <nav className="grid grid-cols-2 gap-1 rounded-2xl border border-borda bg-painel p-1.5" aria-label="Menu de questões">
        {([['registrar', 'Registrar', 'Anotar questões feitas'], ['historico', `Histórico (${registros.length})`, 'Consultar e filtrar']] as const).map(([v, t, dica]) => (
          <button key={v} aria-current={aba === v} onClick={() => setAba(v)} className="rounded-xl px-2 py-2.5 text-center hover:bg-fundo aria-[current=true]:bg-acento aria-[current=true]:text-white">
            <span className="block text-sm font-bold">{t}</span>
            <span className="hidden text-xs opacity-70 sm:block">{dica}</span>
          </button>
        ))}
      </nav>

      {aba === 'registrar' && <>
      {salvo && <p role="status" className="text-sm font-semibold text-acento">Registro salvo. Veja no Histórico.</p>}
      <form onSubmit={salvar} className={cartao + ' space-y-4'}>
        <h2 className="text-lg font-semibold">{f.id ? 'Editar registro' : 'Registrar questões'}</h2>

        <Passo n={1} titulo="Sobre o que foram as questões?" ajuda="Escolha a matéria e o dia. Conteúdo e tópico são opcionais.">
          <div className="flex flex-wrap gap-3">
            <Campo rotulo="Matéria">
              <select className={campo} value={f.materiaId || ''} onChange={e => mudar({ materiaId: Number(e.target.value), topicoId: 0 })}>
                <option value="" disabled>{materias.length ? 'Selecione' : 'Cadastre matérias primeiro'}</option>
                {materias.map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}
              </select>
            </Campo>
            {(() => {
              // topicoId guarda o conteúdo ou, se escolhido, o tópico dentro dele.
              const escolhido = conteudos.find(t => t.id === f.topicoId)
              const conteudoId = escolhido?.paiId ?? escolhido?.id ?? 0
              const doConteudo = conteudos.filter(t => t.materiaId === f.materiaId && !t.paiId)
              const topicos = conteudos.filter(t => !!conteudoId && t.paiId === conteudoId)
              return <>
                <Campo rotulo="Conteúdo (opcional)">
                  <select className={campo} value={conteudoId} disabled={!doConteudo.length} onChange={e => mudar({ topicoId: Number(e.target.value) })}>
                    <option value={0}>{doConteudo.length ? 'Nenhum' : 'Sem conteúdos'}</option>
                    {doConteudo.map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}
                  </select>
                </Campo>
                <Campo rotulo="Tópico (opcional)">
                  <select className={campo} value={escolhido?.paiId ? escolhido.id : 0} disabled={!topicos.length} onChange={e => mudar({ topicoId: Number(e.target.value) || conteudoId })}>
                    <option value={0}>{!conteudoId ? 'Escolha o conteúdo' : topicos.length ? 'Todos' : 'Sem tópicos'}</option>
                    {topicos.map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}
                  </select>
                </Campo>
              </>
            })()}
            <Campo rotulo="Data"><input type="date" className={campo} value={f.data} onChange={e => mudar({ data: e.target.value })} /></Campo>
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

      </>}

      {aba === 'historico' && <Historico concurso={concurso} materias={materias} registros={registros} editar={editar} anotar={anotar} />}
    </div>
  )
}
