import type { ChatCompletionFunctionTool } from 'openai/resources/chat/completions'

// Las tools del bot, con las descripciones de n8n (n8n/workflows/prod.json). Las
// usan el chat web (lib/webchat/bot.ts) y las pruebas del bot.
export const TRANSFER_TOOL: ChatCompletionFunctionTool = {
  type: 'function',
  function: {
    name: 'transfer_to_human',
    description:
      'Pasa la conversación a alguien del equipo. Úsala cuando el cliente quiera hablar con una persona, reservar o pagar, pida un tour que no está en la lista, sea una agencia u hotel, o la consulta necesite a alguien del equipo. Llámala primero, sin escribir nada todavía. Cuando te responda, escribe tu mensaje al cliente: una frase corta diciendo que lo pasas con el equipo y cuándo le van a contestar, nombrando el tema en dos o tres palabras sin repetir su pedido. Nunca menciones el nombre de esta herramienta.',
    parameters: { type: 'object', properties: {} },
  },
}
export const PICKUPS_TOOL: ChatCompletionFunctionTool = {
  type: 'function',
  function: {
    name: 'get_pickup_times',
    description:
      'Recogidas en hotel. Úsala cuando el cliente pregunte a qué hora lo recogen, si recogen en su hotel o en qué hoteles recogen. Tour y hotel pueden ir vacíos. Sigue el campo "instruction" de la respuesta.',
    parameters: {
      type: 'object',
      properties: {
        tour: { type: 'string', description: 'Nombre del tour; vacío si el cliente no lo dijo' },
        hotel: { type: 'string', description: 'Hotel o zona donde se hospeda el cliente; vacío si no lo dijo' },
      },
      required: ['tour', 'hotel'],
    },
  },
}
