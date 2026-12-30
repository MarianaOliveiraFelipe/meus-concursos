import { situacao } from './calculo'

export const tons = { certa: 'bg-emerald-600 text-white', errada: 'bg-red-600 text-white', branca: 'border border-borda text-suave', pendente: 'border border-acento text-acento' }

export const Grade = ({ respostas, gabarito }: { respostas: string; gabarito: string }) => (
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

