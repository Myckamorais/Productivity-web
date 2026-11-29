/**
 * Lista de fusos horários para o campo de seleção, montada com o que o PRÓPRIO navegador conhece
 * (Intl.supportedValuesOf): nenhuma lista fixa para manter e nenhuma biblioteca a mais.
 *
 * Cuidado de contrato: a API só aceita identificadores que o Java conhece (ZoneId.getAvailableZoneIds),
 * e o navegador usa os nomes "canônicos" do CLDR. Quase sempre coincidem, mas pode haver diferença
 * (ex.: o Chrome lista "Asia/Calcutta" e o Java aceita os dois nomes). Por isso o fuso JÁ SALVO e o do
 * aparelho entram sempre na lista, mesmo que o navegador não os liste. Se a API recusar algum, o
 * erro dela aparece no campo.
 */

export interface TimeZoneOption {
  /** Identificador IANA, o que vai para a API ("America/Sao_Paulo"). */
  value: string
  /** Texto da opção: "Sao Paulo (UTC-03:00)". */
  label: string
}

export interface TimeZoneGroup {
  label: string
  zones: TimeZoneOption[]
}

/** Regiões do identificador IANA, na ordem em que aparecem na lista (América primeiro: uso no Brasil). */
const REGIONS: ReadonlyArray<readonly [prefix: string, label: string]> = [
  ['America', 'América'],
  ['Europe', 'Europa'],
  ['Asia', 'Ásia'],
  ['Africa', 'África'],
  ['Australia', 'Austrália'],
  ['Pacific', 'Pacífico'],
  ['Atlantic', 'Atlântico'],
  ['Indian', 'Índico'],
  ['Antarctica', 'Antártida'],
  ['Arctic', 'Ártico'],
]
const OTHER_LABEL = 'Outros'

/** Fusos que o navegador conhece; lista vazia se ele não tiver o recurso (navegadores muito antigos). */
export function browserSupportedTimeZones(): string[] {
  try {
    return Intl.supportedValuesOf('timeZone')
  } catch {
    return []
  }
}

/** Deslocamento em relação ao UTC neste momento, como "UTC-03:00" (ou só "UTC"). */
function utcOffsetLabel(timeZone: string, now: Date): string {
  try {
    const part = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
      .formatToParts(now)
      .find((item) => item.type === 'timeZoneName')
    return (part?.value ?? '').replace('GMT', 'UTC')
  } catch {
    return ''
  }
}

/** "Argentina/Buenos_Aires" → "Argentina / Buenos Aires". */
function placeName(rest: string): string {
  return rest.replaceAll('_', ' ').replaceAll('/', ' / ')
}

/**
 * Agrupa os identificadores por região (<optgroup>), ordena por nome e escreve cada opção com o
 * deslocamento do UTC. Repetidos são ignorados. O deslocamento vale para AGORA (muda com o horário de
 * verão); serve só para o usuário se orientar, quem calcula as datas é a API.
 */
export function buildTimeZoneGroups(ids: readonly string[], now = new Date()): TimeZoneGroup[] {
  const sorted = [...new Set(ids)].sort((a, b) => a.localeCompare(b))
  const groups = new Map<string, TimeZoneOption[]>()

  for (const id of sorted) {
    const slash = id.indexOf('/')
    const region = slash > 0 ? REGIONS.find(([prefix]) => prefix === id.slice(0, slash)) : undefined
    const groupLabel = region ? region[1] : OTHER_LABEL
    const name = region ? placeName(id.slice(slash + 1)) : id
    const offset = utcOffsetLabel(id, now)
    // "UTC" já é o próprio deslocamento: escrever "UTC (UTC+00:00)" só atrapalharia.
    const option = { value: id, label: offset && id !== 'UTC' ? `${name} (${offset})` : name }
    groups.set(groupLabel, [...(groups.get(groupLabel) ?? []), option])
  }

  const order = [...REGIONS.map(([, label]) => label), OTHER_LABEL]
  return order.flatMap((label) => {
    const zones = groups.get(label)
    return zones ? [{ label, zones }] : []
  })
}
