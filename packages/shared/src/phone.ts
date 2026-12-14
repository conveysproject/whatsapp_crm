// Country calling codes and pure phone helpers shared by apps/web and apps/api.

export interface CountryDialCode {
  iso: string;
  name: string;
  dialCode: string;
}

export const DEFAULT_COUNTRY_ISO = "IN";
export const DEFAULT_DIAL_CODE = "+91";

/** Sovereign countries and territories with ITU-T E.164 calling codes (popular markets sorted first, then alphabetical). */
export const COUNTRY_DIAL_CODES: readonly CountryDialCode[] = [
  { iso: "IN", name: "India", dialCode: "+91" },
  { iso: "US", name: "United States", dialCode: "+1" },
  { iso: "GB", name: "United Kingdom", dialCode: "+44" },
  { iso: "AE", name: "United Arab Emirates", dialCode: "+971" },
  { iso: "SG", name: "Singapore", dialCode: "+65" },
  { iso: "SA", name: "Saudi Arabia", dialCode: "+966" },
  { iso: "AU", name: "Australia", dialCode: "+61" },
  { iso: "CA", name: "Canada", dialCode: "+1" },
  { iso: "DE", name: "Germany", dialCode: "+49" },
  { iso: "AF", name: "Afghanistan", dialCode: "+93" },
  { iso: "AL", name: "Albania", dialCode: "+355" },
  { iso: "DZ", name: "Algeria", dialCode: "+213" },
  { iso: "AD", name: "Andorra", dialCode: "+376" },
  { iso: "AO", name: "Angola", dialCode: "+244" },
  { iso: "AG", name: "Antigua and Barbuda", dialCode: "+1268" },
  { iso: "AR", name: "Argentina", dialCode: "+54" },
  { iso: "AM", name: "Armenia", dialCode: "+374" },
  { iso: "AW", name: "Aruba", dialCode: "+297" },
  { iso: "AT", name: "Austria", dialCode: "+43" },
  { iso: "AZ", name: "Azerbaijan", dialCode: "+994" },
  { iso: "BS", name: "Bahamas", dialCode: "+1242" },
  { iso: "BH", name: "Bahrain", dialCode: "+973" },
  { iso: "BD", name: "Bangladesh", dialCode: "+880" },
  { iso: "BB", name: "Barbados", dialCode: "+1246" },
  { iso: "BY", name: "Belarus", dialCode: "+375" },
  { iso: "BE", name: "Belgium", dialCode: "+32" },
  { iso: "BZ", name: "Belize", dialCode: "+501" },
  { iso: "BJ", name: "Benin", dialCode: "+229" },
  { iso: "BM", name: "Bermuda", dialCode: "+1441" },
  { iso: "BT", name: "Bhutan", dialCode: "+975" },
  { iso: "BO", name: "Bolivia", dialCode: "+591" },
  { iso: "BA", name: "Bosnia and Herzegovina", dialCode: "+387" },
  { iso: "BW", name: "Botswana", dialCode: "+267" },
  { iso: "BR", name: "Brazil", dialCode: "+55" },
  { iso: "BN", name: "Brunei", dialCode: "+673" },
  { iso: "BG", name: "Bulgaria", dialCode: "+359" },
  { iso: "BF", name: "Burkina Faso", dialCode: "+226" },
  { iso: "BI", name: "Burundi", dialCode: "+257" },
  { iso: "KH", name: "Cambodia", dialCode: "+855" },
  { iso: "CM", name: "Cameroon", dialCode: "+237" },
  { iso: "CV", name: "Cape Verde", dialCode: "+238" },
  { iso: "KY", name: "Cayman Islands", dialCode: "+1345" },
  { iso: "CF", name: "Central African Republic", dialCode: "+236" },
  { iso: "TD", name: "Chad", dialCode: "+235" },
  { iso: "CL", name: "Chile", dialCode: "+56" },
  { iso: "CN", name: "China", dialCode: "+86" },
  { iso: "CO", name: "Colombia", dialCode: "+57" },
  { iso: "KM", name: "Comoros", dialCode: "+269" },
  { iso: "CG", name: "Congo", dialCode: "+242" },
  { iso: "CD", name: "Congo (DRC)", dialCode: "+243" },
  { iso: "CR", name: "Costa Rica", dialCode: "+506" },
  { iso: "CI", name: "Cote d'Ivoire", dialCode: "+225" },
  { iso: "HR", name: "Croatia", dialCode: "+385" },
  { iso: "CU", name: "Cuba", dialCode: "+53" },
  { iso: "CY", name: "Cyprus", dialCode: "+357" },
  { iso: "CZ", name: "Czech Republic", dialCode: "+420" },
  { iso: "DK", name: "Denmark", dialCode: "+45" },
  { iso: "DJ", name: "Djibouti", dialCode: "+253" },
  { iso: "DM", name: "Dominica", dialCode: "+1767" },
  { iso: "DO", name: "Dominican Republic", dialCode: "+1809" },
  { iso: "EC", name: "Ecuador", dialCode: "+593" },
  { iso: "EG", name: "Egypt", dialCode: "+20" },
  { iso: "SV", name: "El Salvador", dialCode: "+503" },
  { iso: "GQ", name: "Equatorial Guinea", dialCode: "+240" },
  { iso: "ER", name: "Eritrea", dialCode: "+291" },
  { iso: "EE", name: "Estonia", dialCode: "+372" },
  { iso: "SZ", name: "Eswatini", dialCode: "+268" },
  { iso: "ET", name: "Ethiopia", dialCode: "+251" },
  { iso: "FJ", name: "Fiji", dialCode: "+679" },
  { iso: "FI", name: "Finland", dialCode: "+358" },
  { iso: "FR", name: "France", dialCode: "+33" },
  { iso: "GA", name: "Gabon", dialCode: "+241" },
  { iso: "GM", name: "Gambia", dialCode: "+220" },
  { iso: "GE", name: "Georgia", dialCode: "+995" },
  { iso: "GH", name: "Ghana", dialCode: "+233" },
  { iso: "GI", name: "Gibraltar", dialCode: "+350" },
  { iso: "GR", name: "Greece", dialCode: "+30" },
  { iso: "GL", name: "Greenland", dialCode: "+299" },
  { iso: "GD", name: "Grenada", dialCode: "+1473" },
  { iso: "GT", name: "Guatemala", dialCode: "+502" },
  { iso: "GN", name: "Guinea", dialCode: "+224" },
  { iso: "GW", name: "Guinea-Bissau", dialCode: "+245" },
  { iso: "GY", name: "Guyana", dialCode: "+592" },
  { iso: "HT", name: "Haiti", dialCode: "+509" },
  { iso: "HN", name: "Honduras", dialCode: "+504" },
  { iso: "HK", name: "Hong Kong", dialCode: "+852" },
  { iso: "HU", name: "Hungary", dialCode: "+36" },
  { iso: "IS", name: "Iceland", dialCode: "+354" },
  { iso: "ID", name: "Indonesia", dialCode: "+62" },
  { iso: "IR", name: "Iran", dialCode: "+98" },
  { iso: "IQ", name: "Iraq", dialCode: "+964" },
  { iso: "IE", name: "Ireland", dialCode: "+353" },
  { iso: "IL", name: "Israel", dialCode: "+972" },
  { iso: "IT", name: "Italy", dialCode: "+39" },
  { iso: "JM", name: "Jamaica", dialCode: "+1876" },
  { iso: "JP", name: "Japan", dialCode: "+81" },
  { iso: "JO", name: "Jordan", dialCode: "+962" },
  { iso: "KZ", name: "Kazakhstan", dialCode: "+7" },
  { iso: "KE", name: "Kenya", dialCode: "+254" },
  { iso: "KI", name: "Kiribati", dialCode: "+686" },
  { iso: "XK", name: "Kosovo", dialCode: "+383" },
  { iso: "KW", name: "Kuwait", dialCode: "+965" },
  { iso: "KG", name: "Kyrgyzstan", dialCode: "+996" },
  { iso: "LA", name: "Laos", dialCode: "+856" },
  { iso: "LV", name: "Latvia", dialCode: "+371" },
  { iso: "LB", name: "Lebanon", dialCode: "+961" },
  { iso: "LS", name: "Lesotho", dialCode: "+266" },
  { iso: "LR", name: "Liberia", dialCode: "+231" },
  { iso: "LY", name: "Libya", dialCode: "+218" },
  { iso: "LI", name: "Liechtenstein", dialCode: "+423" },
  { iso: "LT", name: "Lithuania", dialCode: "+370" },
  { iso: "LU", name: "Luxembourg", dialCode: "+352" },
  { iso: "MO", name: "Macau", dialCode: "+853" },
  { iso: "MG", name: "Madagascar", dialCode: "+261" },
  { iso: "MW", name: "Malawi", dialCode: "+265" },
  { iso: "MY", name: "Malaysia", dialCode: "+60" },
  { iso: "MV", name: "Maldives", dialCode: "+960" },
  { iso: "ML", name: "Mali", dialCode: "+223" },
  { iso: "MT", name: "Malta", dialCode: "+356" },
  { iso: "MH", name: "Marshall Islands", dialCode: "+692" },
  { iso: "MR", name: "Mauritania", dialCode: "+222" },
  { iso: "MU", name: "Mauritius", dialCode: "+230" },
  { iso: "MX", name: "Mexico", dialCode: "+52" },
  { iso: "FM", name: "Micronesia", dialCode: "+691" },
  { iso: "MD", name: "Moldova", dialCode: "+373" },
  { iso: "MC", name: "Monaco", dialCode: "+377" },
  { iso: "MN", name: "Mongolia", dialCode: "+976" },
  { iso: "ME", name: "Montenegro", dialCode: "+382" },
  { iso: "MA", name: "Morocco", dialCode: "+212" },
  { iso: "MZ", name: "Mozambique", dialCode: "+258" },
  { iso: "MM", name: "Myanmar", dialCode: "+95" },
  { iso: "NA", name: "Namibia", dialCode: "+264" },
  { iso: "NR", name: "Nauru", dialCode: "+674" },
  { iso: "NP", name: "Nepal", dialCode: "+977" },
  { iso: "NL", name: "Netherlands", dialCode: "+31" },
  { iso: "NZ", name: "New Zealand", dialCode: "+64" },
  { iso: "NI", name: "Nicaragua", dialCode: "+505" },
  { iso: "NE", name: "Niger", dialCode: "+227" },
  { iso: "NG", name: "Nigeria", dialCode: "+234" },
  { iso: "MK", name: "North Macedonia", dialCode: "+389" },
  { iso: "NO", name: "Norway", dialCode: "+47" },
  { iso: "OM", name: "Oman", dialCode: "+968" },
  { iso: "PK", name: "Pakistan", dialCode: "+92" },
  { iso: "PW", name: "Palau", dialCode: "+680" },
  { iso: "PS", name: "Palestine", dialCode: "+970" },
  { iso: "PA", name: "Panama", dialCode: "+507" },
  { iso: "PG", name: "Papua New Guinea", dialCode: "+675" },
  { iso: "PY", name: "Paraguay", dialCode: "+595" },
  { iso: "PE", name: "Peru", dialCode: "+51" },
  { iso: "PH", name: "Philippines", dialCode: "+63" },
  { iso: "PL", name: "Poland", dialCode: "+48" },
  { iso: "PT", name: "Portugal", dialCode: "+351" },
  { iso: "PR", name: "Puerto Rico", dialCode: "+1787" },
  { iso: "QA", name: "Qatar", dialCode: "+974" },
  { iso: "RO", name: "Romania", dialCode: "+40" },
  { iso: "RU", name: "Russia", dialCode: "+7" },
  { iso: "RW", name: "Rwanda", dialCode: "+250" },
  { iso: "KN", name: "Saint Kitts and Nevis", dialCode: "+1869" },
  { iso: "LC", name: "Saint Lucia", dialCode: "+1758" },
  { iso: "VC", name: "Saint Vincent and the Grenadines", dialCode: "+1784" },
  { iso: "WS", name: "Samoa", dialCode: "+685" },
  { iso: "SM", name: "San Marino", dialCode: "+378" },
  { iso: "ST", name: "Sao Tome and Principe", dialCode: "+239" },
  { iso: "SN", name: "Senegal", dialCode: "+221" },
  { iso: "RS", name: "Serbia", dialCode: "+381" },
  { iso: "SC", name: "Seychelles", dialCode: "+248" },
  { iso: "SL", name: "Sierra Leone", dialCode: "+232" },
  { iso: "SK", name: "Slovakia", dialCode: "+421" },
  { iso: "SI", name: "Slovenia", dialCode: "+386" },
  { iso: "SB", name: "Solomon Islands", dialCode: "+677" },
  { iso: "SO", name: "Somalia", dialCode: "+252" },
  { iso: "ZA", name: "South Africa", dialCode: "+27" },
  { iso: "KR", name: "South Korea", dialCode: "+82" },
  { iso: "SS", name: "South Sudan", dialCode: "+211" },
  { iso: "ES", name: "Spain", dialCode: "+34" },
  { iso: "LK", name: "Sri Lanka", dialCode: "+94" },
  { iso: "SD", name: "Sudan", dialCode: "+249" },
  { iso: "SR", name: "Suriname", dialCode: "+597" },
  { iso: "SE", name: "Sweden", dialCode: "+46" },
  { iso: "CH", name: "Switzerland", dialCode: "+41" },
  { iso: "SY", name: "Syria", dialCode: "+963" },
  { iso: "TW", name: "Taiwan", dialCode: "+886" },
  { iso: "TJ", name: "Tajikistan", dialCode: "+992" },
  { iso: "TZ", name: "Tanzania", dialCode: "+255" },
  { iso: "TH", name: "Thailand", dialCode: "+66" },
  { iso: "TL", name: "Timor-Leste", dialCode: "+670" },
  { iso: "TG", name: "Togo", dialCode: "+228" },
  { iso: "TO", name: "Tonga", dialCode: "+676" },
  { iso: "TT", name: "Trinidad and Tobago", dialCode: "+1868" },
  { iso: "TN", name: "Tunisia", dialCode: "+216" },
  { iso: "TR", name: "Turkey", dialCode: "+90" },
  { iso: "TM", name: "Turkmenistan", dialCode: "+993" },
  { iso: "TV", name: "Tuvalu", dialCode: "+688" },
  { iso: "UG", name: "Uganda", dialCode: "+256" },
  { iso: "UA", name: "Ukraine", dialCode: "+380" },
  { iso: "UY", name: "Uruguay", dialCode: "+598" },
  { iso: "UZ", name: "Uzbekistan", dialCode: "+998" },
  { iso: "VU", name: "Vanuatu", dialCode: "+678" },
  { iso: "VE", name: "Venezuela", dialCode: "+58" },
  { iso: "VN", name: "Vietnam", dialCode: "+84" },
  { iso: "YE", name: "Yemen", dialCode: "+967" },
  { iso: "ZM", name: "Zambia", dialCode: "+260" },
  { iso: "ZW", name: "Zimbabwe", dialCode: "+263" },
];

const BY_ISO = new Map<string, CountryDialCode>(COUNTRY_DIAL_CODES.map((c) => [c.iso, c]));

export function findCountryByIso(iso: string | null | undefined): CountryDialCode | undefined {
  if (!iso) return undefined;
  return BY_ISO.get(iso.trim().toUpperCase());
}

/**
 * Combines a country calling code (e.g. "+91") and a local mobile input into an E.164-like string.
 * If the user pasted a number starting with "+", respects that full international number directly.
 */
export function combineCountryAndPhone(dialCode: string, localPhone: string): string {
  const raw = localPhone.trim();
  if (!raw) return "";
  if (raw.startsWith("+")) {
    const digits = raw.replace(/\D/g, "");
    return digits ? `+${digits}` : "";
  }
  const ccDigits = dialCode.replace(/\D/g, "");
  const localDigits = raw.replace(/\D/g, "");
  if (!ccDigits || !localDigits) return "";
  return `+${ccDigits}${localDigits}`;
}

/** True when the candidate matches ITU-T E.164 shape (+ followed by 7-15 digits, first digit 1-9). */
export function isPlausiblePhoneDigits(e164: string): boolean {
  return /^\+[1-9]\d{6,14}$/.test(e164);
}

/** Masks an E.164 number for safe display/logs (keeps prefix + last 4 digits, e.g. +91******3210). */
export function maskPhoneE164(phoneE164: string): string {
  const s = phoneE164.trim();
  if (s.length <= 6) return "***";
  const prefixLen = Math.min(3, s.length - 4);
  return `${s.slice(0, prefixLen)}${"*".repeat(s.length - prefixLen - 4)}${s.slice(-4)}`;
}
