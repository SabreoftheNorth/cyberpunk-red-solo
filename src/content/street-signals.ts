const starter = [
  ['Verbs', 'Words', 'Shift|Bargain|Fracture|Echo|Disarm|Expose'],
  ['Nouns', 'Words', 'Rooftop|Shipment|Confession|Receiver|Witness|Footprint'],
  [
    'Adjectives',
    'Words',
    'Borrowed|Silent|Counterfeit|Familiar|Vacant|Flooded',
  ],
  [
    'Street encounters',
    'Street',
    'A courier offers you the wrong package.|Two rivals shelter under the same awning.|A driver waits beside an empty van.|A crowd circles a flickering payphone.|A mechanic waves you down from a balcony.|A stranger is wearing your coat.',
  ],
  [
    'Complications',
    'Story',
    'A familiar face is on the security feed.|The payment has already been collected.|The exit locks from the outside.|Your contact is being followed.|A rival arrives with the same instructions.|The evidence points back to the client.',
  ],
  [
    'Scene details',
    'Street',
    'A radio plays yesterday’s weather report.|Every clock has stopped at midnight.|One elevator has a handwritten floor number.|A cold draft rises from the service hatch.|Someone has taped over every camera.|A child’s drawing marks a hidden door.',
  ],
] as const;
export const starterPack = {
  id: 'solo.street-signals',
  title: 'Street Signals',
  version: 1,
  schemaVersion: 1,
  classification: 'custom',
  tables: starter.map(([title, category, text], j) => ({
    id: 'solo.street-signals.' + j,
    version: 1,
    title,
    category,
    source: 'Street Signals · Original prompts · unofficial',
    expression: { count: 1, sides: 6, modifier: 0 },
    entries: text
      .split('|')
      .map((text, k) => ({ id: 'e' + k, min: k + 1, max: k + 1, text })),
  })),
};
