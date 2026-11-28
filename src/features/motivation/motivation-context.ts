import { createContext } from 'react'

/**
 * Serviço de motivação. Todas as funções devem ser chamadas só DEPOIS de a API confirmar a conclusão
 * (regra da seção 5.2). Com as frases desligadas (preferência do usuário), mostram o aviso simples.
 */
export interface MotivationApi {
  /** Meta batida: comemoração com o nome da meta e uma frase. */
  celebrateGoal: (goalTitle: string) => void
  /** Tarefa concluída: aviso de sucesso com uma frase ("✅ Estudar concluída. Um passo de cada vez…"). */
  announceTaskCompleted: (taskTitle: string) => void
  /**
   * Tarefa concluída pelo "Finalizar" do cronômetro: a frase traz o tempo investido
   * ("✅ Estudar concluída. Foram 45min de foco. Isso é constância!").
   */
  announceFocusFinished: (taskTitle: string, focusSeconds: number) => void
}

export const MotivationContext = createContext<MotivationApi | null>(null)
