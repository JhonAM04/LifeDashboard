using System.Globalization;
using System.Text.RegularExpressions;

namespace lifeDashboard.features.Imports;

// Lee el estado de cuenta en PDF de una tarjeta de crédito de Banco Ripley a partir de sus líneas de texto.
//
// Cada movimiento es una sola fila de texto (a diferencia de BBVA, acá no se parte en varias líneas), con forma
// "fechaOp fechaProc [ticket] descripción [T] [monto TEA% cuotaActual/cuotaTotal capital interés] total". El número de
// ticket y los datos de cuotas son opcionales, así que se intentan los patrones más específicos primero. La primera fila
// siempre es "SALDO INICIAL" (la deuda que traía del período anterior): no es un movimiento nuevo, se ignora.
public static class RipleyCreditCardStatementParser
{
    // Casi todos los montos usan coma de miles (8,500.00), pero la columna "Monto" de una compra a cuotas a veces no
    // (3976.86): se acepta con o sin separador.
    private const string Money = @"-?\d+(?:,\d{3})*\.\d{2}";
    private const string DatePart = @"(\d{2})/([A-ZÉ]{3})/(\d{4})";

    private static readonly Regex CardSuffix = new(@"Número de Tarjeta Ripley:\s*\d*\*+(\d{4})", RegexOptions.Compiled);
    private static readonly Regex PeriodRange = new($@"{DatePart}-{DatePart}", RegexOptions.Compiled);
    private static readonly Regex CreditLineRegex = new(@"Linea de crédito\s*\(1\)[\s\S]*?S/\s*([\d,]+\.\d{2})", RegexOptions.Compiled);
    private static readonly Regex DeudaTotalRegex = new(
        $@"Crédito Utilizado[\s\S]*?S/\s*({Money})\s*S/\s*({Money})\s*S/\s*({Money})", RegexOptions.Compiled);

    // Fila de una compra a cuotas: dos fechas, descripción, T, monto, TEA%, cuotaActual/cuotaTotal, capital, interés, total
    private static readonly Regex InstallmentRow = new(
        $@"^{DatePart}\s+{DatePart}\s+(.+?)\s+T\s+({Money})\s+([\d.]+)%\s+(\d{{2}})/(\d{{2}})\s+({Money})\s+({Money})\s+({Money})$",
        RegexOptions.Compiled);

    // Fila simple con número de ticket (6 caracteres alfanuméricos en mayúsculas, ej. "1DJJ7K")
    private static readonly Regex SimpleRowWithTicket = new(
        $@"^{DatePart}\s+{DatePart}\s+([A-Z0-9]{{5,8}})\s+(.+?)\s+T\s+({Money})$", RegexOptions.Compiled);

    // Fila simple sin ticket, con la marca T/A
    private static readonly Regex SimpleRowWithFlag = new(
        $@"^{DatePart}\s+{DatePart}\s+(.+?)\s+T\s+({Money})$", RegexOptions.Compiled);

    // Fila simple sin ticket ni marca T/A (algunos cargos, como el seguro de desgravamen, no la traen)
    private static readonly Regex SimpleRowBare = new(
        $@"^{DatePart}\s+{DatePart}\s+(.+?)\s+({Money})$", RegexOptions.Compiled);

    private static readonly Regex SaldoInicial = new($@"^SALDO INICIAL\s+({Money})$", RegexOptions.Compiled);

    private static readonly Dictionary<string, int> MonthsEs = new(StringComparer.OrdinalIgnoreCase)
    {
        ["ENE"] = 1, ["FEB"] = 2, ["MAR"] = 3, ["ABR"] = 4, ["MAY"] = 5, ["JUN"] = 6,
        ["JUL"] = 7, ["AGO"] = 8, ["SET"] = 9, ["SEP"] = 9, ["OCT"] = 10, ["NOV"] = 11, ["DIC"] = 12,
    };

    private static decimal ToDecimal(string text) => decimal.Parse(text.Replace(",", "").Trim(), CultureInfo.InvariantCulture);

    public static bool Recognizes(string text) =>
        text.Contains("Ripley", StringComparison.OrdinalIgnoreCase) &&
        text.Contains("Tarjeta de Crédito Ripley", StringComparison.OrdinalIgnoreCase);

    public static ParsedCardStatement Parse(IReadOnlyList<string> rawLines)
    {
        var lines = rawLines.Select(l => l.Trim()).Where(l => l.Length > 0).ToList();
        var text = string.Join("\n", lines);

        if (!Recognizes(text)) throw new StatementException("unsupported_bank", StatementParsers.UnsupportedMessage);

        var suffixMatch = CardSuffix.Match(text);
        if (!suffixMatch.Success)
            throw new StatementException("unreadable_statement", "No encontramos el número de la tarjeta en el estado de cuenta.");
        var cardSuffix = suffixMatch.Groups[1].Value;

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

        // Crédito utilizado + cargos = deuda total: esa es la deuda real de la tarjeta (el tercer monto de la fila)
        var deudaMatch = DeudaTotalRegex.Match(text);
        if (!deudaMatch.Success)
            throw new StatementException("unreadable_statement", "No encontramos la deuda total del estado de cuenta.");
        var usedLine = ToDecimal(deudaMatch.Groups[3].Value);

        var warnings = new List<string>();
        var movements = new List<ParsedCardMovement>();
        var installments = new List<ParsedCardInstallmentMovement>();
        ParseMovements(lines, movements, installments, warnings);

        if (movements.Count == 0 && installments.Count == 0)
            throw new StatementException("no_movements", "Este estado de cuenta no tiene movimientos.");

        return new ParsedCardStatement("Ripley", cardSuffix, "PEN", periodStart.Value, periodEnd.Value, creditLine, usedLine,
            movements, installments, warnings);
    }

    private static void ParseMovements(List<string> lines, List<ParsedCardMovement> movements, List<ParsedCardInstallmentMovement> installments, List<string> warnings)
    {
        var headerEnd = lines.FindIndex(l => l.Contains("Capital Interés", StringComparison.OrdinalIgnoreCase));
        var footer = lines.FindIndex(l => l.StartsWith("¿Cómo se calcula", StringComparison.OrdinalIgnoreCase));
        if (headerEnd < 0) return;
        var start = headerEnd + 1;
        var end = footer >= 0 ? footer : lines.Count;

        var unreadable = 0;
        for (var i = start; i < end; i++)
        {
            var line = lines[i];
            if (SaldoInicial.IsMatch(line)) continue; // es la deuda del período anterior, no un movimiento nuevo

            var installment = InstallmentRow.Match(line);
            if (installment.Success)
            {
                var date = new DateOnly(int.Parse(installment.Groups[3].Value), MonthsEs[installment.Groups[2].Value], int.Parse(installment.Groups[1].Value));
                var description = CleanDescription(installment.Groups[7].Value);
                var price = ToDecimal(installment.Groups[8].Value);
                var tea = double.TryParse(installment.Groups[9].Value, NumberStyles.Any, CultureInfo.InvariantCulture, out var rate) ? rate : (double?)null;
                var current = int.Parse(installment.Groups[10].Value);
                var total = int.Parse(installment.Groups[11].Value);
                var payment = ToDecimal(installment.Groups[14].Value);
                if (current < 1 || total < current) { unreadable++; continue; }
                installments.Add(new ParsedCardInstallmentMovement(date, installment.Groups[7].Value.Trim(), description, price, current, total, tea, payment));
                continue;
            }

            var withTicket = SimpleRowWithTicket.Match(line);
            if (withTicket.Success)
            {
                AddSimple(movements, withTicket, descriptionGroup: 8, totalGroup: 9, unreadable: ref unreadable);
                continue;
            }

            var withFlag = SimpleRowWithFlag.Match(line);
            if (withFlag.Success)
            {
                AddSimple(movements, withFlag, descriptionGroup: 7, totalGroup: 8, unreadable: ref unreadable);
                continue;
            }

            var bare = SimpleRowBare.Match(line);
            if (bare.Success)
            {
                AddSimple(movements, bare, descriptionGroup: 7, totalGroup: 8, unreadable: ref unreadable);
                continue;
            }

            unreadable++;
        }

        if (unreadable > 0)
            warnings.Add($"No pudimos leer {(unreadable == 1 ? "un movimiento" : $"{unreadable} movimientos")} del estado de cuenta.");
    }

    // Las filas simples comparten los mismos 3 primeros grupos de fecha (fecha de operación); solo cambia en qué grupo
    // caen la descripción y el total según traigan ticket y/o la marca T/A.
    private static void AddSimple(List<ParsedCardMovement> movements, Match match, int descriptionGroup, int totalGroup, ref int unreadable)
    {
        var date = ToDate(match.Groups[1].Value, match.Groups[2].Value, match.Groups[3].Value);
        if (date == null) { unreadable++; return; }

        var rawDescription = match.Groups[descriptionGroup].Value.Trim();
        var amount = ToDecimal(match.Groups[totalGroup].Value);
        movements.Add(new ParsedCardMovement(date.Value, rawDescription, CleanDescription(rawDescription), Math.Abs(amount), amount >= 0));
    }

    private static string CleanDescription(string raw) => Regex.Replace(raw.Trim(), @"\s{2,}", " ").Trim();

    private static DateOnly? ToDate(string day, string monthAbbrev, string year)
    {
        if (!MonthsEs.TryGetValue(monthAbbrev, out var month)) return null;
        if (!int.TryParse(day, out var d) || !int.TryParse(year, out var y)) return null;
        return new DateOnly(y, month, d);
    }
}
