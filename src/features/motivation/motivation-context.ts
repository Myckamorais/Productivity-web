import { createContext } from 'react'

export interface MotivationApi {
  /**
   * Meta batida: abre a comemoração com o nome da meta e uma frase. Com as frases desligadas
   * (preferência do usuário), mostra só o aviso simples de sucesso.
   * Chame apenas DEPOIS de a API confirmar a mudança (regra da seção 5.2).
   */
  celebrateGoal: (goalTitle: string) => void
}

export const MotivationContext = createContext<MotivationApi | null>(null)
