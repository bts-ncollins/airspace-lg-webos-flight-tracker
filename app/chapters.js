'use strict';
// Local pages keep the book readable before the first live story arrives.
function fieldNotes(f, opening, r) {
  const places = {
    LHR: 'Look for the bends of the Thames. London grew around this river, and for centuries ships carried cargo to its docks. Now there’s another way in, just west of the city.',
    YVR: 'In Vancouver, the runway can ripple. Seaplanes skim across the harbour on floats. Imagine looking through the window and seeing a tugboat where you expected a baggage truck.',
    DXB: 'In Dubai Creek, little boats called abras still ferry people between the banks. On a map, trace the creek inland from the sea. Can you find the old trading town?',
    BRS: 'Bristol has a harbour that stays full even as the tide goes out. Locks hold back the water. Up above the Avon Gorge, two tall stone towers carry a suspension bridge.',
    AMS: 'Amsterdam’s canals curve round the old city like the rings of a tree. Look for the narrow houses along the banks. Some have a hook near the roof for lifting furniture upstairs.',
    DUB: 'Follow the River Liffey through Dublin towards the sea. At the docks, a bridge shaped like a giant harp can swing aside to make room for ships.',
    CWL: 'Coal once travelled down from the Welsh valleys to Cardiff Docks. Today the bay has a different sound. Listen for the gulls above the steps of the Senedd.',
    BOS: 'Boston’s airport sits beside the harbour. A trip to the terminal can start with a water taxi. Imagine setting out for a flight in a little boat.',
  };
  const history = {
    A35K: 'The first member of the Airbus A350 family took to the air in 2013. Its builders used carbon fibres to make much of the body. Think of strands of thread taking on the job of metal.',
    A388: 'In 2005 the first Airbus A380 lifted off. The designers had found a way to carry more people through busy airports. Their answer was to put a second cabin above the first, all the way along.',
    B789: 'The Boeing 787 Dreamliner brought an unusual idea to the cabin. Instead of pulling down a blind, passengers could press a button and watch the window itself grow darker.',
    E190: 'The E190 belongs to a family of jets developed in Brazil. Its designers chose rows of four seats, two on either side of the aisle. Nobody has to sit in a middle seat.',
    A20N: 'The name A320neo hides a clue. The last three letters stand for “new engine option”. Airbus kept the familiar shape of the earlier A320 and gave it a new generation of engines.',
    B738: 'The Boeing 737 family began in the 1960s. This longer version is called the 737-800. Imagine counting the windows on the original and then on this one.',
  };
  const route = {
    'LHR-DXB':
      'Emirates began flying to London in 1987, using Gatwick. The Heathrow flight in this story is another branch of that link. One city at each end, but more than one way to join them.',
    'LHR-YVR':
      'Before airlines crossed the Atlantic, travelling from Britain to Vancouver meant a sea voyage and a long trip across land. Imagine changing from a liner to a train to cross the Rockies.',
    'BOS-LHR':
      'An ocean once meant days at sea between New England and Britain. Early transatlantic airliners sometimes had to land to refuel along the way. Longer-range jets changed that journey.',
    'CWL-AMS':
      'Long before these cities had airports, sailors carried goods between Britain and the Low Countries. A pilot can cross the coast anywhere. A ship had to find a safe way into port.',
    'BRS-AMS':
      'Britain and the Netherlands have one of Europe’s oldest air links. KLM’s first service connected London and Amsterdam. Bristol is another starting point for a Dutch adventure.',
    'DUB-BRS':
      'For centuries, the Irish Sea was a road made of water. Before regular air services, a traveller might have crossed by packet boat, sharing the journey with bags of letters.',
  };
  const endpoint = (code, departing) =>
    places[code] ||
    (code
      ? 'Find ' +
        code +
        ' on a luggage label. Those three letters tell the airport teams which place the bag belongs to. Can you find the same letters on a departures board?'
      : departing
        ? 'We don’t know the starting point of this flight. Imagine standing at the end of a runway. A striped windsock stretches out, showing pilots which way the air is moving.'
        : 'Where will it land? We don’t have a confirmed destination. Imagine the runway lights from the cockpit, two lines of tiny dots opening out as the ground draws closer.');
  return [
    opening,
    history[f.type] ||
      'Early pilots found their way by looking for rivers and railway lines. Today a satellite signal can help a pilot find a position even when the ground is hidden.',
    endpoint(r.origin, true),
    route[r.origin + '-' + r.destination] ||
      'Before radio navigation, some night routes were marked by chains of bright beacons. A pilot would look for the next light before leaving the last one behind.',
    endpoint(r.destination, false),
    f.group === 2
      ? 'Follow the tips of the rotor blades. Can you see the little rotor at the tail? On many helicopters it stops the body turning the other way.'
      : 'Hold up a thumb and hide the aircraft from sight. Now move your thumb away. Which part did you find first, the bright tail, the wings or the line of windows?',
  ];
}
