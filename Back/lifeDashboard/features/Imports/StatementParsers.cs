namespace lifeDashboard.features.Imports;

// Reconoce de qué banco es un estado de cuenta y lo lee con el parser que le corresponde. Para sumar un banco: un parser
// nuevo junto a los demás, una línea aquí y el nombre en SUPPORTED_BANKS de Utils/Import.js.
public static class StatementParsers
{
    // Los nombres con los que se guardan los bancos del usuario al importar
    public static readonly string[] Supported = ["BBVA", "BCP", "Interbank"];

    public const string UnsupportedMessage =
        "No reconocemos este estado de cuenta. Por ahora leemos el de BBVA (cuenta de ahorros o sueldo en soles), el de BCP (cuenta de ahorros en soles) y el de Interbank (cuenta simple en soles).";

    public static ParsedStatement Parse(IReadOnlyList<PdfLine> lines)
    {
        var text = string.Join("\n", lines.Select(l => l.Text));

        if (BbvaStatementParser.Recognizes(text)) return BbvaStatementParser.Parse(lines.Select(l => l.Text).ToList());
        if (BcpStatementParser.Recognizes(text)) return BcpStatementParser.Parse(lines);
        if (InterbankStatementParser.Recognizes(text)) return InterbankStatementParser.Parse(lines.Select(l => l.Text).ToList());

        throw new StatementException("unsupported_bank", UnsupportedMessage);
    }
}
