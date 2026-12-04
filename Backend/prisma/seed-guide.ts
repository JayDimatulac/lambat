import "dotenv/config";
import { prisma } from "../src/db";

// Shortfin scad / Daing, from DOST-ITDI Livelihood Technology Series 19 (table and steps on printed pages 5 and 6).
// Replace every FILL(...) with what the source says. Do not guess: the script refuses to save until none are left.
// Delete any line the source does not support. A second person checks every line against the PDF
// before verified is set to true.

const guide = {
  species: "Shortfin scad",
  product: "Daing",
  description: "Daing is fish that is split open, soaked in salt brine, and dried so it keeps longer.",
  requiresIce: false,
  allowedRisks: ["LOW", "MEDIUM"] as ("LOW" | "MEDIUM")[],
  equipment: [
    "Clean basin for the brine",
    "Knife and chopping board",
    "Drying trays, or a dryer",
    "Clean boxes or plastic bags for packing",
  ],
  ingredients: ["Fresh shortfin scad (galunggong)", "Salt", "Clean water"],
  preparation: [
    "Use fish that is still fresh and has been kept cold.",
    "Clean your hands, tools and trays before you start.",
  ],
  steps: [
    {
      en: "Wash the fish with clean water and drain it.",
      fil: "Hugasan ang isda sa malinis na tubig at patuluin.",
    },
    {
      en: "Split the fish open like a butterfly from head to tail. Take out the gills and the insides, then wash well to remove blood.",
      fil: "Biyakin ang isda na parang paruparo mula ulo hanggang buntot. Alisin ang hasang at lamang-loob, saka hugasang mabuti para matanggal ang dugo.",
    },
    {
      en: "Soak the split fish in salt brine of FILL(brine strength, page 5 table, Decapterus macrosoma row) for FILL(soaking hours, same row).",
      fil: "Ibabad ang biniyak na isda sa tubig-alat na FILL(lakas ng tubig-alat) sa loob ng FILL(oras ng pagbabad).",
    },
    {
      en: "Drain the fish, rinse the salt off the surface with clean water, and drain again.",
      fil: "Patuluin ang isda, banlawan ang asin sa ibabaw gamit ang malinis na tubig, at patuluin muli.",
    },
    {
      en: "Lay the fish skin side down on drying trays. Dry it in the sun, or in a dryer at FILL(first temperature and hours, page 6 step 5) and then at FILL(later temperature and hours) until FILL(the dryness the source asks for).",
      fil: "Ilatag ang isda nang nakababa ang balat sa mga tray na pampatuyo. Patuyuin sa araw, o sa dryer sa FILL(unang temperatura at oras) at pagkatapos sa FILL(sumunod na temperatura at oras) hanggang FILL(antas ng pagkatuyo ayon sa pinagmulan).",
    },
    {
      en: "Let the dried fish cool at room temperature for at least FILL(hours, page 6 step 6).",
      fil: "Hayaang lumamig ang pinatuyong isda sa temperatura ng silid nang hindi bababa sa FILL(bilang ng oras).",
    },
    {
      en: "Pack the cooled fish in clean, dry containers lined with plastic. Keep it in a cool, dry place. FILL(storage advice, page 6 step 8)",
      fil: "Ilagay ang malamig nang isda sa malinis at tuyong lalagyang may linyang plastik. Itabi sa malamig at tuyong lugar. FILL(payo sa pag-iimbak)",
    },
  ],
  safety: [
    "Use fresh fish only. Never process fish that is already spoiled.",
    "Keep the fish clean and away from flies and dirt while it dries.",
    "This is a short guide. Check the source document, and ask a local BFAR or fisheries office if you are unsure.",
  ],
  sourceTitle: "Fish Processing (Livelihood Technology Series 19)",
  sourceIssuer: "DOST-ITDI",
  sourceVersion: "2nd edition, 2014",
  sourceUrl: "https://www.itdi.dost.gov.ph/images/LivelihoodTechnologyBrochures/19-Fish_Processing.pdf",
  verified: false, // set to true only after a second person has checked every line against the PDF
};

async function main() {
  if (JSON.stringify(guide).includes("FILL(")) {
    console.error("Replace every FILL(...) with text from the source before running.");
    process.exit(1);
  }
  const species = await prisma.species.findFirst({
    where: { englishName: { equals: guide.species, mode: "insensitive" } },
  });
  if (!species) {
    console.error("No species named", guide.species);
    process.exit(1);
  }
  const { species: _name, ...data } = guide;
  await prisma.processingGuide.upsert({
    where: { speciesId_product: { speciesId: species.id, product: guide.product } },
    update: data,
    create: { speciesId: species.id, ...data },
  });
  console.log("Guide saved:", guide.species, "/", guide.product, "| verified =", guide.verified);
}

main().catch(console.error).finally(() => prisma.$disconnect());