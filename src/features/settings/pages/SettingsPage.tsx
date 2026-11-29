import { GeneralSettingsCard } from '../components/GeneralSettingsCard'
import { MotivationCard } from '../components/MotivationCard'
import { TelegramCard } from '../components/TelegramCard'

/**
 * Tela de Configurações: fuso e meta de foco (PUT /users/me/settings), vínculo com o Telegram e a
 * preferência de frases de motivação. Cada cartão cuida do próprio carregamento e dos próprios erros,
 * então um deles falhar não derruba os outros.
 *
 * Layout: uma coluna no celular e no tablet; duas no computador (formulário à esquerda, Telegram e
 * motivação à direita), com os cartões alinhados ao topo para um alto não esticar o outro.
 */
export function SettingsPage() {
  return (
    <div className="grid gap-4 sm:gap-6 lg:grid-cols-2 lg:items-start">
      <GeneralSettingsCard />
      <div className="flex flex-col gap-4 sm:gap-6">
        <TelegramCard />
        <MotivationCard />
      </div>
    </div>
  )
}
