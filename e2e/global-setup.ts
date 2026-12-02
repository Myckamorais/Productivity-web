import { mkdir, readFile, writeFile } from 'node:fs/promises'

import {
  API_URL,
  createUserWithSampleData,
  deleteOldTestTasks,
  login,
  waitForApi,
  type E2EUser,
} from './support/api.ts'

/**
 * Roda UMA vez antes de todos os testes (como um @BeforeAll global): confere que a API está no ar e
 * prepara o usuário de teste, cujas credenciais vão para uma variável de ambiente que os testes herdam.
 *
 * O usuário é criado (com dados de exemplo) na 1ª execução e REAPROVEITADO nas seguintes: a API limita
 * os cadastros a 10 por hora por IP, e criar um a cada execução esgotaria o limite rapidamente. As
 * credenciais ficam em e2e/.auth/ (fora do Git), uma por API (local ou publicada). Se o login falhar (ex.:
 * banco local recriado), cria outro. Os testes não dependem de dados antigos: cada um cria o que usa.
 */
export default async function globalSetup() {
  await waitForApi()
  const file = `e2e/.auth/user-${new URL(API_URL).host.replace(/[^\w.-]/g, '_')}.json`

  let user: E2EUser | null = null
  try {
    const saved = JSON.parse(await readFile(file, 'utf8')) as E2EUser
    await login(saved)
    user = saved
  } catch {
    // Sem arquivo ou credenciais que não valem mais: cria um usuário novo abaixo.
  }
  // Usuário reaproveitado: tira as tarefas que execuções anteriores deixaram (fora do try: um erro aqui
  // deve aparecer, e não virar "cria outro usuário").
  if (user) await deleteOldTestTasks(user)
  if (!user) {
    user = await createUserWithSampleData()
    await mkdir('e2e/.auth', { recursive: true })
    await writeFile(file, JSON.stringify(user, null, 2))
  }
  process.env.E2E_USER = JSON.stringify(user)
}
