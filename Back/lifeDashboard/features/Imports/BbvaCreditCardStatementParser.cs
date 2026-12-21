using System.Globalization;
using System.Text.RegularExpressions;

namespace lifeDashboard.features.Imports;

// Lee el estado de cuenta en PDF de una tarjeta de crédito BBVA a partir de sus líneas de texto.
//
// Es un documento muy distinto al de una cuenta: no hay saldo corrido que cuadrar, sino una línea de crédito con lo utilizado
// y lo disponible. Trae dos tablas de movimientos: "compras (C) sin cuotas y pagos realizados" (una fila por movimiento, con
// signo negativo en los pagos) y "compras (C) en cuotas a pagar este período" (una fila por cada compra a cuotas, con solo la
// cuota de este período: las ya pagadas no se repiten). La descripción de una fila de cuotas puede quedar partida en líneas
// antes y después de la fila con los números, porque el PDF centra verticalmente el texto largo respecto a esa fila.
public static class BbvaCreditCardStatementParser
{
    // Casi todos los montos usan coma de miles, pero no siempre (ver RipleyCreditCardStatementParser): se acepta con o sin separador.
    private const string Money = @"-?(?:\d+(?:,\d{3})*\.\d{2}|0)";

    private static readonly Regex CardLine = new(@"\b(\d{4}-\d{2}\*\*-\*{4}-(\d{4}))\b", RegexOptions.Compiled);
    private static readonly Regex CardSuffixFallback = new(@"Tarjeta que termina en\s*[•·]?\s*(\d{4})", RegexOptions.Compiled);
    private static readonly Regex PeriodRange = new(
        @"período del\s+(\d{1,2})\s+de\s+(\w+)\s+de\s+(\d{4})\s+al\s+(\d{1,2})\s+de\s+(\w+)\s+de\s+(\d{4})",
        RegexOptions.Compiled | RegexOptions.IgnoreCase);
    private static readonly Regex CreditLineRegex = new(@"Tu línea de crédito es:[\s\S]*?S/\s*([\d,]+\.\d{2})", RegexOptions.Compiled);
    private static readonly Regex UsedAvailableRegex = new(
        $@"Tu línea utilizada es:[\s\S]*?S/\s*({Money})\s*\$\s*{Money}\s*S/\s*({Money})",
        RegexOptions.Compiled);

    private static readonly Regex MovementRow = new(
        $@"^(\d{{1,2}})/(\d{{1,2}})/(\d{{4}})\s+(.+?)\s+S/\s*({Money})\s+\$({Money})$",
        RegexOptions.Compiled);

    // Fila de números de una compra a cuotas: fecha, importe total, N° cuota (actual/total), TEA, capital, interés, soles, dólares
    private static readonly Regex InstallmentNumbersRow = new(
        $@"^(\d{{1,2}})/(\d{{1,2}})/(\d{{4}})\s+S/\s*({Money})\s+(\d+)/(\d+)\s+([\d.]+)%\s+S/\s*{Money}\s+S/\s*{Money}\s+S/\s*({Money})\s+\$({Money})$",
        RegexOptions.Compiled);

    private static readonly Dictionary<string, int> MonthsEs = new(StringComparer.OrdinalIgnoreCase)
    {
        ["enero"] = 1, ["febrero"] = 2, ["marzo"] = 3, ["abril"] = 4, ["mayo"] = 5, ["junio"] = 6,
        ["julio"] = 7, ["agosto"] = 8, ["setiembre"] = 9, ["septiembre"] = 9, ["octubre"] = 10,
        ["noviembre"] = 11, ["diciembre"] = 12,
    };

    private static decimal ToDecimal(string text)
    {
        var clean = text.Replace(",", "").Trim();
        return clean == "0" ? 0m : decimal.Parse(clean, CultureInfo.InvariantCulture);
    }

    public static bool Recognizes(string text) =>
        text.Contains("BBVA", StringComparison.OrdinalIgnoreCase) &&
        text.Contains("Estado de cuenta de tu tarjeta de crédito", StringComparison.OrdinalIgnoreCase);

    public static ParsedCardStatement Parse(IReadOnlyList<string> rawLines)
    {
        var lines = rawLines.Select(l => l.Trim()).Where(l => l.Length > 0).ToList();
        var text = string.Join("\n", lines);

        if (!Recognizes(text)) throw new StatementException("unsupported_bank", StatementParsers.UnsupportedMessage);

        var cardMatch = CardLine.Match(text);
        var suffixMatch = cardMatch.Success ? cardMatch.Groups[2] : CardSuffixFallback.Match(text).Groups[1];
        if (!suffixMatch.Success)
            throw new StatementException("unreadable_statement", "No encontramos el número de la tarjeta en el estado de cuenta.");
        var cardSuffix = suffixMatch.Value;

        var period = PeriodRange.Match(text);
        if (!period.Success)
            throw new StatementException("unreadable_statement", "No encontramos el período del estado de cuenta.");
        var periodStart = ToDate(period.Groups[1].Value, period.Groups[2].Value, period.Groups[3].Value);
        var periodEnd = ToDate(period.Groups[4].Value, period.Groups[5].Value, period.Groups[6].Value);
        if (periodStart == null || periodEnd == null)
            throw new StatementException("unreadable_statement", "No pudimos leer las fechas del período del estado de cuenta.");

        var creditLineMatch = CreditLineRegex.Match(text);
        if (!creditLineMatch.Success)
            throw new StatementException("unreadable_statement", "No encontramos la línea de crédito del estado de cuenta.");
        var creditLine = ToDecimal(creditLineMatch.Groups[1].Value);

        var usedMatch = UsedAvailableRegex.Match(text);
        if (!usedMatch.Success)
            throw new StatementException("unreadable_statement", "No encontramos la línea utilizada del estado de cuenta.");
        var usedLine = ToDecimal(usedMatch.Groups[1].Value);

        var warnings = new List<string>();
        var movements = new List<ParsedCardMovement>();
        var installments = new List<ParsedCardInstallmentMovement>();

        ParseSimpleMovements(lines, movements, warnings);
        ParseInstallments(lines, installments, warnings);

        if (movements.Count == 0 && installments.Count == 0)
            throw new StatementException("no_movements", "Este estado de cuenta no tiene movimientos.");

        return new ParsedCardStatement("BBVA", cardSuffix, "PEN", periodStart.Value, periodEnd.Value, creditLine, usedLine,
            movements, installments, warnings);
    }

    // Tabla "Estas son tus compras (C) sin cuotas y pagos realizados del período": una fila por movimiento. El signo negativo en
    // soles marca un pago realizado; si no hay soles pero sí dólares, es una compra en dólares (la app todavía no la soporta).
    private static void ParseSimpleMovements(List<string> lines, List<ParsedCardMovement> movements, List<string> warnings)
    {
        var start = lines.FindIndex(l => l.Contains("compras (C) sin cuotas y pagos realizados", StringComparison.OrdinalIgnoreCase));
        if (start < 0) return;
        var end = lines.FindIndex(start + 1, l => l.StartsWith("Los intereses compensatorios", StringComparison.OrdinalIgnoreCase)
            || l.Contains("compras (C) en cuotas", StringComparison.OrdinalIgnoreCase));
        if (end < 0) end = lines.Count;

        var foreignSkipped = 0;
        for (var i = start + 1; i < end; i++)
        {
            var line = lines[i];
            if (line.Equals("Fecha Descripción País Soles Dólares", StringComparison.OrdinalIgnoreCase)) continue;

            var match = MovementRow.Match(line);
            if (!match.Success) continue;

            var date = new DateOnly(int.Parse(match.Groups[3].Value), int.Parse(match.Groups[2].Value), int.Parse(match.Groups[1].Value));
            var description = match.Groups[4].Value.Trim();
            if (description.EndsWith(" PERU", StringComparison.OrdinalIgnoreCase)) description = description[..^5].Trim();

            var soles = ToDecimal(match.Groups[5].Value);
            var dollars = ToDecimal(match.Groups[6].Value);
            if (soles == 0 && dollars != 0)
            {
                foreignSkipped++;
                continue;
            }

            var raw = description;
            var clean = raw.StartsWith("(C) ") ? raw[4..].Trim() : raw;
            clean = Regex.Replace(clean, @"\s+\d{2}-\d{2}-\d{4}$", "").Trim();

            movements.Add(new ParsedCardMovement(date, raw, clean, Math.Abs(soles), soles >= 0));
        }

        if (foreignSkipped > 0)
            warnings.Add($"Se {(foreignSkipped == 1 ? "omitió 1 movimiento" : $"omitieron {foreignSkipped} movimientos")} en dólares: por ahora la app solo importa movimientos en soles.");
    }

    // Tabla "Estas son tus compras (C) en cuotas a pagar este período": una fila de números por compra, con su descripción
    // repartida en las líneas sueltas que quedan antes y después (ver comentario de la clase).
    private static void ParseInstallments(List<string> lines, List<ParsedCardInstallmentMovement> installments, List<string> warnings)
    {
        var start = lines.FindIndex(l => l.Contains("compras (C) en cuotas a pagar este período", StringComparison.OrdinalIgnoreCase));
        if (start < 0) return;
        var end = lines.FindIndex(start + 1, l => l.StartsWith("Subtotal", StringComparison.OrdinalIgnoreCase));
        if (end < 0) end = lines.Count;

        var descriptionBuffer = new List<string>();
        ParsedCardInstallmentMovement? pending = null;
        var unreadable = 0;

        void Flush()
        {
            if (pending is not { } p) return;
            var raw = string.Join(" ", descriptionBuffer).Trim();
            var clean = Regex.Replace(raw, @"\s{2,}", " ").Trim();
            installments.Add(p with { RawDescription = raw.Length > 0 ? raw : p.RawDescription, Description = clean.Length > 0 ? clean : p.Description });
            pending = null;
            descriptionBuffer.Clear();
        }

        for (var i = start + 1; i < end; i++)
        {
            var line = lines[i];
            if (line.Equals("Fecha Descripción Importe N° cuota TEA Capital Interés Soles Dólares", StringComparison.OrdinalIgnoreCase)) continue;

            var match = InstallmentNumbersRow.Match(line);
            if (!match.Success)
            {
                // Línea suelta de la descripción: se junta a la compra anterior si ya hay una en curso, o a la siguiente si no
                descriptionBuffer.Add(line);
                continue;
            }

            Flush();

            var date = new DateOnly(int.Parse(match.Groups[3].Value), int.Parse(match.Groups[2].Value), int.Parse(match.Groups[1].Value));
            var price = ToDecimal(match.Groups[4].Value);
            var current = int.Parse(match.Groups[5].Value);
            var total = int.Parse(match.Groups[6].Value);
            var tea = double.TryParse(match.Groups[7].Value, NumberStyles.Any, CultureInfo.InvariantCulture, out var rate) ? rate : (double?)null;
            var payment = ToDecimal(match.Groups[8].Value);

            if (current < 1 || total < current)
            {
                unreadable++;
                descriptionBuffer.Clear();
                continue;
            }

            pending = new ParsedCardInstallmentMovement(date, "", "", price, current, total, tea, payment);
        }
        Flush();

        if (unreadable > 0)
            warnings.Add($"No pudimos leer {(unreadable == 1 ? "una compra a cuotas" : $"{unreadable} compras a cuotas")} del estado de cuenta.");
    }

    private static DateOnly? ToDate(string day, string monthName, string year)
    {
        if (!MonthsEs.TryGetValue(monthName, out var month)) return null;
        if (!int.TryParse(day, out var d) || !int.TryParse(year, out var y)) return null;
        return new DateOnly(y, month, d);
    }
}
