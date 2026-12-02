// The exact texts LAMBAT sends. Every text starts with "LAMBAT:" so people can recognise it,
// and the gateway number can be saved as "LAMBAT Alerts".

export const SMS_BUYER_APPROVED =
  "LAMBAT: Aprubado na ang iyong buyer account. Mag-log in para makita ang mga available na huli.";

export const SMS_FISHERFOLK_APPROVED =
  "LAMBAT: Aprubado na ang iyong kahilingang makipag-ugnayan sa mga mamimili. Buksan ang LAMBAT at pumunta sa Mamimili.";

export const SMS_WELCOME =
  "LAMBAT: Kumusta! I-save ang numerong ito bilang LAMBAT Alerts para madali mong makilala ang mga abiso at paalala mula sa amin.";

// Characters in the basic GSM-7 alphabet. A single character outside it (a curly quote, an emoji)
// switches the whole text to UCS-2, which cuts a segment from 160 to 70 characters.
const GSM7 = new Set(
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà",
);

const REPLACE: Record<string, string> = {
  "\u2018": "'", "\u2019": "'", "\u201C": '"', "\u201D": '"', "\u2013": "-", "\u2014": "-",
  "\u2026": "...", "\u00A0": " ", "\t": " ",
};

// Make a text safe for the SMS alphabet: swap look-alike punctuation, drop accents, drop what is left over.
export function toSmsSafe(text: string): string {
  let out = "";
  for (const ch of text.normalize("NFC")) {
    if (REPLACE[ch] !== undefined) out += REPLACE[ch];
    else if (GSM7.has(ch)) out += ch;
    else {
      const base = ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      out += [...base].every((c) => GSM7.has(c)) ? base : "";
    }
  }
  return out.replace(/[ ]{2,}/g, " ").trim();
}

// What the person is told about a catch: the local name when there is one (fisherfolk know "galunggong"),
// else the English name. Fails soft to "huli" so a missing species never blocks the text.
export function speciesLabel(sp: { englishName?: string | null; localNames?: string[] | null } | null | undefined): string {
  const name = sp?.localNames?.find((n) => n && n.trim()) ?? sp?.englishName ?? "";
  const clean = toSmsSafe(name).toLowerCase();
  return clean || "huli";
}

// The timer is only an estimate, so the text never says the fish is spoiled.
export const smsCatchExpiry = (species: string) =>
  `LAMBAT: Tapos na ang tinatayang oras para sa iyong huling ${species}. Buksan ang LAMBAT kapag may internet na.`;

const MAX_ADVISORY_SMS = 300; // two segments at most

// An admin's advisory as one short text. The Filipino version is used when the admin wrote both parts of it.
export function smsAdvisory(a: { title: string; body: string; titleFil?: string | null; bodyFil?: string | null }): string {
  const fil = !!(a.titleFil?.trim() && a.bodyFil?.trim());
  const title = toSmsSafe(fil ? a.titleFil! : a.title).replace(/[.:!?\s]+$/, "");
  const body = toSmsSafe(fil ? a.bodyFil! : a.body);
  const full = `LAMBAT: ${title}. ${body}`.replace(/\s+/g, " ").trim();
  if (full.length <= MAX_ADVISORY_SMS) return full;
  const tail = "... Buksan ang LAMBAT para sa buong abiso.";
  const room = MAX_ADVISORY_SMS - tail.length;
  const cut = full.slice(0, room);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), room - 20)).trimEnd()}${tail}`;
}
