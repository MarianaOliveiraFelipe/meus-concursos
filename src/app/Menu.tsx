import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Concurso } from '../db/db'
import type { Rascunho } from '../modules/erros/Erros'
import { Adicionar, Ponto, cor } from '../shared/ui'

export type Tela = { aba: string; materiaId?: number; rascunho?: Rascunho }
const item = 'flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-fundo aria-[current=true]:bg-acento aria-[current=true]:text-white'
const Seta = ({ aberta }: { aberta: boolean }) => <span aria-hidden className={'inline-block w-3 text-lg leading-none text-suave transition-transform ' + (aberta ? 'rotate-90' : '')}>›</span>

const grupos = [
  { titulo: 'Visão geral', itens: [
    { aba: 'Dashboard', dica: 'Resumo do concurso', d: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z' },
  ] },
  { titulo: 'Estudar', itens: [
    { aba: 'Meu dia', dica: 'O que fazer agora', d: 'M12 3v2m0 14v2M3 12h2m14 0h2M8 12a4 4 0 1 0 8 0 4 4 0 0 0-8 0' },
    { aba: 'Ciclo', dica: 'Ordem das matérias', d: 'M20 11a8 8 0 0 0-14-4L4 9m0-5v5h5M4 13a8 8 0 0 0 14 4l2-2m0 5v-5h-5' },
    { aba: 'Revisões', dica: 'O que revisar e quando', d: 'M5 5h14v15H5zM5 10h14M9 3v4m6-4v4' },
  ] },
  { titulo: 'Praticar', itens: [
    { aba: 'Questões', dica: 'Registrar e corrigir', d: 'm4 7 2 2 3-4M4 17l2 2 3-4M13 7h7M13 17h7' },
    { aba: 'Caderno de erros', dica: 'Aprender com as falhas', d: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM9 9h6M9 13h4' },
  ] },
  { titulo: 'Organizar', itens: [
    { aba: 'Matérias', dica: 'Disciplinas e tópicos', d: 'M3 6h7l2 2h9v11H3z' },
    { aba: 'Ajustes', dica: 'Concurso e backup', d: 'M4 7h10m4 0h2M4 17h2m4 0h10M14 4v6M10 14v6' },
  ] },
]

interface Props { ativos: Concurso[]; atual: Concurso; tela: Tela; ir: (concursoId: number, tela: Tela) => void; recolhido: boolean; abrir: () => void; fechar: () => void; criar: (nome: string) => unknown }

export function Menu({ ativos, atual, tela, ir, recolhido, abrir, fechar, criar }: Props) {
  const [abertos, setAbertos] = useState<Record<string, boolean>>({})
  const materias = useLiveQuery(() => db.materias.toArray()) ?? []
  const erros = useLiveQuery(() => db.erros.toArray()) ?? []
  const aberto = (chave: string, padrao: boolean) => abertos[chave] ?? padrao
  const alternar = (chave: string, padrao: boolean) => setAbertos({ ...abertos, [chave]: !aberto(chave, padrao) })
  const ativo = (c: Concurso, aba: string, materiaId?: number) => c.id === atual.id && tela.aba === aba && tela.materiaId === materiaId

  const icone = 'grid size-10 shrink-0 place-items-center rounded-xl hover:bg-fundo aria-[current=true]:bg-acento aria-[current=true]:text-white'

  if (recolhido) return (
    <aside className="flex items-center gap-1 overflow-x-auto border-b border-borda bg-painel p-2 md:sticky md:top-0 md:h-screen md:w-16 md:shrink-0 md:flex-col md:overflow-x-hidden md:overflow-y-auto md:border-r md:border-b-0">
      <button className={icone} onClick={abrir} aria-label="Expandir menu" title="Expandir menu">»</button>
      {ativos.map(c => (
        <button key={c.id} className={'size-8 shrink-0 rounded-lg text-sm font-bold text-white ' + (c.id === atual.id ? 'ring-2 ring-texto' : 'opacity-50')}
          style={{ background: cor(c.id) }} title={c.nome} aria-label={c.nome} onClick={() => ir(c.id, { aba: tela.aba })}>{c.nome[0].toUpperCase()}</button>
      ))}
      <span className="mx-1 h-6 border-l border-borda md:my-1 md:h-0 md:w-8 md:border-t md:border-l-0" />
      {grupos.flatMap(g => g.itens).map(({ aba, d }) => (
        <button key={aba} className={icone} title={aba} aria-label={aba} aria-current={tela.aba === aba} onClick={() => ir(atual.id, { aba })}>
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
        </button>
      ))}
    </aside>
  )

  return (
    <aside className="space-y-3 border-b border-borda bg-painel p-3 md:sticky md:top-0 md:h-screen md:w-72 md:shrink-0 md:overflow-y-auto md:border-r md:border-b-0">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-suave">Concursos</span>
        <button className="rounded-md px-2 py-1 text-suave hover:bg-fundo" onClick={fechar} aria-label="Fechar menu" title="Fechar menu">«</button>
      </div>
      <ul className="space-y-1">
        {ativos.map(c => {
          const exp = aberto(`c${c.id}`, c.id === atual.id)
          const expM = aberto(`m${c.id}`, false)
          return (
            <li key={c.id}>
              <button className={item + ' border border-borda font-bold'} aria-expanded={exp} onClick={() => alternar(`c${c.id}`, c.id === atual.id)}>
                <Seta aberta={exp} /><span className="size-5 shrink-0 rounded text-center text-xs leading-5 text-white" style={{ background: cor(c.id) }}>{c.nome[0].toUpperCase()}</span>
                <span className="truncate">{c.nome}</span>
              </button>
              {exp && <div className="mt-1 ml-2 space-y-3 border-l-2 pl-2" style={{ borderColor: cor(c.id) }}>
                {grupos.map(g => (
                  <div key={g.titulo}>
                    <p className="px-2.5 pb-1 text-xs font-semibold text-suave">{g.titulo}</p>
                    {g.itens.map(({ aba, dica, d }) => {
                      const doConcurso = materias.filter(m => m.concursoId === c.id)
                      const total = aba === 'Matérias' ? doConcurso.length : aba === 'Caderno de erros' ? erros.filter(e => e.concursoId === c.id).length : 0
                      return (
                        <div key={aba}>
                          <div className="flex items-center">
                            <button className={item} aria-current={ativo(c, aba)} onClick={() => ir(c.id, { aba })}>
                              <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
                              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{aba}</span><span className="block text-xs opacity-70">{dica}</span></span>
                              {total > 0 && <span className="rounded-full border border-current px-2 text-xs opacity-70">{total}</span>}
                            </button>
                            {aba === 'Matérias' && total > 0 && <button className="p-2" aria-label="Mostrar matérias" aria-expanded={expM} onClick={() => alternar(`m${c.id}`, false)}><Seta aberta={expM} /></button>}
                          </div>
                          {aba === 'Matérias' && expM && <div className="ml-5 border-l border-borda pl-2">
                            {doConcurso.map(m => (
                              <button key={m.id} className={item + ' text-sm'} aria-current={ativo(c, 'Matérias', m.id)} onClick={() => ir(c.id, { aba: 'Matérias', materiaId: m.id })}>
                                <Ponto id={m.id} /><span className="truncate">{m.nome}</span></button>
                            ))}
                          </div>}
                        </div>
                      )
                    })}
                  </div>
                ))}
              </div>}
            </li>
          )
        })}
      </ul>
      <Adicionar rotulo="Novo concurso" onAdd={criar} />
    </aside>
  )
}
