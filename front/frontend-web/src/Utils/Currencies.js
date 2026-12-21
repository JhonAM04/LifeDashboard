// Monedas del mundo (ISO 4217), compartido con la app móvil. El servidor (features/Money/Currencies.cs) valida con la misma lista de
// códigos: si se agrega o quita una moneda aquí, hay que hacerlo allá (lo comprueba la prueba de paridad).
//
// Cada fila: [código, nombre en español, símbolo, decimales con los que se muestra]. El símbolo es el código cuando no hay uno
// propio que no se confunda con otra moneda ("$" a secas lo usan veinte países). Los decimales son 0 en las monedas que no usan
// centavos; las que en el estándar tienen 3 (dinar kuwaití...) se muestran con 2, que es como se guardan los montos.
/** @type {[string, string, string, number][]} */
const DATA = [
    ["AED", "Dírham de los Emiratos Árabes Unidos", "AED", 2],
    ["AFN", "Afgani afgano", "AFN", 2],
    ["ALL", "Lek albanés", "ALL", 2],
    ["AMD", "Dram armenio", "AMD", 2],
    ["ANG", "Florín antillano neerlandés", "ANG", 2],
    ["AOA", "Kwanza angoleño", "AOA", 2],
    ["ARS", "Peso argentino", "AR$", 2],
    ["AUD", "Dólar australiano", "A$", 2],
    ["AWG", "Florín arubeño", "AWG", 2],
    ["AZN", "Manat azerbaiyano", "AZN", 2],
    ["BAM", "Marco convertible de Bosnia y Herzegovina", "BAM", 2],
    ["BBD", "Dólar barbadense", "BBD", 2],
    ["BDT", "Taka bangladesí", "BDT", 2],
    ["BGN", "Lev búlgaro", "BGN", 2],
    ["BHD", "Dinar bareiní", "BHD", 2],
    ["BIF", "Franco burundés", "BIF", 0],
    ["BMD", "Dólar bermudeño", "BMD", 2],
    ["BND", "Dólar de Brunéi", "BND", 2],
    ["BOB", "Boliviano", "Bs", 2],
    ["BRL", "Real brasileño", "R$", 2],
    ["BSD", "Dólar bahameño", "BSD", 2],
    ["BTN", "Ngultrum butanés", "BTN", 2],
    ["BWP", "Pula botsuano", "BWP", 2],
    ["BYN", "Rublo bielorruso", "BYN", 2],
    ["BZD", "Dólar beliceño", "BZD", 2],
    ["CAD", "Dólar canadiense", "CA$", 2],
    ["CDF", "Franco congoleño", "CDF", 2],
    ["CHF", "Franco suizo", "CHF", 2],
    ["CLP", "Peso chileno", "CLP$", 0],
    ["CNY", "Yuan chino", "CN¥", 2],
    ["COP", "Peso colombiano", "COL$", 2],
    ["CRC", "Colón costarricense", "₡", 2],
    ["CUP", "Peso cubano", "CUP", 2],
    ["CVE", "Escudo caboverdiano", "CVE", 2],
    ["CZK", "Corona checa", "Kč", 2],
    ["DJF", "Franco yibutiano", "DJF", 0],
    ["DKK", "Corona danesa", "DKK", 2],
    ["DOP", "Peso dominicano", "RD$", 2],
    ["DZD", "Dinar argelino", "DZD", 2],
    ["EGP", "Libra egipcia", "E£", 2],
    ["ERN", "Nakfa eritreo", "ERN", 2],
    ["ETB", "Birr etíope", "ETB", 2],
    ["EUR", "Euro", "€", 2],
    ["FJD", "Dólar fiyiano", "FJD", 2],
    ["FKP", "Libra malvinense", "FKP", 2],
    ["GBP", "Libra esterlina", "£", 2],
    ["GEL", "Lari georgiano", "GEL", 2],
    ["GHS", "Cedi ghanés", "GHS", 2],
    ["GIP", "Libra de Gibraltar", "GIP", 2],
    ["GMD", "Dalasi gambiano", "GMD", 2],
    ["GNF", "Franco guineano", "GNF", 0],
    ["GTQ", "Quetzal guatemalteco", "Q", 2],
    ["GYD", "Dólar guyanés", "GYD", 2],
    ["HKD", "Dólar de Hong Kong", "HK$", 2],
    ["HNL", "Lempira hondureño", "L", 2],
    ["HTG", "Gourde haitiano", "HTG", 2],
    ["HUF", "Forinto húngaro", "Ft", 2],
    ["IDR", "Rupia indonesia", "Rp", 2],
    ["ILS", "Nuevo shéquel israelí", "₪", 2],
    ["INR", "Rupia india", "₹", 2],
    ["IQD", "Dinar iraquí", "IQD", 2],
    ["IRR", "Rial iraní", "IRR", 2],
    ["ISK", "Corona islandesa", "ISK", 0],
    ["JMD", "Dólar jamaiquino", "J$", 2],
    ["JOD", "Dinar jordano", "JOD", 2],
    ["JPY", "Yen japonés", "JP¥", 0],
    ["KES", "Chelín keniano", "KES", 2],
    ["KGS", "Som kirguís", "KGS", 2],
    ["KHR", "Riel camboyano", "KHR", 2],
    ["KMF", "Franco comorense", "KMF", 0],
    ["KPW", "Won norcoreano", "KPW", 2],
    ["KRW", "Won surcoreano", "₩", 0],
    ["KWD", "Dinar kuwaití", "KWD", 2],
    ["KYD", "Dólar de las Islas Caimán", "KYD", 2],
    ["KZT", "Tenge kazajo", "₸", 2],
    ["LAK", "Kip laosiano", "LAK", 2],
    ["LBP", "Libra libanesa", "LBP", 2],
    ["LKR", "Rupia de Sri Lanka", "LKR", 2],
    ["LRD", "Dólar liberiano", "LRD", 2],
    ["LSL", "Loti lesotense", "LSL", 2],
    ["LYD", "Dinar libio", "LYD", 2],
    ["MAD", "Dírham marroquí", "MAD", 2],
    ["MDL", "Leu moldavo", "MDL", 2],
    ["MGA", "Ariary malgache", "MGA", 2],
    ["MKD", "Denar macedonio", "MKD", 2],
    ["MMK", "Kyat birmano", "MMK", 2],
    ["MNT", "Tugrik mongol", "MNT", 2],
    ["MOP", "Pataca de Macao", "MOP", 2],
    ["MRU", "Uguiya mauritano", "MRU", 2],
    ["MUR", "Rupia mauriciana", "MUR", 2],
    ["MVR", "Rufiyaa maldiva", "MVR", 2],
    ["MWK", "Kwacha malauí", "MWK", 2],
    ["MXN", "Peso mexicano", "MX$", 2],
    ["MYR", "Ringgit malasio", "RM", 2],
    ["MZN", "Metical mozambiqueño", "MZN", 2],
    ["NAD", "Dólar namibio", "NAD", 2],
    ["NGN", "Naira nigeriano", "₦", 2],
    ["NIO", "Córdoba nicaragüense", "C$", 2],
    ["NOK", "Corona noruega", "NOK", 2],
    ["NPR", "Rupia nepalí", "NPR", 2],
    ["NZD", "Dólar neozelandés", "NZ$", 2],
    ["OMR", "Rial omaní", "OMR", 2],
    ["PAB", "Balboa panameño", "B/.", 2],
    ["PEN", "Sol peruano", "S/", 2],
    ["PGK", "Kina papú", "PGK", 2],
    ["PHP", "Peso filipino", "₱", 2],
    ["PKR", "Rupia pakistaní", "PKR", 2],
    ["PLN", "Esloti polaco", "zł", 2],
    ["PYG", "Guaraní paraguayo", "₲", 0],
    ["QAR", "Rial catarí", "QAR", 2],
    ["RON", "Leu rumano", "RON", 2],
    ["RSD", "Dinar serbio", "RSD", 2],
    ["RUB", "Rublo ruso", "₽", 2],
    ["RWF", "Franco ruandés", "RWF", 0],
    ["SAR", "Rial saudí", "SAR", 2],
    ["SBD", "Dólar de las Islas Salomón", "SBD", 2],
    ["SCR", "Rupia seychelense", "SCR", 2],
    ["SDG", "Libra sudanesa", "SDG", 2],
    ["SEK", "Corona sueca", "SEK", 2],
    ["SGD", "Dólar singapurense", "S$", 2],
    ["SHP", "Libra de Santa Elena", "SHP", 2],
    ["SLE", "Leone sierraleonés", "SLE", 2],
    ["SOS", "Chelín somalí", "SOS", 2],
    ["SRD", "Dólar surinamés", "SRD", 2],
    ["SSP", "Libra sursudanesa", "SSP", 2],
    ["STN", "Dobra santotomense", "STN", 2],
    ["SVC", "Colón salvadoreño", "SVC", 2],
    ["SYP", "Libra siria", "SYP", 2],
    ["SZL", "Lilangeni esuatiní", "SZL", 2],
    ["THB", "Baht tailandés", "฿", 2],
    ["TJS", "Somoni tayiko", "TJS", 2],
    ["TMT", "Manat turcomano", "TMT", 2],
    ["TND", "Dinar tunecino", "TND", 2],
    ["TOP", "Paanga tongano", "TOP", 2],
    ["TRY", "Lira turca", "₺", 2],
    ["TTD", "Dólar trinitense", "TT$", 2],
    ["TWD", "Nuevo dólar taiwanés", "NT$", 2],
    ["TZS", "Chelín tanzano", "TZS", 2],
    ["UAH", "Grivna ucraniana", "₴", 2],
    ["UGX", "Chelín ugandés", "UGX", 0],
    ["USD", "Dólar estadounidense", "US$", 2],
    ["UYU", "Peso uruguayo", "$U", 2],
    ["UZS", "Som uzbeko", "UZS", 2],
    ["VES", "Bolívar venezolano", "Bs.S", 2],
    ["VND", "Dong vietnamita", "₫", 0],
    ["VUV", "Vatu vanuatuense", "VUV", 0],
    ["WST", "Tala samoano", "WST", 2],
    ["XAF", "Franco CFA de África Central", "XAF", 0],
    ["XCD", "Dólar del Caribe Oriental", "EC$", 2],
    ["XOF", "Franco CFA de África Occidental", "XOF", 0],
    ["XPF", "Franco CFP", "XPF", 0],
    ["YER", "Rial yemení", "YER", 2],
    ["ZAR", "Rand sudafricano", "R", 2],
    ["ZMW", "Kwacha zambiano", "ZMW", 2],
    ["ZWG", "Zimbabue Oro", "ZWG", 2],
]

/** @typedef {{ code: string, name: string, symbol: string, decimals: number }} Currency */

export const DEFAULT_CURRENCY = "PEN"

// [{ code, name, symbol, decimals }] en el orden del estándar (por código)
/** @type {Currency[]} */
export const CURRENCIES = DATA.map(([code, name, symbol, decimals]) => ({ code, name, symbol, decimals }))

/** @type {Map<string, Currency>} */
const BY_CODE = new Map(CURRENCIES.map((currency) => [currency.code, currency]))

/** @param {string | null | undefined} code */
export const isCurrency = (code) => code != null && BY_CODE.has(code)

/** @param {string} code @returns {Currency | null} */
export const currencyByCode = (code) => BY_CODE.get(code) ?? null

// Si el código no se conoce se muestra tal cual, con 2 decimales
/** @param {string} code @returns {string} */
export const symbolOf = (code) => BY_CODE.get(code)?.symbol ?? code

/** @param {string} code @returns {number} */
export const decimalsOf = (code) => BY_CODE.get(code)?.decimals ?? 2

// Las que más se usan por aquí, primero en la lista para elegir
export const FREQUENT_CURRENCIES = ["PEN", "USD", "EUR", "GBP", "CLP", "COP", "MXN", "ARS", "BRL", "BOB", "CAD", "JPY", "CNY"]

const byName = (a, b) => a.name.localeCompare(b.name, "es")

// Para un selector: { frequent, others }. Las frecuentes van con la moneda principal del usuario primero (aunque no sea de las
// frecuentes); others va por nombre en español, sin repetir ninguna.
/** @param {string} [mainCode] @returns {{ frequent: Currency[], others: Currency[] }} */
export const currencyOptions = (mainCode = DEFAULT_CURRENCY) => {
    const codes = [mainCode, ...FREQUENT_CURRENCIES.filter((code) => code !== mainCode)].filter((code) => BY_CODE.has(code))
    /** @type {Currency[]} */
    const frequent = []
    for (const code of codes) {
        const currency = BY_CODE.get(code)
        if (currency) frequent.push(currency)
    }
    return { frequent, others: CURRENCIES.filter((currency) => !codes.includes(currency.code)).sort(byName) }
}

// "PEN · Sol peruano"
/** @param {string} code */
export const currencyLabel = (code) => {
    const currency = BY_CODE.get(code)
    return currency ? `${currency.code} · ${currency.name}` : code
}

// Busca por código o por nombre sin acentos ni mayúsculas ("dolar", "usd", "sol")
const plain = (text) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

/** @param {string} query @returns {Currency[]} */
export const searchCurrencies = (query) => {
    const text = plain(query.trim())
    if (!text) return CURRENCIES
    return CURRENCIES.filter((currency) => plain(currency.code).includes(text) || plain(currency.name).includes(text))
}
