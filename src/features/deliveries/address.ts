/**
 * The server sends one line: "street, line2, city, postcode, district, country". Splits it into the
 * street and the area (the city), which is how a round of deliveries is thought about.
 */
export function splitAddress(address = '', district?: string): { street: string; area: string } {
  const raw = address.split(',').map((p) => p.trim()).filter((p) => p && p.toLowerCase() !== 'sri lanka');
  const postcodeAt = raw.findIndex((p) => /^\d{5}$/.test(p));
  const seen = new Set<string>();
  const parts = raw.filter((p) => {
    const key = p.toLowerCase();
    if (/^\d{5}$/.test(p) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (parts.length === 0) return { street: address, area: district ?? '' };

  // The city is what sits before the postcode, or before the district when there is no postcode.
  let area = postcodeAt > 0 ? raw[postcodeAt - 1] : '';
  // The city and district often share a name ("..., Kandy, Kandy"): that name is the area.
  if (!area && district && raw.filter((p) => p.toLowerCase() === district.toLowerCase()).length > 1) area = district;
  if (!area) {
    const last = parts[parts.length - 1];
    const lastIsDistrict = !!district && last.toLowerCase() === district.toLowerCase();
    area = lastIsDistrict && parts.length > 2 ? parts[parts.length - 2] : last;
  }
  const at = parts.findIndex((p) => p.toLowerCase() === area.toLowerCase());
  const street = at > 0 ? parts.slice(0, at).join(', ') : parts[0];
  return { street, area };
}

/** 0772781324 → 077 278 1324; anything else is shown as stored. */
export function formatPhone(phone: string): string {
  return /^0\d{9}$/.test(phone) ? `${phone.slice(0, 3)} ${phone.slice(3, 6)} ${phone.slice(6)}` : phone;
}
