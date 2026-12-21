using System.Globalization;
using System.Text.RegularExpressions;

namespace lifeDashboard.features.Imports;

// Lee el estado de cuenta en PDF de BBVA (cuenta de ahorros o sueldo en soles) a partir de sus líneas de texto.
//
// Cada movimiento es una fila "DD-MM DD-MM descripción [oficina canal] NRO importe[-] saldo", donde el signo "-" detrás del
// importe marca un cargo (sale plata) y su ausencia un abono. La descripción puede ocupar varias líneas. Las compras en
// otra moneda traen debajo una línea "IMP.OP. USD 0.99 T.C: 3.8760". Como cada fila trae el saldo después del movimiento,
// el parser comprueba que todo cuadre: si una fila se lee mal, el saldo corrido no coincide y se avisa en vez de importar basura.
public static class BbvaStatementParser
{
    private const string Money = @"\d{1,3}(?:,\d{3})*\.\d{2}";
    private const int MaxContinuationLines = 4;

    private static readonly Regex RowStart = new(@"^(\d{2})-(\d{2})\s+(\d{2})-(\d{2})\s+(.*)$", RegexOptions.Compiled);
    private static readonly Regex RowTail = new($@"^(.*?)\s+({Money})(-?)\s+({Money})$", RegexOptions.Compiled);
    private static readonly Regex RowTailWithItf = new($@"^(.*?)\s+({Money})(-?)\s+({Money})\s+({Money})$", RegexOptions.Compiled);
    private static readonly Regex ForeignNote = new(@"^IMP\.OP\.\s+([A-Z]{3})\s+([\d,]+\.\d{2})\s+T\.C:?\s*([\d.]+)", RegexOptions.Compiled);

    private static readonly Regex OperationNumber = new(@"\s+\d{1,6}$", RegexOptions.Compiled);
    private static readonly Regex CardMask = new(@"\s*/\d{6}\*+\d{4}$", RegexOptions.Compiled);
    private static readonly Regex Channel = new(
        @"\s+(?:BANCA MOVIL|BCA\. INTERNET|MEDIO DE PAGO|BANCA POR TELEFONO|OF\. [A-Z0-9. ]*?|CAJERO[A-Z0-9 ]*?|AGENTE[A-Z0-9 ]*?) [A-Z]{3}$",
        RegexOptions.Compiled);
    private static readonly Regex Salary = new(@"^\*A/\s+HAB\w*\s+(.+)$", RegexOptions.Compiled | RegexOptions.IgnoreCase);

    private static decimal ToDecimal(string text) => decimal.Parse(text.Replace(",", ""), CultureInfo.InvariantCulture);

    // El texto es de BBVA si trae su nombre y el título de la tabla de movimientos
    public static bool Recognizes(string text) =>
        text.Contains("BBVA", StringComparison.OrdinalIgnoreCase) && text.Contains("MOVIMIENTO Y SALDO", StringComparison.OrdinalIgnoreCase);

    public static ParsedStatement Parse(IReadOnlyList<string> lines)
    {
        var text = string.Join("\n", lines);

        if (!Recognizes(text)) throw new StatementException("unsupported_bank", StatementParsers.UnsupportedMessage);

        var currencyMatch = Regex.Match(text, @"MONEDA:\s*([A-ZÁÉÍÓÚ]+)", RegexOptions.IgnoreCase);
        var currencyName = currencyMatch.Success ? currencyMatch.Groups[1].Value.ToUpperInvariant() : "";
        if (currencyName != "SOLES")
        {
            throw new StatementException("unsupported_currency",
                "Esta cuenta no es en soles. Por ahora la app solo trabaja en soles, así que solo se pueden importar cuentas en soles.");
        }

        // La fecha del estado de cuenta es la única con año completo (los movimientos solo traen día y mes); se toma la más reciente
        var fullDates = Regex.Matches(text, @"\b\d{2}-\d{2}-20\d{2}\b")
            .Select(m => (Ok: DateOnly.TryParseExact(m.Value, "dd-MM-yyyy", CultureInfo.InvariantCulture, DateTimeStyles.None, out var d), Date: d))
            .Where(x => x.Ok)
            .Select(x => x.Date)
            .ToList();
        if (fullDates.Count == 0)
            throw new StatementException("unreadable_statement", "No encontramos la fecha del estado de cuenta. ¿Es el PDF original del banco?");
        var periodEnd = fullDates.Max();

        var accountMatch = Regex.Match(text, @"\b\d{4}\s+\d{4}\s+(\d{10})\s+\d{2}\b");
        var accountSuffix = accountMatch.Success ? accountMatch.Groups[1].Value[^4..] : "0000";

        var typeMatch = Regex.Match(text, @"MOVIMIENTO Y SALDO A LA FECHA\s+(CUENTA [A-ZÁÉÍÓÚ ]+?)\s*(?:\n|MONEDA)");
        var accountType = typeMatch.Success ? typeMatch.Groups[1].Value.Trim() : "CUENTA";

        var openingMatch = Regex.Match(text, $@"SALDO ANTERIOR\s+({Money})");
        if (!openingMatch.Success)
            throw new StatementException("unreadable_statement", "No encontramos el saldo anterior del estado de cuenta.");
        var opening = ToDecimal(openingMatch.Groups[1].Value);

        var closing = ReadClosingBalance(lines, text);

        var warnings = new List<string>();
        var movements = new List<ParsedMovement>();
        var unreadable = 0;

        // Estado de la fila que se está armando (la descripción puede ocupar varias líneas antes de llegar al importe)
        string? pendingText = null;
        (int Day, int Month, int ValueDay, int ValueMonth) pendingDates = default;
        var continuation = 0;

        void Close(bool ok)
        {
            if (pendingText != null && !ok) unreadable++;
            pendingText = null;
            continuation = 0;
        }

        // Los índices de los grupos de RowTail: 1 descripción, 2 importe, 3 signo, 4 saldo
        bool TryFinish(string candidate)
        {
            if (RowTailWithItf.IsMatch(candidate))
            {
                // Una fila con la columna ITF (impuesto) todavía no se sabe leer con seguridad: se avisa en vez de adivinar
                return false;
            }

            var tail = RowTail.Match(candidate);
            if (!tail.Success) return false;

            var raw = tail.Groups[1].Value.Trim();
            movements.Add(new ParsedMovement(
                InferDate(pendingDates.Day, pendingDates.Month, periodEnd),
                InferDate(pendingDates.ValueDay, pendingDates.ValueMonth, periodEnd),
                raw,
                CleanDescription(raw),
                ToDecimal(tail.Groups[2].Value),
                tail.Groups[3].Value == "-",
                ToDecimal(tail.Groups[4].Value),
                true,
                null,
                null,
                null));
            return true;
        }

        foreach (var rawLine in lines)
        {
            var line = rawLine.Trim();
            if (line.Length == 0) continue;

            var start = RowStart.Match(line);
            if (start.Success)
            {
                Close(false);
                pendingDates = (int.Parse(start.Groups[1].Value), int.Parse(start.Groups[2].Value), int.Parse(start.Groups[3].Value), int.Parse(start.Groups[4].Value));
                pendingText = start.Groups[5].Value;
                if (TryFinish(pendingText)) Close(true);
                continue;
            }

            if (pendingText != null)
            {
                // Continuación de una descripción de varias líneas
                continuation++;
                pendingText += " " + line;
                if (TryFinish(pendingText)) Close(true);
                else if (continuation >= MaxContinuationLines) Close(false);
                continue;
            }

            var note = ForeignNote.Match(line);
            if (note.Success && movements.Count > 0)
            {
                var last = movements[^1];
                movements[^1] = last with
                {
                    OriginalCurrency = note.Groups[1].Value,
                    OriginalAmount = ToDecimal(note.Groups[2].Value),
                    ExchangeRate = decimal.Parse(note.Groups[3].Value, CultureInfo.InvariantCulture)
                };
            }
        }
        Close(false);

        if (movements.Count == 0 && unreadable == 0)
            throw new StatementException("no_movements", "Este estado de cuenta no tiene movimientos.");

        if (unreadable > 0)
            warnings.Add($"No pudimos leer {unreadable} {(unreadable == 1 ? "línea" : "líneas")} del estado de cuenta. Revisa que no falte ningún movimiento.");

        // El saldo de cada fila debe ser el anterior más/menos su importe. Una fila que no cuadra queda marcada.
        var running = opening;
        var chainBroken = 0;
        for (var i = 0; i < movements.Count; i++)
        {
            var m = movements[i];
            running += m.IsDebit ? -m.Amount : m.Amount;
            if (running != m.BalanceAfter)
            {
                chainBroken++;
                movements[i] = m with { BalanceOk = false };
                running = m.BalanceAfter;
            }
        }
        if (chainBroken > 0)
            warnings.Add($"{chainBroken} {(chainBroken == 1 ? "movimiento no cuadra" : "movimientos no cuadran")} con el saldo del banco. Revísalos antes de importar.");

        var credits = movements.Where(m => !m.IsDebit).Sum(m => m.Amount);
        var debits = movements.Where(m => m.IsDebit).Sum(m => m.Amount);
        var totalsOk = unreadable == 0 && chainBroken == 0 && opening + credits - debits == closing;
        if (unreadable == 0 && chainBroken == 0 && !totalsOk)
            warnings.Add("La suma de los movimientos no coincide con el saldo final del banco: puede faltar algún movimiento.");

        return new ParsedStatement("BBVA", accountType, accountSuffix, "PEN", periodEnd, opening, closing, movements, warnings, totalsOk);
    }

    // El saldo final está en una tabla de dos columnas: los títulos "SALDO A NUESTRO FAVOR" y "SALDO A SU FAVOR" y, unas líneas
    // más abajo, los dos importes en ese mismo orden. Se toma el de la última página. También se entiende la versión en la que
    // cada título lleva su importe pegado.
    private static decimal ReadClosingBalance(IReadOnlyList<string> lines, string text)
    {
        var moneyOnly = new Regex($@"^({Money})(?:\s+({Money}))?$");

        for (var i = lines.Count - 1; i >= 0; i--)
        {
            if (!lines[i].Contains("SALDO A SU FAVOR", StringComparison.Ordinal)) continue;

            for (var j = i + 1; j < Math.Min(i + 5, lines.Count); j++)
            {
                var m = moneyOnly.Match(lines[j].Trim());
                if (!m.Success) continue;

                // Dos importes: el primero es "a nuestro favor" (sobregiro) y el segundo "a su favor"; uno solo es "a su favor"
                return m.Groups[2].Success ? ToDecimal(m.Groups[2].Value) - ToDecimal(m.Groups[1].Value) : ToDecimal(m.Groups[1].Value);
            }
        }

        var favor = Regex.Matches(text, $@"SALDO A SU FAVOR\s+({Money})").LastOrDefault();
        var against = Regex.Matches(text, $@"SALDO A NUESTRO FAVOR\s+({Money})").LastOrDefault();
        if (favor == null && against == null)
            throw new StatementException("unreadable_statement", "No encontramos el saldo final del estado de cuenta.");
        return (favor != null ? ToDecimal(favor.Groups[1].Value) : 0m) - (against != null ? ToDecimal(against.Groups[1].Value) : 0m);
    }

    // El estado de cuenta solo trae día y mes: el año es el del cierre, o el anterior si el mes es posterior (enero con movimientos de diciembre)
    private static DateOnly InferDate(int day, int month, DateOnly periodEnd)
    {
        var year = month > periodEnd.Month ? periodEnd.Year - 1 : periodEnd.Year;
        return new DateOnly(year, month, Math.Min(day, DateTime.DaysInMonth(year, month)));
    }

    // Quita lo que sobra de la descripción: número de operación, oficina y canal, y la máscara de la tarjeta
    public static string CleanDescription(string raw)
    {
        var text = OperationNumber.Replace(raw, "");
        text = Channel.Replace(text, "");
        text = CardMask.Replace(text, "");
        text = Regex.Replace(text, @"\s{2,}", " ").Trim();

        var salary = Salary.Match(text);
        if (salary.Success) text = $"Sueldo · {salary.Groups[1].Value.Trim()}";

        if (text.Length == 0) text = raw.Trim();
        return text.Length > 120 ? text[..120] : text;
    }
}
