import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ServerWakeNotice } from '@/components/ServerWakeNotice'

import { SLOW_REQUEST_THRESHOLD_MS, slowRequests } from './slow-requests'

describe('Aviso "Acordando o servidor…"', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('não deve aparecer quando a resposta chega antes de 3 s', () => {
    render(<ServerWakeNotice />)

    const id = slowRequests.start()
    act(() => vi.advanceTimersByTime(SLOW_REQUEST_THRESHOLD_MS - 1))
    act(() => slowRequests.finish(id))
    act(() => vi.advanceTimersByTime(5000))

    expect(screen.queryByText('Acordando o servidor…')).not.toBeInTheDocument()
  })

  it('deve aparecer quando uma chamada passa de 3 s e sumir quando ela termina', () => {
    // Given
    render(<ServerWakeNotice />)
    const id = slowRequests.start()

    // When: passam 3 s sem resposta
    act(() => vi.advanceTimersByTime(SLOW_REQUEST_THRESHOLD_MS))

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('Acordando o servidor…')

    // When: a resposta chega
    act(() => slowRequests.finish(id))

    // Then
    expect(screen.queryByText('Acordando o servidor…')).not.toBeInTheDocument()
  })

  it('deve continuar visível enquanto houver alguma chamada lenta', () => {
    render(<ServerWakeNotice />)
    const first = slowRequests.start()
    const second = slowRequests.start()
    act(() => vi.advanceTimersByTime(SLOW_REQUEST_THRESHOLD_MS))

    act(() => slowRequests.finish(first))

    expect(screen.getByText('Acordando o servidor…')).toBeInTheDocument()
    act(() => slowRequests.finish(second))
    expect(screen.queryByText('Acordando o servidor…')).not.toBeInTheDocument()
  })
})
