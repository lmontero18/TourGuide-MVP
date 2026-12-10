// Agencia ficticia para las pruebas del bot: los mismos tours que la org de
// demo "Tourfy Tour Agency" (La Fortuna). No es una agencia real.
import type { PickupData, Tour } from '@/types'

export const AGENCY = 'Tourfy Tour Agency'
export const TIMEZONE = 'America/Costa_Rica'
export const BUSINESS_HOURS = { weekdays: { start: '08:00', end: '18:00' }, weekend: { start: '08:00', end: '14:00' } }

const usd = (label: string, amount: number) => ({ label, amount, currency: 'USD' })

export const TOURS: Tour[] = [
  {
    id: 't-puentes',
    name: 'Puentes Colgantes y Catarata La Fortuna',
    category: 'Tour de un día',
    prices: [usd('Adulto', 89), usd('Niño (5 a 11 años)', 65)],
    info: 'Medio día (7:30 a. m. a 1:00 p. m.). Puentes colgantes con vista al Volcán Arenal y después la Catarata La Fortuna, donde se puede nadar. Incluye recogida gratis en hoteles de La Fortuna, entradas, guía bilingüe y fruta. Apto para familias. Menores de 5 años no pagan. Llevar ropa de baño y zapatos cómodos.',
  },
  {
    id: 't-canopy',
    name: 'Canopy 12 Cables Arenal',
    category: 'Aventura',
    prices: [usd('Por persona', 75)],
    info: '2 horas y media. 12 cables y 2 superman con vista al volcán. Salidas a las 8:00 a. m., 11:00 a. m. y 2:00 p. m. Incluye transporte desde La Fortuna, equipo, instructores y bebida. Edad mínima 8 años, peso máximo 120 kg.',
  },
  {
    id: 't-rafting',
    name: 'Rafting Clase III Río Balsa',
    category: 'Aventura',
    prices: [usd('Por persona', 85)],
    info: '2 horas en el río (unas 4 horas en total). Apto para principiantes desde 12 años. Salidas a las 8:00 a. m. y 1:00 p. m. Incluye transporte desde La Fortuna, equipo, instructor certificado, fruta y almuerzo. Grupos de 6 o más personas tienen 10% de descuento.',
  },
  {
    id: 't-celeste',
    name: 'Río Celeste y Volcán Tenorio',
    category: 'Tour de un día',
    prices: [usd('Por persona', 85)],
    info: 'Día completo (7:00 a. m. a 5:00 p. m.). Caminata de 6 km en el Parque Nacional Volcán Tenorio hasta la catarata de Río Celeste y Los Teñideros. Incluye transporte desde La Fortuna, entrada al parque, guía bilingüe y almuerzo típico. En el parque no se permite nadar. Dificultad moderada; llevar zapatos para barro.',
  },
  {
    id: 't-nocturna',
    name: 'Caminata Nocturna Bosque Tropical',
    category: 'Caminata',
    prices: [usd('Por persona', 49)],
    info: 'Sale a las 5:30 p. m., dura 2 horas. Caminata guiada con linternas para ver ranas, perezosos, serpientes e insectos. Máximo 10 personas por grupo. Incluye transporte desde La Fortuna, guía naturalista bilingüe y linterna. Apto desde 6 años.',
  },
  {
    id: 't-tabacon',
    name: 'Aguas Termales Tabacón con Cena',
    category: 'Tour de un día',
    prices: [usd('Por persona', 120), usd('Transporte ida y vuelta (opcional)', 15)],
    info: 'Todos los días de 5:00 a 9:00 p. m. Entrada a las aguas termales de Tabacón con cena buffet. El transporte ida y vuelta desde La Fortuna se cobra aparte. Ideal para parejas y lunas de miel.',
  },
  // Sin transporte: el bot no tiene que preguntar por el hotel al reservar
  {
    id: 't-chocolate',
    name: 'Tour de Chocolate y Café',
    category: 'Experiencia',
    prices: [usd('Por persona', 40)],
    info: 'Dura 2 horas, salidas a las 9:00 a. m. y 2:00 p. m. Se hace en nuestra finca, a 5 minutos del centro de La Fortuna. No incluye transporte: el cliente llega por su cuenta. Incluye degustación de chocolate y café. Apto para todas las edades.',
  },
  {
    id: 't-manuel',
    name: 'Manuel Antonio Full Day desde La Fortuna',
    category: 'Tour de un día',
    prices: [usd('Por persona', 145)],
    info: 'Sale a las 5:00 a. m. de La Fortuna y regresa como a las 7:00 p. m. Incluye transporte, entrada al Parque Nacional Manuel Antonio, guía naturalista, almuerzo y tiempo libre en la playa. El parque cierra los martes, ese día no hay salida.',
  },
  {
    id: 't-monteverde',
    name: 'Monteverde Bosque Nuboso 2D/1N',
    category: 'Varios días',
    prices: [usd('Por persona en habitación doble', 280)],
    info: 'Paquete de 2 días y 1 noche. Incluye traslado desde La Fortuna (por bus y bote por el Lago Arenal), caminata guiada en la Reserva Bosque Nuboso, puentes colgantes, una noche de hotel con desayuno y regreso a La Fortuna o a San José.',
  },
]

const ZONES = [
  { id: 'z-centro', name: 'La Fortuna centro', sort: 0 },
  { id: 'z-volcan', name: 'Carretera al Volcán', sort: 1 },
]
const PLACES = [
  { id: 'p-sanbosco', zone_id: 'z-centro', name: 'Hotel San Bosco', aliases: [] },
  { id: 'p-lomas', zone_id: 'z-centro', name: 'Hotel Lomas del Volcán', aliases: [] },
  { id: 'p-manoa', zone_id: 'z-volcan', name: 'Arenal Manoa', aliases: ['manoa'] },
  { id: 'p-kioro', zone_id: 'z-volcan', name: 'Arenal Kioro', aliases: ['kioro'] },
]

// Recogidas cargadas: canopy con hora por zona.
export const PICKUPS_LOADED: PickupData = {
  zones: ZONES,
  places: PLACES,
  tours: [{ tour_id: 't-canopy', departures: ['8:00 a. m.', '11:00 a. m.', '2:00 p. m.'], operator: null, sort: 0 }],
  times: [
    { tour_id: 't-canopy', departure: 0, zone_id: 'z-centro', place_id: null, pickup_time: '7:40' },
    { tour_id: 't-canopy', departure: 0, zone_id: 'z-volcan', place_id: null, pickup_time: '7:20' },
    { tour_id: 't-canopy', departure: 1, zone_id: 'z-centro', place_id: null, pickup_time: '10:40' },
    { tour_id: 't-canopy', departure: 1, zone_id: 'z-volcan', place_id: null, pickup_time: '10:20' },
    { tour_id: 't-canopy', departure: 2, zone_id: 'z-centro', place_id: null, pickup_time: '1:40' },
    { tour_id: 't-canopy', departure: 2, zone_id: 'z-volcan', place_id: null, pickup_time: '1:20' },
  ],
}

// Lo que tenia Agencia Test el 10/12: hoteles cargados, ningun tour con horas.
export const PICKUPS_NO_TIMES: PickupData = { zones: ZONES, places: PLACES, tours: [], times: [] }
