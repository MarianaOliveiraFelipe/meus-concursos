import Dexie, { type EntityTable } from 'dexie'

export interface Concurso { id: number; nome: string; arquivado: boolean; cicloAtual?: number; intervalos?: number[]; limiteRevisoes?: number }
export interface Materia { id: number; concursoId: number; nome: string }
export interface Topico { id: number; concursoId: number; materiaId: number; nome: string; paiId?: number }

export interface Bloco { id: number; concursoId: number; materiaId: number; minutos: number; ordem: number; topicoId?: number }
export interface Tarefa { id: number; concursoId: number; data: string; texto: string; feita: number; materiaId?: number; minutos?: number }

export interface Registro { topicoId?: number; id: number; concursoId: number; materiaId: number; data: string; modo: 'total' | 'questao'; descricao: string; penalidade: boolean; total: number; certas: number; erradas: number; respostas: string; gabarito: string }

export interface Erro { topicoId?: number; id: number; concursoId: number; materiaId: number; identificador: string; enunciado: string; motivo: string; explicacao: string; revisao: string; origem: string; criadoEm: string }

export interface Revisao { id: number; concursoId: number; tipo: 'topico' | 'materia' | 'erro'; alvoId: number; etapa: number; data: string; feitaEm: string }

export const db = new Dexie('estudos') as Dexie & {
  concursos: EntityTable<Concurso, 'id'>
  materias: EntityTable<Materia, 'id'>
  topicos: EntityTable<Topico, 'id'>
  ciclo: EntityTable<Bloco, 'id'>
  registros: EntityTable<Registro, 'id'>
  erros: EntityTable<Erro, 'id'>
  revisoes: EntityTable<Revisao, 'id'>
  tarefas: EntityTable<Tarefa, 'id'>
}
// Para as próximas fases: adicione db.version(2), sem alterar a versão 1.
db.version(1).stores({
  concursos: '++id',
  materias: '++id, concursoId',
  topicos: '++id, concursoId, materiaId',
})
db.version(2).stores({ ciclo: '++id, concursoId, materiaId', tarefas: '++id, concursoId' })
db.version(3).stores({ registros: '++id, concursoId, materiaId' })
db.version(4).stores({ erros: '++id, concursoId, materiaId' })
db.version(5).stores({ revisoes: '++id, concursoId' })
