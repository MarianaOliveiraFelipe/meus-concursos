import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { criarConcurso } from '../modules/concursos/repo'
import { Ajustes, Arquivados } from '../modules/concursos/Ajustes'
import { Materias } from '../modules/materias/Materias'
import { Hoje } from '../modules/hoje/Hoje'
import { Ciclo } from '../modules/ciclo/Ciclo'
import { Questoes } from '../modules/questoes/Questoes'
import { Erros } from '../modules/erros/Erros'
import { Revisoes } from '../modules/revisoes/Revisoes'
import { Dashboard } from '../modules/dashboard/Dashboard'
import { Backup } from '../modules/backup/Backup'
import { Menu, type Tela } from './Menu'
import { Adicionar } from '../shared/ui'


export function App() {
  const concursos = useLiveQuery(() => db.concursos.toArray())
  const [escolhido, setEscolhido] = useState(Number(localStorage.getItem('concurso') ?? 0))
  const [tela, setTela] = useState<Tela>({ aba: 'Dashboard' })
  const [menu, setMenu] = useState(localStorage.getItem('menu') !== '0')
  if (!concursos) return null
  const ativos = concursos.filter(c => !c.arquivado)
  const atual = ativos.find(c => c.id === escolhido) ?? ativos[0]
  const escolher = (id: number) => { setEscolhido(id); localStorage.setItem('concurso', String(id)) }
  const criar = async (nome: string) => escolher((await criarConcurso(nome))!)

  if (!atual) return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-16">
      <h1 className="text-3xl font-extrabold">Qual concurso você vai estudar?</h1>
      <Adicionar rotulo="Nome do concurso" onAdd={criar} />
      <Arquivados concursos={concursos} />
      <Backup />
    </main>
  )

  const ir = (id: number, nova: Tela) => { escolher(id); setTela(nova) }
  const mostrar = (v: boolean) => { setMenu(v); localStorage.setItem('menu', v ? '1' : '0') }
  const { aba } = tela

  return (
    <div className="min-h-screen md:flex">
      <Menu recolhido={!menu} abrir={() => mostrar(true)} ativos={ativos} atual={atual} tela={tela} ir={ir} fechar={() => mostrar(false)}
        criar={async nome => { await criar(nome); setTela({ aba: 'Meu dia' }) }} />
      <main className="min-w-0 flex-1 space-y-5 p-5 md:px-10 md:py-8">
        <div>
          <p className="text-sm font-medium text-suave">{atual.nome}, {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="text-2xl font-bold">{aba}</h1>
        </div>
        {aba === 'Dashboard' && <Dashboard key={atual.id} concurso={atual} ir={aba => setTela({ aba })} />}
        {aba === 'Meu dia' && <Hoje key={atual.id} concurso={atual} />}
        {aba === 'Ciclo' && <Ciclo key={atual.id} concurso={atual} />}
        {aba === 'Questões' && <Questoes key={atual.id} concurso={atual} anotar={rascunho => setTela({ aba: 'Caderno de erros', rascunho })} />}
        {aba === 'Caderno de erros' && <Erros key={`${atual.id}-${tela.rascunho?.origem}`} concurso={atual} rascunho={tela.rascunho} />}
        {aba === 'Revisões' && <Revisoes key={atual.id} concurso={atual} />}
        {aba === 'Matérias' && <Materias key={atual.id} concurso={atual} foco={tela.materiaId} />}
        {aba === 'Ajustes' && <Ajustes key={atual.id} atual={atual} concursos={concursos} />}
      </main>
    </div>
  )
}
