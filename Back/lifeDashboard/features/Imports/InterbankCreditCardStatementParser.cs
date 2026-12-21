using System.Globalization;
using System.Text.RegularExpressions;

namespace lifeDashboard.features.Imports;

// Lee el estado de cuenta en PDF de una tarjeta de crédito de Interbank a partir de sus líneas de texto.
//
// Trae cuatro secciones de movimientos, cada una delimitada por su título y cerrada por una fila "SUBTOTAL":
// "PAGOS REALIZADOS" (pagos, con monto negativo), "TUS CONSUMOS" (compras sin cuotas), "TUS CONSUMOS EN CUOTAS"
// (compras a cuotas: trae cuotas pactadas y cuotas por pagar, no la cuota actual; se calcula como pactadas - por pagar)
// y "OTROS COBROS" (comisiones y seguros). La fecha de cada fila es "DD-Mes" sin año: se infiere con el cierre del período.
public static class InterbankCreditCardStatementParser
{
    // Casi todos los montos usan coma de miles, pero no siempre (ver RipleyCreditCardStatementParser): se acepta con o sin separador.
    private const string Money = @"-?\d+(?:,\d{3})*\.\d{2}";

    private static readonly Regex CardSuffix = new(@"\*{4}\s+(\d{4})\s*-\s*(SOLES|DOLARES)", RegexOptions.Compiled | RegexOptions.IgnoreCase);
    private static readonly Regex PeriodRange = new(
        @"del\s+(\d{2})/(\d{2})/(\d{4})\s+al cierre de\s+(\d{2})/(\d{2})/(\d{4})", RegexOptions.Compiled | RegexOptions.IgnoreCase);
    private static readonly Regex CreditLineRegex = new(@"Tu Línea de Crédito es de:[\s\S]*?S/\s*([\d,]+\.\d{2})", RegexOptions.Compiled);
    private static readonly Regex DeudaTotalRegex = new(
        $@"S/\s*{Money}\s+S/\s*{Money}\s+S/\s*({Money})\s+y\s+US\$", RegexOptions.Compiled);

    private static readonly Regex SimpleRow2 = new($@"^(\d{{1,2}})-(\w+)\s+(.+?)\s+({Money})\s+({Money})$", RegexOptions.Compiled);
    private static readonly Regex SimpleRow1 = new($@"^(\d{{1,2}})-(\w+)\s+(.+?)\s+({Money})$", RegexOptions.Compiled);

    // Fecha Comercio CuotasPactadas CuotasPorPagar TEA Importe SaldoPorPagar Capital Interés CuotaMes(S/) CuotaMes(US$)
    private static readonly Regex InstallmentRow = new(
        $@"^(\d{{1,2}})-(\w+)\s+(.+?)\s+(\d{{1,3}})\s+(\d{{1,3}})\s+({Money})\s+({Money})\s+({Money})\s+({Money})\s+({Money})\s+({Money})\s+({Money})$",
        RegexOptions.Compiled);

    private static readonly Regex LooksLikeRow = new(@"^\d{1,2}-\w+\s", RegexOptions.Compiled);

    private static readonly Dictionary<string, int> MonthsEs = new(StringComparer.OrdinalIgnoreCase)
    {
        ["ene"] = 1, ["feb"] = 2, ["mar"] = 3, ["abr"] = 4, ["may"] = 5, ["jun"] = 6,
        ["jul"] = 7, ["ago"] = 8, ["sep"] = 9, ["set"] = 9, ["oct"] = 10, ["nov"] = 11, ["dic"] = 12,
    };

    private static decimal ToDecimal(string text) => decimal.Parse(text.Replace(",", "").Trim(), CultureInfo.InvariantCulture);

    public static bool Recognizes(string text) =>
        text.Contains("Interbank", StringComparison.OrdinalIgnoreCase) &&
        text.Contains("TUS CONSUMOS", StringComparison.OrdinalIgnoreCase);

    public static ParsedCardStatement Parse(IReadOnlyList<string> rawLines)
    {
        var lines = rawLines.Select(l => l.Trim()).Where(l => l.Length > 0).ToList();
        var text = string.Join("\n", lines);

        if (!Recognizes(text)) throw new StatementException("unsupported_bank", StatementParsers.UnsupportedMessage);

        var suffixMatch = CardSuffix.Match(text);
        if (!suffixMatch.Success)
            throw new StatementException("unreadable_statement", "No encontramos el número de la tarjeta en el estado de cuenta.");
        if (!suffixMatch.Groups[2].Value.Equals("SOLES", StringComparison.OrdinalIgnoreCase))
            throw new StatementException("unsupported_currency", "Esta tarjeta no es en soles. Por ahora la app solo trabaja en soles.");
        var cardSuffix = suffixMatch.Groups[1].Value;

        var period = PeriodRange.Match(text);
        if (!period.Success)
            throw new StatementException("unreadable_statement", "No encontramos el período del estado de cuenta.");
        var periodStart = new DateOnly(int.Parse(period.Groups[3].Value), int.Parse(period.Groups[2].Value), int.Parse(period.Groups[1].Value));
        var periodEnd = new DateOnly(int.Parse(period.Groups[6].Value), int.Parse(period.Groups[5].Value), int.Parse(period.Groups[4].Value));

        var creditLineMatch = CreditLineRegex.Match(text);
        if (!creditLineMatch.Success)
            throw new StatementException("unreadable_statement", "No encontramos la línea de crédito del estado de cuenta.");
        var creditLine = ToDecimal(creditLineMatch.Groups[1].Value);

        var deudaMatch = DeudaTotalRegex.Match(text);
        if (!deudaMatch.Success)
            throw new StatementException("unreadable_statement", "No encontramos la deuda total del estado de cuenta.");
        var usedLine = ToDecimal(deudaMatch.Groups[1].Value);

        var warnings = new List<string>();
        var movements = new List<ParsedCardMovement>();
        var installments = new List<ParsedCardInstallmentMovement>();
        ParseMovements(lines, periodEnd, movements, installments, warnings);

        if (movements.Count == 0 && installments.Count == 0)
            throw new StatementException("no_movements", "Este estado de cuenta no tiene movimientos.");

        return new ParsedCardStatement("Interbank", cardSuffix, "PEN", periodStart, periodEnd, creditLine, usedLine, movements, installments, warnings);
    }

    // El estado de cuenta tiene tres secciones de fila simple ("PAGOS REALIZADOS", "TUS CONSUMOS", "OTROS COBROS") y una de
    // cuotas ("TUS CONSUMOS EN CUOTAS"), cada una cerrada por "SUBTOTAL". Se recorre una vez llevando en qué sección se está.
    private static void ParseMovements(List<string> lines, DateOnly periodEnd, List<ParsedCardMovement> movements,
        List<ParsedCardInstallmentMovement> installments, List<string> warnings)
    {
        string? section = null;
        var unreadable = 0;

        foreach (var line in lines)
        {
            if (line.Equals("PAGOS REALIZADOS", StringComparison.OrdinalIgnoreCase)) { section = "simple"; continue; }
            if (line.Equals("TUS CONSUMOS", StringComparison.OrdinalIgnoreCase)) { section = "simple"; continue; }
            if (line.StartsWith("TUS CONSUMOS EN CUOTAS", StringComparison.OrdinalIgnoreCase)) { section = "installments"; continue; }
            if (line.StartsWith("OTROS COBROS", StringComparison.OrdinalIgnoreCase)) { section = "simple"; continue; }
            if (line.StartsWith("SUBTOTAL", StringComparison.OrdinalIgnoreCase)) { section = null; continue; }
            if (section == null) continue;

            // Líneas de encabezado, el nombre del titular o de contexto dentro de una sección: no son movimientos.
            // Una fila de verdad siempre empieza con "DD-Mes "; lo que no tiene esa forma se ignora sin avisar.
            if (!LooksLikeRow.IsMatch(line)) continue;

            if (section == "installments")
            {
                var m = InstallmentRow.Match(line);
                if (!m.Success) { unreadable++; continue; }

                var date = InferDate(int.Parse(m.Groups[1].Value), m.Groups[2].Value, periodEnd);
                if (date == null) { unreadable++; continue; }
                var current = int.Parse(m.Groups[4].Value) - int.Parse(m.Groups[5].Value);
                var total = int.Parse(m.Groups[4].Value);
                if (current < 1 || total < current) { unreadable++; continue; }

                var tea = double.TryParse(m.Groups[6].Value, NumberStyles.Any, CultureInfo.InvariantCulture, out var rate) ? rate : (double?)null;
                var price = ToDecimal(m.Groups[7].Value);
                var paymentSoles = ToDecimal(m.Groups[11].Value);
                var rawDescription = m.Groups[3].Value.Trim();
                installments.Add(new ParsedCardInstallmentMovement(date.Value, rawDescription, CleanDescription(rawDescription), price, current, total, tea, paymentSoles));
                continue;
            }

            var two = SimpleRow2.Match(line);
            var one = two.Success ? null : SimpleRow1.Match(line);
            var match = two.Success ? two : one;
            if (match is not { Success: true }) { unreadable++; continue; }

            var mDate = InferDate(int.Parse(match.Groups[1].Value), match.Groups[2].Value, periodEnd);
            if (mDate == null) { unreadable++; continue; }

            var raw = match.Groups[3].Value.Trim();
            var soles = ToDecimal(match.Groups[4].Value);
            movements.Add(new ParsedCardMovement(mDate.Value, raw, CleanDescription(raw), Math.Abs(soles), soles >= 0));
        }

        if (unreadable > 0)
            warnings.Add($"No pudimos leer {(unreadable == 1 ? "un movimiento" : $"{unreadable} movimientos")} del estado de cuenta.");
    }

    private static string CleanDescription(string raw) => Regex.Replace(raw.Trim(), @"\s{2,}", " ").Trim();

    // El estado de cuenta solo trae día y mes abreviado (sin año): el año es el del cierre, o el anterior si el mes es posterior
    private static DateOnly? InferDate(int day, string monthAbbrev, DateOnly periodEnd)
    {
        if (!MonthsEs.TryGetValue(monthAbbrev, out var month)) return null;
        var year = month > periodEnd.Month ? periodEnd.Year - 1 : periodEnd.Year;
        return new DateOnly(year, month, Math.Min(day, DateTime.DaysInMonth(year, month)));
    }
}
