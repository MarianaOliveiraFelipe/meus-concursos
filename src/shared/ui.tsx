import { useState } from 'react'

export const botao = 'rounded-xl bg-acento px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-acento/30 hover:brightness-110'
export const link = 'rounded-xl border border-borda px-4 py-2 text-sm font-medium hover:border-acento hover:text-acento'
export const campo = 'min-w-0 flex-1 rounded-xl border border-borda bg-painel px-4 py-2.5 text-sm focus:border-acento'
export const cartao = 'rounded-2xl border border-borda bg-painel p-5 shadow-sm shadow-black/5'
export const cor = (id: number) => `hsl(${(id * 67) % 360} 60% 52%)`

export const Ponto = ({ id }: { id: number }) => <span className="size-3 shrink-0 rounded-full" style={{ background: cor(id) }} />

const icones = {
  editar: 'M4 20h4L19 9l-4-4L4 16v4z',
  excluir: 'M5 7h14M9 7V4h6v3m-8 0 1 13h8l1-13',
  subir: 'm6 15 6-6 6 6',
  descer: 'm6 9 6 6 6-6',
  iniciar: 'm8 5 11 7-11 7V5z',
}

export function Icone({ nome, rotulo, ...props }: { nome: keyof typeof icones; rotulo: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" title={rotulo} aria-label={rotulo} className="rounded-md p-1.5 text-suave hover:bg-fundo hover:text-acento" {...props}>
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={icones[nome]} /></svg>
    </button>
  )
}

/** Janela própria. Com `valor`, pede um texto; sem ele, só confirma. */
function janela(titulo: string, acao: string, valor?: string) {
  return new Promise<string | null>(resolve => {
    const d = document.createElement('dialog')
    d.className = 'm-auto w-[min(24rem,90vw)] rounded-xl border border-borda bg-painel p-5 text-texto backdrop:bg-black/50'
    d.innerHTML = `<form method="dialog" class="space-y-4"><p class="font-semibold"></p>
      <input aria-label="Texto" class="w-full rounded-lg border border-borda bg-fundo px-3 py-2">
      <div class="flex flex-row-reverse gap-2"><button value="ok" class="${botao}"></button><button value="" formnovalidate class="${link}">Cancelar</button></div></form>`
    const input = d.querySelector('input')!
    d.querySelector('p')!.textContent = titulo
    d.querySelector('button')!.textContent = acao
    if (valor === undefined) input.remove()
    else input.value = valor
    d.onclose = () => { d.remove(); resolve(d.returnValue === 'ok' ? input.value.trim() : null) }
    document.body.append(d)
    d.showModal()
  })
}
export const pedir = (titulo: string, valor: string) => janela(titulo, 'Salvar', valor)
export const confirmar = async (titulo: string, acao = 'Excluir') => (await janela(titulo, acao)) !== null

export function Adicionar({ rotulo, onAdd }: { rotulo: string; onAdd: (nome: string) => unknown }) {
  const [nome, setNome] = useState('')
  return (
    <form className="flex gap-2" onSubmit={async e => {
      e.preventDefault()
      if (!nome.trim()) return
      await onAdd(nome.trim())
      setNome('')
    }}>
      <input className={campo} value={nome} onChange={e => setNome(e.target.value)} placeholder={rotulo} aria-label={rotulo} />
      <button className={botao}>Adicionar</button>
    </form>
  )
}
