import { describe, expect, it } from 'vitest'

import { browserSupportedTimeZones, buildTimeZoneGroups } from './timezones'

// Meio do ano no hemisfério sul: sem horário de verão no Brasil e em Portugal no fuso de verão.
const JULY = new Date('2026-07-15T12:00:00Z')

describe('buildTimeZoneGroups', () => {
  it('deve agrupar por região, na ordem América, Europa, Ásia..., com "Outros" por último', () => {
    const groups = buildTimeZoneGroups(
      ['UTC', 'Asia/Tokyo', 'Europe/Lisbon', 'America/Sao_Paulo', 'Africa/Cairo'],
      JULY,
    )

    expect(groups.map((group) => group.label)).toEqual([
      'América',
      'Europa',
      'Ásia',
      'África',
      'Outros',
    ])
  })

  it('deve escrever cada opção com o nome do lugar e o deslocamento do UTC', () => {
    const [america] = buildTimeZoneGroups(
      ['America/Sao_Paulo', 'America/Argentina/Buenos_Aires'],
      JULY,
    )

    expect(america?.zones).toEqual([
      { value: 'America/Argentina/Buenos_Aires', label: 'Argentina / Buenos Aires (UTC-03:00)' },
      { value: 'America/Sao_Paulo', label: 'Sao Paulo (UTC-03:00)' },
    ])
  })

  it('deve ignorar repetidos e ordenar por nome', () => {
    const [europe] = buildTimeZoneGroups(['Europe/Paris', 'Europe/Berlin', 'Europe/Paris'], JULY)

    expect(europe?.zones.map((zone) => zone.value)).toEqual(['Europe/Berlin', 'Europe/Paris'])
  })

  it('deve manter fusos sem região (UTC) com o próprio nome, sem repetir o deslocamento', () => {
    const groups = buildTimeZoneGroups(['UTC'], JULY)

    expect(groups).toEqual([{ label: 'Outros', zones: [{ value: 'UTC', label: 'UTC' }] }])
  })
})

describe('browserSupportedTimeZones', () => {
  it('deve listar os fusos que o navegador conhece, incluindo o de São Paulo', () => {
    expect(browserSupportedTimeZones()).toContain('America/Sao_Paulo')
  })
})
