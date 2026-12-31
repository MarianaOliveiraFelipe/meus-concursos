import { useState } from 'react'
import { link } from './ui'

export function usePagina<T>(lista: T[], porPagina: number) {
  const [pagina, setPagina] = useState(1)
  const total = Math.max(1, Math.ceil(lista.length / porPagina))
  const atual = Math.min(pagina, total) // a lista pode encolher depois de concluir ou remover
  return {
    itens: lista.slice((atual - 1) * porPagina, atual * porPagina),
    barra: total > 1 && (
      <nav className="flex items-center justify-center gap-3 text-sm" aria-label="Paginação">
        <button className={link} disabled={atual === 1} onClick={() => setPagina(atual - 1)}>Anterior</button>
        <span>Página {atual} de {total}</span>
        <button className={link} disabled={atual === total} onClick={() => setPagina(atual + 1)}>Próxima</button>
      </nav>
    ),
  }
}
