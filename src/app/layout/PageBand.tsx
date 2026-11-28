/**
 * Faixa de título em degradê índigo → violeta, com o nome da tela centralizado (como no template).
 * Texto branco: contraste de 6,3:1 no índigo e 5,7:1 no violeta (ponto mais claro), AA em todo o degradê.
 */
export function PageBand({ title }: { title: string }) {
  return (
    <div className="bg-linear-to-r from-band-from to-band-to px-4 py-3">
      <h1 className="text-center text-xl font-bold tracking-wide text-white uppercase text-shadow-xs">
        {title}
      </h1>
    </div>
  )
}
