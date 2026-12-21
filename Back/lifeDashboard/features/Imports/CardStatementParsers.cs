namespace lifeDashboard.features.Imports;

// Reconoce de qué banco es el estado de cuenta de una tarjeta de crédito y lo lee con el parser que le corresponde. Es un
// catálogo aparte del de cuentas (StatementParsers): el documento de una tarjeta no tiene saldo corrido que cuadrar, tiene
// línea de crédito, y sus compras pueden venir en cuotas.
public static class CardStatementParsers
{
    public static readonly string[] Supported = ["BBVA", "Ripley", "Interbank"];

    public const string UnsupportedMessage =
        "No reconocemos este estado de cuenta de tarjeta de crédito. Por ahora leemos el de BBVA, Ripley e Interbank. Iremos sumando más bancos.";

    public static ParsedCardStatement Parse(IReadOnlyList<PdfLine> lines)
    {
        var text = string.Join("\n", lines.Select(l => l.Text));

        if (BbvaCreditCardStatementParser.Recognizes(text)) return BbvaCreditCardStatementParser.Parse(lines.Select(l => l.Text).ToList());
        if (RipleyCreditCardStatementParser.Recognizes(text)) return RipleyCreditCardStatementParser.Parse(lines.Select(l => l.Text).ToList());
        if (InterbankCreditCardStatementParser.Recognizes(text)) return InterbankCreditCardStatementParser.Parse(lines.Select(l => l.Text).ToList());

        throw new StatementException("unsupported_bank", UnsupportedMessage);
    }
}
