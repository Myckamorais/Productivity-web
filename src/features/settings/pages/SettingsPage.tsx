import { Settings } from 'lucide-react'

import { PagePlaceholder } from '@/components/PagePlaceholder'

// Página provisória da F0: só mostra o que virá aqui. O conteúdo real chega na fase da funcionalidade.
export function SettingsPage() {
  return (
    <PagePlaceholder
      icon={Settings}
      title="Suas configurações vão aparecer aqui"
      description="Fuso horário, meta diária de foco e o vínculo com o bot do Telegram."
    />
  )
}
