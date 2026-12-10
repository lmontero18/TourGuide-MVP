// promisesTeam: si el bot promete al equipo sin pasar, save-bot-reply pasa la
// conversacion. Ejemplos sacados de respuestas reales del bot. Correr con: pnpm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { promisesTeam } from '../lib/bot/promisesTeam.ts'

const PROMISES = [
  // Agencia Test 10/12: el que empezo todo
  'Para esos alojamientos no tengo cargada la hora de recogida, así que alguien del equipo te la confirma en breve.',
  'Claro, ya te paso con alguien del equipo para lo del tour nocturno, te responden en breve.',
  'Te paso con el equipo para que revisen tu consulta y te contesten en breve.',
  'Lo paso con el equipo para que te confirmen el booking BKFI149707. Te responden en breve.',
  'Perfecto, ya pasé la solicitud al equipo. Un agente te contacta en breve.',
  '¡Listo! Ya le aviso al equipo para que le pase los datos de pago 🙌',
  'Perfecto, te paso con un agente de reservas ahora. Te van a contestar en breve.',
  'Hola! Sí, hay espacio para 6 en la caminata nocturna. Le paso con el equipo para confirmar los nombres 🙌',
  'Para Manuel Antonio el martes 15 ya te paso con alguien del equipo para coordinarlo, te responden en breve.',
  'Para confirmar el canopy del viernes para 2 personas, alguien del equipo te confirma los cupos y te envía los datos de pago.',
  "I’ll pass this to the team now for the 6 to 7 day package, and they’ll reply to you in a bit.",
  "Done! I've let the team know, they'll send you the payment details shortly 🙌",
  'Someone from the team will confirm availability and reply shortly.',
  "Great choice, rafting is a lot of fun. Someone from the team will reply shortly to help you with the rafting booking.",
  'Vou passar para a equipe e alguém vai te responder em breve.',
  "Je transmets à l'équipe, ils vont vous répondre rapidement.",
  'Ich gebe das an das Team weiter, jemand meldet sich gleich bei dir.',
  'Vi passo il team per il pagamento, vi rispondono a breve.',
  // Respuestas reales que se escapaban de la primera version
  "C'est noté ! L'équipe vous envoie les infos de paiement tout de suite 🙌",
  'Pronto! Já avisei a equipe, eles mandam os dados de pagamento já já 🙌',
  'Erledigt! Das Team schickt euch gleich die Zahlungsdaten 🙌',
  'No puedo ver ni ingresar códigos, pero te paso con alguien del equipo para que te ayude con eso en breve.',
  'Para la recogida de ese tour no tengo la hora cargada aquí, así que te la confirma alguien del equipo.',
  'Con gusto, Ana 🙌 Te responde el equipo en breve.',
  'Esa hora la tiene que confirmar el equipo, porque no la tengo cargada aquí.',
  'Claro, ya quedó anotado, Gilbert. Te responden en breve con la confirmación.',
  'I’m passing this along to the team now so they can check the guide’s name for you.',
  'He pasado tu mensaje al equipo para que confirmen si recibieron el correo.',
  'I’m passing your request to check with the driver to our team right away, they’ll reply shortly.',
  'Con gusto, gracias a ti. Quedo atento y en cuanto el equipo confirme el muelle exacto y la hora te aviso.',
  'Perfect, ik verbind je nu door met een collega. Iemand van het team neemt binnen enkele minuten contact met je op.',
]

const NOT_PROMISES = [
  // Ofertas y preguntas: esperan al cliente
  '¡Perfecto! Los recogemos en el Nayara Gardens. Para confirmar se paga un depósito del 30% ($174). ¿Le paso con el equipo para el pago?',
  'Great, we pick you up at Hotel Lomas del Volcán. Shall I connect you with the team for the payment?',
  'Para ese tour no tengo la hora de recogida cargada. Si quieres, te paso con el equipo para que te la confirmen enseguida.',
  '¡Hola Eli! ¿Me confirmás qué necesitás o querés que te pase con alguien del equipo para que lo vean?',
  'Super, wir holen euch im Arenal Manoa ab. Soll ich euch mit dem Team für die Zahlung verbinden?',
  'Si les urge, se lo paso ahora mismo para que les confirmen la recogida.',
  'If you want, I can connect you with the team.',
  // Sin equipo de por medio
  "Hi Erin, if the rain is heavy, it’s best to confirm with the team before heading out.",
  'El rafting sale en 85 dólares por persona e incluye transporte desde La Fortuna. ¿Para qué fecha y cuántas personas son?',
  'Lleva ropa cómoda, zapatos cerrados y una botella de agua.',
  'Hola, ¿qué tour te interesa?',
  'Our guide will pick you up at 7:20 at the hotel.',
  'Hi Maja and Gabriela, thanks a lot for the feedback. I’ll make sure the team knows they did a great job.',
  'No tengo en la ficha si se puede llegar con vehículo propio, ¿quieres que lo confirme ahora con el equipo?',
  'El Rafting incluye equipo, instructor certificado, fruta y almuerzo.',
]

test('promesas al equipo', () => {
  for (const reply of PROMISES) assert.equal(promisesTeam(reply), true, reply)
})

test('ofertas, preguntas y mensajes sin equipo', () => {
  for (const reply of NOT_PROMISES) assert.equal(promisesTeam(reply), false, reply)
})
