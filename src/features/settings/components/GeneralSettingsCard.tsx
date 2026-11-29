import { zodResolver } from '@hookform/resolvers/zod'
import { SlidersHorizontal } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'

import { getErrorMessage } from '@/api/errors'
import { useToast } from '@/components/toast/useToast'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorState } from '@/components/ui/ErrorState'
import { SelectField, TextField } from '@/components/ui/Field'
import { FilterChips } from '@/components/ui/FilterChips'
import { LoadingState, Skeleton } from '@/components/ui/Skeleton'
import { Switch } from '@/components/ui/Switch'
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser'
import type { UserResponse } from '@/features/auth/types'
import { applyServerErrors } from '@/lib/form'
import { getBrowserTimeZone } from '@/lib/timezone'

import { useUpdateSettings } from '../hooks/useUpdateSettings'
import {
  GOAL_PRESETS,
  goalTotalMinutes,
  settingsSchema,
  toFormValues,
  type SettingsFormInput,
  type SettingsFormValues,
} from '../schemas'
import { browserSupportedTimeZones, buildTimeZoneGroups } from '../timezones'
import { SectionHeader } from './SectionHeader'

/**
 * Cartão "Fuso horário e meta de foco" (PUT /users/me/settings). Um formulário só para os dois
 * campos, porque a API substitui as duas configurações juntas numa única chamada.
 */
export function GeneralSettingsCard() {
  const headingId = useId()
  const userQuery = useCurrentUser()

  return (
    <Card role="region" aria-labelledby={headingId} className="flex flex-col gap-5">
      <SectionHeader
        id={headingId}
        icon={SlidersHorizontal}
        title="Fuso horário e meta de foco"
        description="O fuso define o que é “hoje” e os períodos dos relatórios. A meta aparece no Início."
      />
      {userQuery.isPending ? (
        <LoadingState label="Carregando configurações…">
          <div className="flex flex-col gap-4">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-40" />
          </div>
        </LoadingState>
      ) : userQuery.isError ? (
        <ErrorState
          message={getErrorMessage(userQuery.error)}
          onRetry={() => void userQuery.refetch()}
          isRetrying={userQuery.isFetching}
        />
      ) : (
        <SettingsForm user={userQuery.data} />
      )}
    </Card>
  )
}

// Campos da tela que o servidor pode apontar com erro. A API chama a meta de dailyFocusGoalMinutes,
// mas na tela ela é digitada em horas e minutos: o erro dela aparece sob o par de campos.
const FORM_FIELDS = ['timeZone', 'goalHours', 'goalMinutes'] as const
const FIELD_ALIASES = { dailyFocusGoalMinutes: 'goalHours' } as const

function SettingsForm({ user }: { user: UserResponse }) {
  const toast = useToast()
  const goalErrorId = useId()
  const updateMutation = useUpdateSettings()
  const [formError, setFormError] = useState<string | null>(null)
  const browserZone = getBrowserTimeZone()

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm<SettingsFormInput, unknown, SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: toFormValues(user),
  })
  const [timeZone, hasGoal, goalHours, goalMinutes] = useWatch({
    control,
    name: ['timeZone', 'hasGoal', 'goalHours', 'goalMinutes'],
  })

  // O fuso já salvo e o do aparelho entram sempre na lista, mesmo que o navegador não os conheça pelo
  // mesmo nome (ver timezones.ts). Montar ~400 opções custa alguns ms: só refaz se esses dois mudarem.
  const timeZoneGroups = useMemo(
    () =>
      buildTimeZoneGroups([
        ...browserSupportedTimeZones(),
        user.timeZone,
        ...(browserZone ? [browserZone] : []),
        'UTC',
      ]),
    [user.timeZone, browserZone],
  )

  const goalError = errors.goalHours?.message ?? errors.goalMinutes?.message
  const selectedPreset = goalTotalMinutes(goalHours, goalMinutes)

  const setGoal = (minutes: number) => {
    setValue('goalHours', String(Math.floor(minutes / 60)))
    setValue('goalMinutes', String(minutes % 60))
    clearErrors(['goalHours', 'goalMinutes'])
  }

  const onSubmit = handleSubmit((values) => {
    setFormError(null)
    updateMutation.mutate(values, {
      onSuccess: () => toast.success('Configurações salvas.'),
      onError: (error) =>
        setFormError(applyServerErrors(error, setError, FORM_FIELDS, FIELD_ALIASES)),
    })
  })

  return (
    // noValidate: quem valida é o Zod, com mensagens em português perto de cada campo.
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <SelectField
          label="Fuso horário"
          hint="Escolha a região da sua cidade. O número é a diferença para o horário universal (UTC)."
          error={errors.timeZone?.message}
          {...register('timeZone')}
        >
          {timeZoneGroups.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.zones.map((zone) => (
                <option key={zone.value} value={zone.value}>
                  {zone.label}
                </option>
              ))}
            </optgroup>
          ))}
        </SelectField>
        {browserZone && browserZone !== timeZone && (
          <div className="flex flex-col items-start text-sm text-muted">
            <p>Este aparelho está no fuso {browserZone}.</p>
            <button
              type="button"
              onClick={() => setValue('timeZone', browserZone, { shouldValidate: true })}
              className="inline-flex min-h-11 items-center font-semibold text-primary-solid underline-offset-4 hover:underline"
            >
              Usar o fuso deste aparelho
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Controller
          control={control}
          name="hasGoal"
          render={({ field }) => (
            <Switch
              ref={field.ref}
              name={field.name}
              label="Ter uma meta diária de foco"
              hint="Quanto tempo de foco você quer cronometrar por dia. O Início mostra o quanto já fez."
              checked={field.value}
              onBlur={field.onBlur}
              onChange={(event) => {
                field.onChange(event.target.checked)
                // Ao ligar sem nada digitado, já sugere 1h em vez de deixar os campos vazios.
                if (event.target.checked && (goalTotalMinutes(goalHours, goalMinutes) ?? 0) === 0) {
                  setGoal(60)
                }
              }}
            />
          )}
        />

        {hasGoal ? (
          <fieldset className="flex flex-col gap-3">
            <legend className="sr-only">Meta diária de foco</legend>
            <FilterChips
              label="Atalhos de meta diária"
              options={GOAL_PRESETS.map((preset) => ({
                value: String(preset.minutes),
                label: preset.label,
              }))}
              value={selectedPreset === null ? '' : String(selectedPreset)}
              onChange={(value) => setGoal(Number(value))}
            />
            <div className="grid grid-cols-2 gap-3">
              <TextField
                label="Horas"
                inputMode="numeric"
                autoComplete="off"
                maxLength={2}
                aria-invalid={goalError ? true : undefined}
                aria-describedby={goalError ? goalErrorId : undefined}
                {...register('goalHours')}
              />
              <TextField
                label="Minutos"
                inputMode="numeric"
                autoComplete="off"
                maxLength={2}
                aria-invalid={goalError ? true : undefined}
                aria-describedby={goalError ? goalErrorId : undefined}
                {...register('goalMinutes')}
              />
            </div>
            {goalError && (
              <p id={goalErrorId} className="text-sm font-semibold text-danger">
                {goalError}
              </p>
            )}
          </fieldset>
        ) : (
          <p className="text-sm text-muted">
            Sem meta, o Início mostra só o tempo de foco de hoje, sem comparação. Ao salvar,
            qualquer meta anterior é removida.
          </p>
        )}
      </div>

      {formError && <Alert>{formError}</Alert>}

      <Button
        type="submit"
        isLoading={updateMutation.isPending}
        loadingText="Salvando…"
        className="w-full sm:w-auto sm:self-start"
      >
        Salvar alterações
      </Button>
    </form>
  )
}
