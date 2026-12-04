// Filipino text for the value-added pathways in lib/pathways.ts.
// The English text in pathways.ts stays the source (the app compares against it, for example the ice check),
// and this file only changes what is shown. A text with no entry here is shown in English.
import type { Lang } from './settings'

const FIL: Record<string, string> = {
  /* "Required conditions" and "Do not do this if" */
  'Bled and gutted early': 'Pinadugo at tinanggalan ng bituka nang maaga',
  'Brined and smoked until cooked through': 'Binabad sa tubig-alat at pinausukan hanggang lubusang maluto',
  'Brined in clean salt water': 'Binabad sa malinis na tubig-alat',
  'Brined or salted right away': 'Agad na binabad sa tubig-alat o inasnan',
  'Clean, covered containers': 'Malinis at may takip na lalagyan',
  'Cleaned': 'Nilinis',
  'Cooked for many hours until fully done and bones are soft': 'Niluto nang ilang oras hanggang lubusang maluto at lumambot ang mga buto',
  'Cooked thoroughly the same day': 'Lubusang niluto sa mismong araw ding iyon',
  'Cooked until fully done': 'Niluto hanggang lubusang maluto',
  'Cooled quickly and stored cold': 'Mabilis na pinalamig at iniimbak nang malamig',
  'Cooled quickly and stored cold or eaten the same day': 'Mabilis na pinalamig at iniimbak nang malamig, o kinain sa mismong araw',
  'Correct fish-to-salt ratio': 'Tamang timpla ng isda at asin',
  'Cut into small pieces': 'Hiniwa sa maliliit na piraso',
  'Cut into thin pieces': 'Hiniwa sa manipis na piraso',
  'Dried on clean racks in dry sunny weather': 'Pinatuyo sa malinis na sampayan (rack) sa tuyo at maaraw na panahon',
  'Dried on clean racks off the ground': 'Pinatuyo sa malinis na sampayan (rack) na hindi nakadikit sa lupa',
  'Dry sunny weather': 'Tuyo at maaraw na panahon',
  'Enough salt available': 'May sapat na asin',
  'Fermented in a cool, shaded place': 'Binuburo sa malamig at malilim na lugar',
  'Fish kept warm for long': 'Isdang matagal na nasa mainit na lugar',
  'Fish kept warm or in the sun for long': 'Isdang matagal na nasa init o arawan',
  'Fish left in the sun or warm': 'Isdang naiwan sa araw o sa init',
  'Fish not iced or already soft': 'Isdang hindi nalagyan ng yelo o malambot na',
  'Fresh smell': 'Sariwang amoy',
  'Fresh smell, firm flesh': 'Sariwang amoy at matigas ang laman',
  'Gutted and cleaned': 'Tinanggalan ng bituka at nilinis',
  'Gutted and cleaned quickly': 'Mabilis na tinanggalan ng bituka at nilinis',
  'Gutted and washed in clean water': 'Tinanggalan ng bituka at hinugasan sa malinis na tubig',
  'Gutted early': 'Tinanggalan ng bituka nang maaga',
  'Ice or chilling history unknown': 'Hindi alam kung nalagyan ng yelo o napalamig',
  'Kept on ice from landing': 'Nakayelo mula pagdaong',
  'Kept on ice or in shade until processing': 'Nakayelo o nasa lilim hanggang sa pagproseso',
  'No ice used or storage unknown': 'Walang yelo o hindi alam kung paano iniimbak',
  'No way to keep the cooked product cold': 'Walang paraan para panatilihing malamig ang lutong produkto',
  'Off-smell': 'Mabahong amoy',
  'Off-smell before salting': 'Mabahong amoy bago asnan',
  'Off-smell or soft belly': 'Mabahong amoy o malambot ang tiyan',
  'Off-smell or soft flesh': 'Mabahong amoy o malambot ang laman',
  'Off-smell, slimy skin or soft flesh': 'Mabahong amoy, malagkit na balat o malambot ang laman',
  'Processed the same day': 'Naproseso sa mismong araw ding iyon',
  'Rain forecast': 'May inaasahang ulan',
  'Salt not available': 'Walang asin',
  'Salted at once': 'Agad na inasnan',
  'Salted or brined right away': 'Agad na inasnan o binabad sa tubig-alat',
  'Smoked and cooked through': 'Pinausukan at lubusang naluto',
  'Smoked with proper wood and a clean smokehouse': 'Pinausukan gamit ang tamang kahoy at malinis na pausukan',
  'Soft belly, off-smell or bloody gills': 'Malambot ang tiyan, mabahong amoy o duguang hasang',
  'Washed in clean water': 'Hinugasan sa malinis na tubig',
  'Whole fish very fresh': 'Buong isda na napakasariwa',

  /* the short line under a product name */
  'brined and smoked': 'binabad sa tubig-alat at pinausukan',
  'cooked in vinegar, salt and spices': 'niluto sa suka, asin at pampalasa',
  'cut, salted, dried': 'hiniwa, inasnan, pinatuyo',
  'long-cooked in salt and kamias': 'matagal na niluto sa asin at kamias',
  'salt-fermented fish': 'isdang binuro sa asin',
  'salted-dried': 'inasnan at pinatuyo',
  'smoked steaks or slices': 'pinausukang hiwa o steak',
  'smoked, cut into small pieces': 'pinausukan, hiniwa sa maliliit na piraso',
  'split, salted, sun-dried': 'biniyak, inasnan, pinatuyo sa araw',
  'whole salted-dried': 'buong isdang inasnan at pinatuyo',

  /* "Wording shown to user" */
  'Potential value-added pathway: bagoong isda. Mix fresh fish with plenty of salt in a clean covered jar. Do not use fish that is already soft or smells bad.':
    'Posibleng produktong may dagdag-halaga: bagoong isda. Haluan ng maraming asin ang sariwang isda sa malinis na garapon na may takip. Huwag gamitin ang isdang malambot na o mabaho.',
  'Potential value-added pathway: daing. Only for fish kept on ice since landing. Cut thin, salt right away and dry in the sun.':
    'Posibleng produktong may dagdag-halaga: daing. Para lamang sa isdang nakayelo mula pagdaong. Hiwaing manipis, agad na asnan at patuyuin sa araw.',
  'Potential value-added pathway: daing. Split, wash, salt and dry in the sun. Only do this if the fish is still fresh and the weather is dry.':
    'Posibleng produktong may dagdag-halaga: daing. Biyakin, hugasan, asnan at patuyuin sa araw. Gawin lamang ito kung sariwa pa ang isda at tuyo ang panahon.',
  'Potential value-added pathway: paksiw. Cook the cleaned fish fully in vinegar, salt and ginger. Eat the same day or keep it cold.':
    'Posibleng produktong may dagdag-halaga: paksiw. Lutuin nang lubusan ang nilinis na isda sa suka, asin at luya. Kainin sa araw ding iyon o panatilihing malamig.',
  'Potential value-added pathway: paksiw. Cook the fish fully in vinegar and salt on the same day. Only use fish that was kept on ice.':
    'Posibleng produktong may dagdag-halaga: paksiw. Lutuin nang lubusan ang isda sa suka at asin sa araw ding iyon. Gamitin lamang ang isdang nakayelo.',
  'Potential value-added pathway: sinaing na tulingan. Cook the cleaned fish slowly with salt and kamias until fully done. Only use fish that was kept on ice. Keep it cold.':
    'Posibleng produktong may dagdag-halaga: sinaing na tulingan. Dahan-dahang lutuin ang nilinis na isda na may asin at kamias hanggang lubusang maluto. Gamitin lamang ang isdang nakayelo. Panatilihing malamig.',
  'Potential value-added pathway: smoked tinapa. Only for fish kept on ice since landing. Cut into small pieces, brine and smoke until cooked through.':
    'Posibleng produktong may dagdag-halaga: pinausukang tinapa. Para lamang sa isdang nakayelo mula pagdaong. Hiwain sa maliliit na piraso, ibabad sa tubig-alat at pausukan hanggang lubusang maluto.',
  'Potential value-added pathway: tinapa. Clean, soak in brine, then smoke until cooked through. Use only very fresh fish that was kept cold.':
    'Posibleng produktong may dagdag-halaga: tinapa. Linisin, ibabad sa tubig-alat, saka pausukan hanggang lubusang maluto. Gamitin lamang ang napakasariwang isdang pinanatiling malamig.',
  'Potential value-added pathway: tinapa. Only for fish kept on ice since landing. Clean, brine and smoke until cooked through.':
    'Posibleng produktong may dagdag-halaga: tinapa. Para lamang sa isdang nakayelo mula pagdaong. Linisin, ibabad sa tubig-alat at pausukan hanggang lubusang maluto.',
  'Potential value-added pathway: tinapa. Only for fish kept on ice since landing. Cut small, brine and smoke until cooked through.':
    'Posibleng produktong may dagdag-halaga: tinapa. Para lamang sa isdang nakayelo mula pagdaong. Hiwain nang maliliit, ibabad sa tubig-alat at pausukan hanggang lubusang maluto.',
  'Potential value-added pathway: tuyo. Clean, salt and dry on a raised rack in the sun. Do not use fish that smells bad.':
    'Posibleng produktong may dagdag-halaga: tuyo. Linisin, asnan at patuyuin sa nakataas na sampayan (rack) sa araw. Huwag gamitin ang isdang mabaho.',
  'Potential value-added pathway: tuyo. Salt the fresh whole fish and dry on a raised rack in the sun. Do not use fish that is soft or smells bad.':
    'Posibleng produktong may dagdag-halaga: tuyo. Asnan ang sariwang buong isda at patuyuin sa nakataas na sampayan (rack) sa araw. Huwag gamitin ang isdang malambot o mabaho.',
  'Potential value-added pathway: tuyo. Soak in salt brine, then dry on a raised rack in the sun. Do not use fish that smells bad.':
    'Posibleng produktong may dagdag-halaga: tuyo. Ibabad sa tubig-alat, saka patuyuin sa nakataas na sampayan (rack) sa araw. Huwag gamitin ang isdang mabaho.',
}

// the text in the chosen language; anything without a Filipino version stays in English
export const pathText = (text: string, lang: Lang) => (lang === 'fil' ? FIL[text] ?? text : text)