import { PHRASES, type PhraseKind } from './phrases'

/**
 * Sorteia frases sem repetir a última do mesmo tipo (regra da seção 5.2).
 * É uma "fábrica" que recebe o gerador de números aleatórios: no app usa Math.random; nos testes dá
 * para passar um gerador previsível (como injetar um Clock fixo no Spring para testar datas).
 */
export function createPhrasePicker(random: () => number = Math.random) {
  const last = new Map<PhraseKind, string>()

  return function pick(kind: PhraseKind): string {
    const all = PHRASES[kind]
    const previous = last.get(kind)
    // Remove a última frase sorteada (se houver mais de uma opção) e sorteia entre as restantes.
    const options = all.length > 1 ? all.filter((phrase) => phrase !== previous) : all
    const index = Math.min(Math.floor(random() * options.length), options.length - 1)
    const phrase = options[index] ?? all[0] ?? ''
    last.set(kind, phrase)
    return phrase
  }
}

/** Sorteador usado pelo app (guarda a última frase de cada tipo enquanto a página está aberta). */
export const pickPhrase = createPhrasePicker()
