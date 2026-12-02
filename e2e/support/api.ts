/**
 * Acesso direto à API para PREPARAR e LIMPAR os testes ponta a ponta (criar o usuário, a categoria e
 * parar cronômetros que um teste com falha tenha deixado rodando). O que está sendo testado — login,
 * tarefa e cronômetro — é sempre feito pela tela, como o usuário faria.
 */
export const API_URL = (process.env.E2E_API_URL ?? 'http://localhost:8080').replace(/\/$/, '')

export const E2E_CATEGORY = 'E2E'
const TIME_ZONE = 'America/Sao_Paulo'

export interface E2EUser {
  name: string
  email: string
  password: string
}

async function call<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (init.token) headers.Authorization = `Bearer ${init.token}`
  const response = await fetch(`${API_URL}${path}`, { ...init, headers })
  if (!response.ok) {
    throw new Error(
      `${init.method ?? 'GET'} ${path} → ${response.status}: ${await response.text()}`,
    )
  }
  return (response.status === 204 ? undefined : await response.json()) as T
}

/** Espera a API responder (a publicada pode estar "dormindo" e levar ~1 min para acordar). */
export async function waitForApi(timeoutMs = 120_000): Promise<void> {
  const deadline = Date.now() + timeoutMs
  let lastError: unknown
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${API_URL}/actuator/health`)
      if (response.ok) return
      lastError = new Error(`health respondeu ${response.status}`)
    } catch (error) {
      lastError = error
    }
    await new Promise((resolve) => setTimeout(resolve, 2_000))
  }
  throw new Error(
    `A API em ${API_URL} não respondeu. Suba o backend (docker compose up -d --wait e ` +
      `.\\mvnw.cmd spring-boot:run) ou informe E2E_API_URL. Último erro: ${String(lastError)}`,
  )
}

export async function login(user: E2EUser): Promise<string> {
  const body = await call<{ accessToken: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: user.email, password: user.password }),
  })
  return body.accessToken
}

/**
 * Cria um usuário novo (e-mail único por execução) com dados de exemplo: a categoria usada pelos
 * testes, uma meta e duas tarefas de hoje (uma pendente e uma concluída). Assim as telas são conferidas
 * com conteúdo (lista, progresso, calendário, gráficos), e não só nos estados vazios.
 */
export async function createUserWithSampleData(): Promise<E2EUser> {
  const id = `${Date.now()}-${Math.floor(Math.random() * 10_000)}`
  const user: E2EUser = {
    name: 'Teste E2E',
    email: `e2e-${id}@exemplo.com`,
    password: `senha-e2e-${id}`,
  }
  await call('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ ...user, timeZone: TIME_ZONE }),
  })
  const token = await login(user)
  const category = await call<{ id: number }>('/categories', {
    method: 'POST',
    token,
    body: JSON.stringify({ name: E2E_CATEGORY, color: '#6366F1' }),
  })
  const goal = await call<{ id: number }>('/goals', {
    method: 'POST',
    token,
    body: JSON.stringify({ title: 'Meta de exemplo', description: null, deadline: null }),
  })
  // "Hoje" no fuso do usuário (formato AAAA-MM-DD; o sueco "sv-SE" já formata assim).
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: TIME_ZONE }).format(new Date())
  const createTask = (title: string, priority: string) =>
    call<{ id: number }>('/tasks', {
      method: 'POST',
      token,
      body: JSON.stringify({
        title,
        description: null,
        categoryId: category.id,
        goalId: goal.id,
        priority,
        plannedDate: today,
      }),
    })
  await createTask('Revisar anotações', 'HIGH')
  const done = await createTask('Ler documentação', 'LOW')
  await call(`/tasks/${done.id}/complete`, { method: 'PATCH', token })
  return user
}

/**
 * Apaga as tarefas que os testes criaram em execuções anteriores (títulos "Estudar Playwright ..."),
 * mantendo os dados de exemplo. Como o usuário é reaproveitado, sem isso a lista passa de 20 tarefas e a
 * recém-criada cai na 2ª página, onde o fluxo principal não a encontra.
 */
export async function deleteOldTestTasks(user: E2EUser): Promise<void> {
  const token = await login(user)
  const page = await call<{ content: { id: number; title: string }[] }>('/tasks?size=100', {
    token,
  })
  for (const task of page.content.filter((item) => item.title.startsWith('Estudar Playwright'))) {
    await call(`/tasks/${task.id}`, { method: 'DELETE', token })
  }
}

let cachedToken: string | null = null

interface TaskPage {
  content: { id: number; timerState: string }[]
}

/** Pausa qualquer cronômetro rodando do usuário (só um pode rodar por vez: um teste que falhou no
 *  meio não pode travar o seguinte). */
export async function pauseRunningTimers(user: E2EUser): Promise<void> {
  // Token guardado entre os testes (vale 60 min): a API limita os logins a 20 por minuto por IP, e os
  // próprios testes já entram pela tela. Um login por cada limpeza estouraria o limite.
  cachedToken ??= await login(user)
  let token = cachedToken
  let page: TaskPage
  try {
    page = await call<TaskPage>('/tasks?status=IN_PROGRESS&size=100', { token })
  } catch (error) {
    // Trocar a senha derruba os tokens emitidos antes (teste "Alterar senha"): o guardado deixa de
    // valer mesmo com a senha original de volta. Entra de novo uma vez e repete.
    if (!(error instanceof Error && error.message.includes('→ 401'))) throw error
    token = cachedToken = await login(user)
    page = await call<TaskPage>('/tasks?status=IN_PROGRESS&size=100', { token })
  }
  for (const task of page.content.filter((item) => item.timerState === 'RUNNING')) {
    await call(`/tasks/${task.id}/pause`, { method: 'POST', token })
  }
}
