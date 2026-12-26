import { useState } from 'react'
import { db } from '../../db/db'
import { botao, cartao, confirmar, link } from '../../shared/ui'

const CHAVE = 'ultimoBackup'

async function exportar() {
  const dados = Object.fromEntries(await Promise.all(db.tables.map(async t => [t.name, await t.toArray()])))
  const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'estudos', versao: db.verno, dados })], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `estudos-backup-${new Date().toLocaleDateString('sv')}.json`
  a.click()
  URL.revokeObjectURL(url)
  localStorage.setItem(CHAVE, String(Date.now()))
}

async function importar(arquivo: File) {
  const json = JSON.parse(await arquivo.text())
  if (json.app !== 'estudos' || json.versao > db.verno || !['concursos', 'materias', 'topicos'].every(n => Array.isArray(json.dados?.[n])))
    throw new Error('formato')
  if (!await confirmar('Importar substitui todos os dados atuais. Continuar?', 'Importar')) return false
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) { await t.clear(); await t.bulkAdd(json.dados[t.name] ?? []) }
  })
  return true
}

export function Backup() {
  const [ultimo, setUltimo] = useState(Number(localStorage.getItem(CHAVE) ?? 0))
  const [aviso, setAviso] = useState('')
  const atrasado = Date.now() - ultimo > 7 * 864e5
  return (
    <footer className={cartao + ' space-y-2 text-sm'}>
      {atrasado && <p className="font-medium text-amber-600">{ultimo ? 'Seu último backup tem mais de 7 dias.' : 'Você ainda não fez um backup.'}</p>}
      <div className="flex flex-wrap items-center gap-4">
        <button className={botao} onClick={async () => { await exportar(); setUltimo(Date.now()) }}>Exportar backup</button>
        <label className={link + ' cursor-pointer'}>Importar backup
          <input type="file" accept=".json" className="sr-only" onChange={async e => {
            const arquivo = e.target.files?.[0]
            e.target.value = ''
            if (!arquivo) return
            try { if (await importar(arquivo)) setAviso('Backup importado.') }
            catch { setAviso('Não foi possível importar. Escolha um backup gerado por este sistema.') }
          }} />
        </label>
        <span role="status">{aviso}</span>
      </div>
    </footer>
  )
}
