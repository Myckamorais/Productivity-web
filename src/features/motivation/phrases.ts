/**
 * Banco de frases de motivação (seção 5.2 das orientações).
 *
 * Todas escritas pelo próprio projeto: nada de citações atribuídas a pessoas famosas, para não errar
 * autoria. Tom positivo, curto (até ~90 caracteres) e sem exagero. Separadas pelo evento que as dispara;
 * as fases seguintes (F3, F4, F5) usam os outros grupos.
 */

export type PhraseKind = 'task' | 'focus' | 'dayComplete' | 'goal'

/** Tarefa concluída (F3/F5): aparece depois de "✅ <tarefa> concluída." */
const TASK = [
  'Um passo de cada vez constrói o caminho todo.',
  'Feito é melhor que perfeito. Próxima!',
  'Mais uma riscada da lista. Bom ritmo!',
  'Pequenas vitórias também contam. E contam muito.',
  'Você fez o que disse que ia fazer. Isso é confiança.',
  'Constância vence pressa. Siga assim.',
  'Tarefa entregue, cabeça mais leve.',
  'Cada tarefa concluída é um voto no seu objetivo.',
  'O progresso de hoje é o resultado de amanhã.',
  'Mandou bem! Um item a menos para lembrar.',
  'Foco no que importa: e isso importava.',
  'Disciplina é fazer mesmo sem vontade. Parabéns.',
  'Tirou do papel. Esse é o segredo.',
  'Uma a uma, as tarefas viram conquistas.',
  'Seu eu do futuro agradece por esta.',
  'Ritmo bom! Que tal a próxima?',
  'Começar foi difícil; terminar foi melhor ainda.',
  'Menos pendência, mais espaço para o que vem.',
  'Organização em ação. Bonito de ver.',
  'Você está construindo o hábito. Continue.',
  'Concluída! O dia está rendendo.',
  'Pouco a pouco, o grande fica pequeno.',
  'Boa! Cada check é um degrau.',
  'Você cumpriu o combinado com você mesmo.',
  'Produtividade é isso: terminar o que começa.',
  'Mais uma para a conta do dia.',
  'Coisa feita não pesa na cabeça.',
  'Seu esforço de agora vira resultado depois.',
  'Feito com foco, feito de verdade.',
  'Avançou! E avançar é o que conta.',
] as const

/** Tempo de foco (F4): completa "Foram <tempo> de foco." */
const FOCUS = [
  'Isso é constância!',
  'Tempo bem investido.',
  'Sua atenção rendeu de verdade.',
  'Foco assim faz diferença no fim do dia.',
  'Minutos de foco são minutos de progresso.',
  'Concentração em dia. Parabéns!',
  'Você protegeu seu tempo. Excelente.',
  'Profundidade vale mais que pressa.',
  'Cada minuto contou. Bom trabalho.',
  'Assim se constrói uma rotina forte.',
] as const

/** Última tarefa planejada do dia concluída (F5). */
const DAY_COMPLETE = [
  // O aviso já começa com "🎉 Dia completo!": as frases daqui completam, sem repetir essas palavras.
  'Tudo o que você planejou para hoje está feito.',
  'Missão do dia cumprida. Hora de descansar com a consciência leve.',
  'Planejou e entregou. Que dia!',
  'Lista do dia zerada. Aproveite a sensação.',
  'Tudo feito por hoje. Você merece a pausa.',
  'Hoje rendeu tudo o que precisava render.',
  'Dia fechado com chave de ouro.',
  'Nada pendente para hoje. Orgulhe-se disso.',
  'Planejamento certeiro, execução impecável.',
  'O dia de hoje ficou para trás com tudo resolvido.',
] as const

/** Meta batida (F2: status Concluída; F3: progresso chegando a 100%). */
const GOAL = [
  'Grandes conquistas são pequenas tarefas somadas.',
  'Você chegou lá. Celebre essa vitória!',
  'Meta batida é prova de que o plano funciona.',
  'Do objetivo ao resultado: missão cumprida.',
  'Cada tarefa te trouxe até aqui. Parabéns!',
  'Persistência transformada em conquista.',
  'Você mostrou que consegue. Qual é a próxima?',
  'Meta concluída! Vale a pena olhar para trás e sorrir.',
  'O esforço de muitos dias virou este momento.',
  'Objetivo alcançado. Que venham os próximos!',
  'Foi passo a passo, e deu certo.',
  'Isso é o que acontece quando você não desiste.',
  'Conquista desbloqueada. Aproveite!',
  'Você fez acontecer. Simples assim.',
  'Mais uma meta para a sua história.',
] as const

export const PHRASES: Record<PhraseKind, readonly string[]> = {
  task: TASK,
  focus: FOCUS,
  dayComplete: DAY_COMPLETE,
  goal: GOAL,
}
