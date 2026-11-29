import { Sparkles } from 'lucide-react'
import { useId } from 'react'

import { useToast } from '@/components/toast/useToast'
import { Card } from '@/components/ui/Card'
import { Switch } from '@/components/ui/Switch'
import { isMotivationEnabled } from '@/features/motivation/preferences'
import { useMotivationEnabled } from '@/features/motivation/useMotivationEnabled'

import { SectionHeader } from './SectionHeader'

/**
 * Preferência "Mostrar frases de motivação" (seção 5.2 das orientações). Não passa pela API: fica no
 * navegador (localStorage), então vale para este aparelho e não acompanha a conta. Salva na hora, sem
 * botão "Salvar": é uma chave liga/desliga, e o aviso confirma o que mudou.
 */
export function MotivationCard() {
  const toast = useToast()
  const headingId = useId()
  const [enabled, setEnabled] = useMotivationEnabled()

  const onChange = (next: boolean) => {
    setEnabled(next)
    // Em janela anônima ou com o armazenamento bloqueado a escolha não é guardada: avisa em vez de
    // fingir que salvou (a chave volta sozinha ao valor anterior).
    if (isMotivationEnabled() !== next) {
      toast.error('Este navegador não deixou guardar a preferência. Tente de novo.')
      return
    }
    toast.success(next ? 'Frases de motivação ligadas.' : 'Frases de motivação desligadas.')
  }

  return (
    <Card role="region" aria-labelledby={headingId} className="flex flex-col gap-3">
      <SectionHeader id={headingId} icon={Sparkles} title="Motivação" />
      <Switch
        label="Mostrar frases de motivação"
        hint="Uma frase a cada tarefa concluída e uma comemoração quando você bate uma meta. Desligado, aparece só o aviso simples. A escolha vale só para este navegador."
        checked={enabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </Card>
  )
}
