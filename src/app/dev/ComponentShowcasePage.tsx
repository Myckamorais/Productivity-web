import { Inbox, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { useToast } from '@/components/toast/useToast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { SelectField, TextAreaField, TextField } from '@/components/ui/Field'
import { LoadingState, Skeleton } from '@/components/ui/Skeleton'
import { Modal } from '@/components/ui/Modal'

/**
 * Vitrine dos componentes de UX (só existe em `npm run dev`, em /dev/componentes; não vai para o build).
 * Serve para revisar visual, teclado e responsividade da base sem depender das telas reais.
 */
export function ComponentShowcasePage() {
  const toast = useToast()
  const [isModalOpen, setModalOpen] = useState(false)
  const [isConfirmOpen, setConfirmOpen] = useState(false)
  const [isDeleting, setDeleting] = useState(false)
  const [isSaving, setSaving] = useState(false)

  // Simula uma chamada à API de 1,5 s para ver o estado "salvando…".
  const fakeRequest = (setBusy: (busy: boolean) => void, onDone: () => void) => {
    setBusy(true)
    window.setTimeout(() => {
      setBusy(false)
      onDone()
    }, 1500)
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-4">
        <h2 className="text-lg font-bold">Botões</h2>
        <div className="flex flex-wrap gap-3">
          <Button icon={<Plus className="size-4" aria-hidden="true" />}>Nova tarefa</Button>
          <Button variant="secondary">Secundário</Button>
          <Button variant="ghost">Discreto</Button>
          <Button variant="danger">Excluir</Button>
          <Button isLoading loadingText="Salvando…">
            Salvar
          </Button>
          <Button disabled>Desabilitado</Button>
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="text-lg font-bold">Campos</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField label="Título" required placeholder="Ex.: Estudar React" />
          <TextField label="E-mail" type="email" error="Informe um e-mail válido." />
          <SelectField label="Prioridade" defaultValue="MEDIUM">
            <option value="LOW">Baixa</option>
            <option value="MEDIUM">Média</option>
            <option value="HIGH">Alta</option>
          </SelectField>
          <TextField label="Meta diária (min)" inputMode="numeric" hint="De 1 a 1440 minutos." />
          <div className="md:col-span-2">
            <TextAreaField label="Descrição" />
          </div>
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="text-lg font-bold">Modal, confirmação e avisos</h2>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setModalOpen(true)}>
            Abrir modal
          </Button>
          <Button
            variant="danger"
            icon={<Trash2 className="size-4" aria-hidden="true" />}
            onClick={() => setConfirmOpen(true)}
          >
            Excluir categoria
          </Button>
          <Button variant="secondary" onClick={() => toast.success('Tarefa criada.')}>
            Aviso de sucesso
          </Button>
          <Button
            variant="secondary"
            onClick={() => toast.error('Já existe uma categoria com esse nome.')}
          >
            Aviso de erro
          </Button>
          <Button variant="secondary" onClick={() => toast.info('Acordando o servidor…')}>
            Aviso informativo
          </Button>
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-lg font-bold">Esqueleto</h2>
          <LoadingState label="Carregando tarefas…">
            <div className="flex flex-col gap-3">
              {[1, 2, 3].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <Skeleton className="size-10 rounded-full" />
                  <div className="flex flex-1 flex-col gap-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          </LoadingState>
        </Card>
        <Card>
          <EmptyState
            icon={Inbox}
            title="Nenhuma tarefa hoje"
            description="Crie a primeira para começar o dia."
            action={
              <Button icon={<Plus className="size-4" aria-hidden="true" />}>Nova tarefa</Button>
            }
          />
        </Card>
        <Card className="md:col-span-2">
          <ErrorState
            message="Não foi possível falar com o servidor. Confira sua conexão e tente de novo."
            onRetry={() => toast.info('Tentando de novo…')}
          />
        </Card>
      </div>

      <Modal
        open={isModalOpen}
        onClose={() => setModalOpen(false)}
        title="Nova categoria"
        description="Dê um nome e escolha uma cor."
        dismissible={!isSaving}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={isSaving}>
              Cancelar
            </Button>
            <Button
              isLoading={isSaving}
              loadingText="Salvando…"
              onClick={() =>
                fakeRequest(setSaving, () => {
                  setModalOpen(false)
                  toast.success('Categoria criada.')
                })
              }
            >
              Salvar
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <TextField label="Nome" required />
          <TextField label="Cor" type="color" defaultValue="#6366F1" className="h-11 w-20 p-1" />
        </div>
      </Modal>

      <ConfirmDialog
        open={isConfirmOpen}
        title="Excluir a categoria “Estudos”?"
        description="Esta ação não pode ser desfeita. Categorias com tarefas não podem ser excluídas."
        confirmLabel="Excluir"
        isConfirming={isDeleting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() =>
          fakeRequest(setDeleting, () => {
            setConfirmOpen(false)
            toast.success('Categoria excluída.')
          })
        }
      />
    </div>
  )
}
