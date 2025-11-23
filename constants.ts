import { Topic } from './types';

// Hungarian Chemistry Curriculum Structure
export const CURRICULUM: Topic[] = [
  {
    id: 'general-chem',
    title: 'Általános Kémia',
    subTopics: [
      { id: 'atoms', title: 'Az atomok felépítése és az elemi részecskék' },
      { id: 'periodic-table', title: 'A periódusos rendszer és periodikus tulajdonságok' },
      { id: 'bonds', title: 'Kémiai kötések (Elsőrendű és másodrendű)' },
      { id: 'states', title: 'Halmazállapotok és rácsok típusai' },
      { id: 'solutions', title: 'Oldatok és elegyek, koncentrációk' },
      { id: 'thermo', title: 'Termokémia és reakcióhő' },
      { id: 'kinetics', title: 'Reakciókinetika és egyensúlyok' },
      { id: 'acid-base', title: 'Sav-bázis elméletek és pH számítás' },
      { id: 'redox', title: 'Redox-reakciók és elektrokémia' },
    ],
  },
  {
    id: 'inorganic-chem',
    title: 'Szervetlen Kémia',
    subTopics: [
      { id: 'hydrogen', title: 'A hidrogén és a nemesgázok' },
      { id: 'halogens', title: 'A halogének és vegyületeik' },
      { id: 'oxygen-group', title: 'Az oxigéncsoport elemei' },
      { id: 'nitrogen-group', title: 'A nitrogéncsoport elemei' },
      { id: 'carbon-group', title: 'A széncsoport elemei' },
      { id: 'metals-light', title: 'Könnyűfémek (s-mező)' },
      { id: 'metals-heavy', title: 'Nehézfémek és átmenetifémek (d-mező)' },
    ],
  },
  {
    id: 'organic-chem',
    title: 'Szerves Kémia',
    subTopics: [
      { id: 'hydrocarbons', title: 'Szénhidrogének (Alkánok, Alkének, Alkinek, Aromások)' },
      { id: 'halogen-derivatives', title: 'Halogénezett szénhidrogének' },
      { id: 'oxygen-compounds', title: 'Oxigéntartalmú szerves vegyületek (Alkoholok, Éterek, Oxovegyületek)' },
      { id: 'acids-esters', title: 'Karbonsavak és észterek' },
      { id: 'nitrogen-compounds', title: 'Nitrogéntartalmú vegyületek (Aminok, Amidok)' },
      { id: 'carbohydrates', title: 'Szénhidrátok' },
      { id: 'amino-acids', title: 'Aminosavak és fehérjék' },
      { id: 'nucleic-acids', title: 'Nukleinsavak' },
      { id: 'plastics', title: 'Műanyagok és polimerek' },
    ],
  },
  {
    id: 'calculations',
    title: 'Számítási Feladatok (Érettségi)',
    subTopics: [
      { id: 'calc-basic', title: 'Alapvető sztöchiometria' },
      { id: 'calc-solutions', title: 'Oldatkészítés és keverési egyenlet' },
      { id: 'calc-gas', title: 'Gáztörvények alkalmazása' },
      { id: 'calc-equilibrium', title: 'Egyensúlyi számítások' },
      { id: 'calc-ph', title: 'pH és titrálási görbék számítása' },
      { id: 'calc-electro', title: 'Elektrokémiai számítások' },
    ],
  },
];