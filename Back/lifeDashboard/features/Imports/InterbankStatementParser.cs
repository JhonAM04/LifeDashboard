using System.Globalization;
using System.Text.RegularExpressions;

namespace lifeDashboard.features.Imports;

// Lee el estado de cuenta en PDF de Interbank (cuenta simple en soles) a partir de sus líneas de texto.
//
// Cada movimiento es una fila "DD/MM/AAAA descripción (+|-)importe saldo": a diferencia de BBVA y BCP, Interbank ya trae
// el año completo en cada fecha y marca el signo del importe en el propio texto (no hace falta inferir el año ni mirar
// en qué columna cae). El saldo va después de cada movimiento, como en BBVA, así que también se valida que todo cuadre.
// La fila de cierre ("SALDO CONTABLE AL DD/MM ...") trae de regalo los totales de ingresos y gastos del período.
//
// Nota: el estado de cuenta de Interbank rotula el saldo inicial como "EMPEZASTE <MES ANTERIOR AL PERÍODO> CON", un error
// de su propio generador (el período real puede ser otro mes); por eso el parser no usa ese nombre de mes para nada.
public static class InterbankStatementParser
{
    private const string Money = @"\d{1,3}(?:,\d{3})*\.\d{2}";

    private static readonly Regex ProductLine = new(
        @"^CUENTA\s+([A-ZÁÉÍÓÚÑ]+(?:\s+[A-ZÁÉÍÓÚÑ]+)*?)\s+(SOLES|D[OÓ]LARES)$", RegexOptions.Compiled);
    private static readonly Regex AccountNumber = new(@"\b(\d{3})-(\d{10})\b", RegexOptions.Compiled);
    private static readonly Regex OpeningLine = new($@"^EMPEZASTE\s+\S+\s+CON\s+({Money})$", RegexOptions.Compiled);
    private static readonly Regex ClosingLine = new(
        $@"^SALDO CONTABLE AL\s+\d{{2}}/\d{{2}}\s+\+({Money})\s+-({Money})\s+({Money})$", RegexOptions.Compiled);
    private static readonly Regex MovementLine = new(
        $@"^(\d{{2}})/(\d{{2}})/(\d{{4}})\s+(.+?)\s+([+-])({Money})\s+({Money})$", RegexOptions.Compiled);
    private static readonly Regex MovementStart = new(@"^\d{2}/\d{2}/\d{4}\b", RegexOptions.Compiled);
    private static readonly Regex TrailingCode = new(@"\s+\d{5,}$", RegexOptions.Compiled);

    // Interbank agrega al final del PDF una página explicativa ("Te ayudamos a conocer tu Estado de Cuenta") con un
    // estado de cuenta de ejemplo de otra persona a modo de infografía. No es parte del estado de cuenta real: hay que
    // cortar ahí para no leer esos movimientos de muestra como si fueran del usuario.
    private static readonly Regex ExplainerPage = new(@"TE AYUDAMOS A CONOCER", RegexOptions.Compiled | RegexOptions.IgnoreCase);

    private static decimal ToDecimal(string text) => decimal.Parse(text.Replace(",", ""), CultureInfo.InvariantCulture);

    // El texto es de Interbank si trae su nombre (siempre aparece en el pie de página) y los títulos de la tabla de movimientos
    public static bool Recognizes(string text) =>
        text.Contains("Interbank", StringComparison.OrdinalIgnoreCase) &&
        text.Contains("DETALLE DE MOVIMIENTOS", StringComparison.OrdinalIgnoreCase) &&
        text.Contains("SALDO CONTABLE", StringComparison.OrdinalIgnoreCase);

    public static ParsedStatement Parse(IReadOnlyList<string> rawLines)
    {
        var text = string.Join("\n", rawLines);

        if (!Recognizes(text)) throw new StatementException("unsupported_bank", StatementParsers.UnsupportedMessage);

        var explainerIndex = -1;
        for (var i = 0; i < rawLines.Count; i++)
        {
            if (ExplainerPage.IsMatch(rawLines[i])) { explainerIndex = i; break; }
        }
        var lines = explainerIndex >= 0 ? rawLines.Take(explainerIndex).ToList() : rawLines;
        text = string.Join("\n", lines);

        var product = lines.Select(l => ProductLine.Match(l.Trim())).FirstOrDefault(m => m.Success);
        if (product is null || !product.Success)
            throw new StatementException("unreadable_statement", "No encontramos el tipo de cuenta del estado de cuenta.");

        var currencyName = product.Groups[2].Value.Replace("Ó", "O");
        if (currencyName != "SOLES")
        {
            throw new StatementException("unsupported_currency",
                "Esta cuenta no es en soles. Por ahora la app solo trabaja en soles, así que solo se pueden importar cuentas en soles.");
        }
        var accountType = $"CUENTA {product.Groups[1].Value.Trim()}";

        var accountMatch = AccountNumber.Match(text);
        var accountSuffix = accountMatch.Success ? accountMatch.Groups[2].Value[^4..] : "0000";

        // Todas las fechas de movimiento ya traen el año completo: la más reciente es el cierre del período
        var fullDates = Regex.Matches(text, @"\b\d{2}/\d{2}/\d{4}\b")
            .Select(m => (Ok: DateOnly.TryParseExact(m.Value, "dd/MM/yyyy", CultureInfo.InvariantCulture, DateTimeStyles.None, out var d), Date: d))
            .Where(x => x.Ok)
            .Select(x => x.Date)
            .ToList();
        if (fullDates.Count == 0)
            throw new StatementException("unreadable_statement", "No encontramos la fecha del estado de cuenta. ¿Es el PDF original del banco?");
        var periodEnd = fullDates.Max();

        var openingMatch = lines.Select(l => OpeningLine.Match(l.Trim())).FirstOrDefault(m => m.Success);
        if (openingMatch is null || !openingMatch.Success)
            throw new StatementException("unreadable_statement", "No encontramos el saldo inicial del estado de cuenta.");
        var opening = ToDecimal(openingMatch.Groups[1].Value);

        var closingMatch = lines.Select(l => ClosingLine.Match(l.Trim())).LastOrDefault(m => m.Success);
        if (closingMatch is null || !closingMatch.Success)
            throw new StatementException("unreadable_statement", "No encontramos el saldo final del estado de cuenta.");
        var totalCredits = ToDecimal(closingMatch.Groups[1].Value);
        var totalDebits = ToDecimal(closingMatch.Groups[2].Value);
        var closing = ToDecimal(closingMatch.Groups[3].Value);

        var warnings = new List<string>();
        var movements = new List<ParsedMovement>();
        var unreadable = 0;

        foreach (var rawLine in lines)
        {
            var line = rawLine.Trim();
            if (!MovementStart.IsMatch(line)) continue;
            if (OpeningLine.IsMatch(line) || ClosingLine.IsMatch(line)) continue;

            var m = MovementLine.Match(line);
            if (!m.Success)
            {
                unreadable++;
                continue;
            }

            var day = int.Parse(m.Groups[1].Value);
            var month = int.Parse(m.Groups[2].Value);
            var year = int.Parse(m.Groups[3].Value);
            var date = new DateOnly(year, month, Math.Min(day, DateTime.DaysInMonth(year, month)));
            var raw = m.Groups[4].Value.Trim();

            movements.Add(new ParsedMovement(
                date, date, raw, CleanDescription(raw),
                ToDecimal(m.Groups[6].Value), m.Groups[5].Value == "-", ToDecimal(m.Groups[7].Value),
                true, null, null, null));
        }

        if (movements.Count == 0 && unreadable == 0)
            throw new StatementException("no_movements", "Este estado de cuenta no tiene movimientos.");
        if (unreadable > 0)
            warnings.Add($"No pudimos leer {unreadable} {(unreadable == 1 ? "línea" : "líneas")} del estado de cuenta. Revisa que no falte ningún movimiento.");

        // El saldo de cada fila debe ser el anterior más/menos su importe, igual que en BBVA
        var running = opening;
        var chainBroken = 0;
        for (var i = 0; i < movements.Count; i++)
        {
            var mv = movements[i];
            running += mv.IsDebit ? -mv.Amount : mv.Amount;
            if (running != mv.BalanceAfter)
            {
                chainBroken++;
                movements[i] = mv with { BalanceOk = false };
                running = mv.BalanceAfter;
            }
        }
        if (chainBroken > 0)
            warnings.Add($"{chainBroken} {(chainBroken == 1 ? "movimiento no cuadra" : "movimientos no cuadran")} con el saldo del banco. Revísalos antes de importar.");

        var credits = movements.Where(m => !m.IsDebit).Sum(m => m.Amount);
        var debits = movements.Where(m => m.IsDebit).Sum(m => m.Amount);
        var columnsOk = totalCredits == credits && totalDebits == debits;
        var totalsOk = unreadable == 0 && chainBroken == 0 && columnsOk && opening + credits - debits == closing;
        if (unreadable == 0 && chainBroken == 0 && !totalsOk)
            warnings.Add("La suma de los movimientos no coincide con los totales ni con el saldo final del banco: puede faltar algún movimiento o haberse leído mal alguno.");

        return new ParsedStatement("Interbank", accountType, accountSuffix, "PEN", periodEnd, opening, closing, movements, warnings, totalsOk);
    }

    // Quita el número de operación suelto que el banco a veces deja al final de la descripción (como en "ITF 00141900")
    public static string CleanDescription(string raw)
    {
        var text = TrailingCode.Replace(raw, "");
        text = Regex.Replace(text, @"\s{2,}", " ").Trim();
        if (text.Length == 0) text = raw.Trim();
        return text.Length > 120 ? text[..120] : text;
    }
}
