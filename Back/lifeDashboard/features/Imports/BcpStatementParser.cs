using System.Globalization;
using System.Text.RegularExpressions;

namespace lifeDashboard.features.Imports;

// Lee el estado de cuenta en PDF de BCP (cuenta de ahorros en soles) a partir de sus líneas con la posición de cada palabra.
//
// Cada movimiento es una fila "DDMMM DDMMM descripción [marca] importe" (fecha de proceso y fecha valor, como 31JUL o 01AGO).
// A diferencia de BBVA, BCP no pone signo al importe ni el saldo después de cada fila: el importe va en la columna
// "CARGOS / DEBE" (sale plata) o en "ABONOS / HABER" (entra plata), y eso solo se sabe por dónde está impreso. El saldo de
// cada fila se calcula a partir del saldo anterior. Para no importar basura, al final se comprueba que lo leído cuadre con
// los totales por columna y con el saldo final que imprime el banco.
public static class BcpStatementParser
{
    private const string Money = @"\d{1,3}(?:,\d{3})*\.\d{2}";

    private static readonly Regex MoneyWord = new($"^{Money}$", RegexOptions.Compiled);
    private static readonly Regex DateWord = new(@"^(\d{2})([A-Z]{3})$", RegexOptions.Compiled);
    private static readonly Regex Marker = new(@"^(\*|\d)$", RegexOptions.Compiled);
    private static readonly Regex Account = new(@"\b\d{3}-(\d{7,10})-\d-\d{2}\b", RegexOptions.Compiled);
    private static readonly Regex Currency = new(@"\b(SOLES|DOLARES|DÓLARES|EUROS)\b", RegexOptions.Compiled);
    private static readonly Regex Period = new(@"DEL\s+(\d{2}/\d{2}/\d{2,4})\s+AL\s+(\d{2}/\d{2}/\d{2,4})", RegexOptions.Compiled);
    private static readonly Regex Title = new(@"^Estado de Cuenta de\s+(.+?)(?:\s+BCP)?$", RegexOptions.Compiled | RegexOptions.IgnoreCase);

    private static readonly Dictionary<string, int> Months = new()
    {
        ["ENE"] = 1, ["FEB"] = 2, ["MAR"] = 3, ["ABR"] = 4, ["MAY"] = 5, ["JUN"] = 6,
        ["JUL"] = 7, ["AGO"] = 8, ["SEP"] = 9, ["SET"] = 9, ["OCT"] = 10, ["NOV"] = 11, ["DIC"] = 12,
    };

    private static decimal ToDecimal(string text) => decimal.Parse(text.Replace(",", ""), CultureInfo.InvariantCulture);

    // El texto es de BCP si trae su nombre y las dos columnas de importes de la tabla de movimientos
    public static bool Recognizes(string text) =>
        Regex.IsMatch(text, @"\bBCP\b") && text.Contains("CARGOS / DEBE", StringComparison.Ordinal) && text.Contains("ABONOS / HABER", StringComparison.Ordinal);

    public static ParsedStatement Parse(IReadOnlyList<PdfLine> lines)
    {
        var text = string.Join("\n", lines.Select(l => l.Text));

        // La moneda va junto al número de cuenta, en el encabezado y antes de cualquier movimiento
        var currencyMatch = Currency.Match(text);
        if (!currencyMatch.Success)
            throw new StatementException("unreadable_statement", "No encontramos la moneda del estado de cuenta. ¿Es el PDF original del banco?");
        if (currencyMatch.Groups[1].Value != "SOLES")
        {
            throw new StatementException("unsupported_currency",
                "Esta cuenta no es en soles. Por ahora la app solo trabaja en soles, así que solo se pueden importar cuentas en soles.");
        }

        var accountMatch = Account.Match(text);
        var accountSuffix = accountMatch.Success ? accountMatch.Groups[1].Value[^4..] : "0000";

        var periodMatch = Period.Match(text);
        if (!periodMatch.Success || !TryParseDate(periodMatch.Groups[2].Value, out var periodEnd))
            throw new StatementException("unreadable_statement", "No encontramos la fecha del estado de cuenta. ¿Es el PDF original del banco?");

        var titleLine = lines.Select(l => Title.Match(l.Text)).FirstOrDefault(m => m.Success);
        var accountType = titleLine?.Groups[1].Value.Trim() ?? "Cuenta de ahorros";

        var openingMatch = Regex.Match(text, $@"SALDO ANTERIOR\s+({Money})");
        if (!openingMatch.Success)
            throw new StatementException("unreadable_statement", "No encontramos el saldo anterior del estado de cuenta.");
        var opening = ToDecimal(openingMatch.Groups[1].Value);

        // Pasada por las líneas: las filas de movimientos, el encabezado de la tabla (de él sale dónde empieza la columna de
        // abonos, página por página) y las dos líneas de importes sueltos del final: los totales por columna y el saldo
        double? boundary = null;
        var unreadable = 0;
        decimal? closing = null;
        (decimal Debits, decimal Credits)? totals = null;
        var rows = new List<(DateOnly Operation, DateOnly Value, string Raw, string Description, decimal Amount, bool IsDebit)>();

        foreach (var line in lines)
        {
            var words = line.Words;
            if (words.Count == 0) continue;

            var debe = words.FirstOrDefault(w => w.Text == "DEBE");
            var abonos = words.FirstOrDefault(w => w.Text == "ABONOS");
            if (debe != null && abonos != null)
            {
                boundary = (debe.Right + abonos.Left) / 2;
                continue;
            }

            if (words.Count >= 3 && DateWord.IsMatch(words[0].Text) && DateWord.IsMatch(words[1].Text))
            {
                if (boundary == null)
                    throw new StatementException("unreadable_statement", "No encontramos las columnas de cargos y abonos del estado de cuenta.");

                var row = ReadRow(words, boundary.Value, periodEnd);
                if (row == null) unreadable++;
                else if (row.Value.Amount > 0m) rows.Add(row.Value); // Un movimiento de 0.00 (como el mantenimiento gratis) no es un gasto ni un ingreso
                continue;
            }

            // Líneas con solo importes, bajo la tabla: dos son los totales de cargos y abonos; uno en la columna de abonos, el saldo final
            if (boundary != null && words.All(w => MoneyWord.IsMatch(w.Text)))
            {
                if (words.Count == 2) totals = (ToDecimal(words[0].Text), ToDecimal(words[1].Text));
                else if (words.Count == 1 && words[0].Right > boundary.Value) closing = ToDecimal(words[0].Text);
            }
        }

        if (closing == null)
            throw new StatementException("unreadable_statement", "No encontramos el saldo final del estado de cuenta.");
        if (rows.Count == 0 && unreadable == 0)
            throw new StatementException("no_movements", "Este estado de cuenta no tiene movimientos.");

        // El banco no imprime el saldo de cada fila: se calcula a partir del saldo anterior, que es también lo que identifica
        // cada movimiento si se vuelve a importar
        var running = opening;
        var movements = new List<ParsedMovement>();
        foreach (var r in rows)
        {
            running += r.IsDebit ? -r.Amount : r.Amount;
            movements.Add(new ParsedMovement(r.Operation, r.Value, r.Raw, r.Description, r.Amount, r.IsDebit, running, true, null, null, null));
        }

        var debits = rows.Where(r => r.IsDebit).Sum(r => r.Amount);
        var credits = rows.Where(r => !r.IsDebit).Sum(r => r.Amount);
        var warnings = new List<string>();
        if (unreadable > 0)
            warnings.Add($"No pudimos leer {unreadable} {(unreadable == 1 ? "línea" : "líneas")} del estado de cuenta. Revisa que no falte ningún movimiento.");

        var columnsOk = totals == null || (totals.Value.Debits == debits && totals.Value.Credits == credits);
        var totalsOk = unreadable == 0 && columnsOk && opening + credits - debits == closing.Value;
        if (unreadable == 0 && !totalsOk)
            warnings.Add("La suma de los movimientos no coincide con los totales ni con el saldo final del banco: puede faltar algún movimiento o haberse leído mal alguno.");

        return new ParsedStatement("BCP", accountType, accountSuffix, "PEN", periodEnd, opening, closing.Value, movements, warnings, totalsOk);
    }

    // Una fila: dos fechas, la descripción y el importe al final. Cargo o abono según la columna en la que termina el importe.
    private static (DateOnly Operation, DateOnly Value, string Raw, string Description, decimal Amount, bool IsDebit)? ReadRow(
        List<PdfWord> words, double boundary, DateOnly periodEnd)
    {
        var amount = words[^1];
        if (!MoneyWord.IsMatch(amount.Text)) return null;

        var operation = ReadDate(words[0].Text, periodEnd);
        var value = ReadDate(words[1].Text, periodEnd);
        if (operation == null || value == null) return null;

        var description = words.Skip(2).Take(words.Count - 3).Select(w => w.Text).ToList();
        if (description.Count == 0) return null;
        var raw = string.Join(" ", description);

        // Detrás de la descripción el banco imprime una marca suelta ("*" o un dígito) que no es parte del nombre
        while (description.Count > 1 && Marker.IsMatch(description[^1])) description.RemoveAt(description.Count - 1);
        var clean = string.Join(" ", description);

        return (operation.Value, value.Value, raw.Length > 400 ? raw[..400] : raw, clean.Length > 120 ? clean[..120] : clean,
            ToDecimal(amount.Text), amount.Right < boundary);
    }

    // El estado de cuenta solo trae día y mes: el año es el del cierre, o el anterior si la fecha quedaría después del cierre
    // (enero con movimientos de diciembre)
    private static DateOnly? ReadDate(string word, DateOnly periodEnd)
    {
        var match = DateWord.Match(word);
        if (!match.Success || !Months.TryGetValue(match.Groups[2].Value, out var month)) return null;

        var day = int.Parse(match.Groups[1].Value);
        if (day < 1 || day > 31) return null;

        DateOnly Build(int year) => new(year, month, Math.Min(day, DateTime.DaysInMonth(year, month)));
        var date = Build(periodEnd.Year);
        return date > periodEnd ? Build(periodEnd.Year - 1) : date;
    }

    private static bool TryParseDate(string text, out DateOnly date) =>
        DateOnly.TryParseExact(text, ["dd/MM/yy", "dd/MM/yyyy"], CultureInfo.InvariantCulture, DateTimeStyles.None, out date);
}
