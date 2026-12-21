namespace lifeDashboard.features.Imports;

// Error de lectura o de negocio al importar un estado de cuenta. Code identifica el caso para que la app muestre
// lo que corresponde (por ejemplo pedir la contraseña del PDF); StatusCode es el código HTTP de la respuesta.
public class StatementException : Exception
{
    public string Code { get; }
    public int StatusCode { get; }

    public StatementException(string code, string message, int statusCode = 422) : base(message)
    {
        Code = code;
        StatusCode = statusCode;
    }
}

// Un movimiento del estado de cuenta tal como lo leyó el parser. Amount siempre es positivo: IsDebit dice si salió plata.
// RawDescription es el texto original (sirve para reconocer el movimiento si se vuelve a importar); Description es el
// texto limpio que se muestra. Si fue una compra en moneda extranjera, el banco ya la convirtió a soles (Amount) y las
// tres últimas propiedades guardan el monto original y el tipo de cambio.
public record ParsedMovement(
    DateOnly OperationDate,
    DateOnly ValueDate,
    string RawDescription,
    string Description,
    decimal Amount,
    bool IsDebit,
    decimal BalanceAfter,
    bool BalanceOk,
    string? OriginalCurrency,
    decimal? OriginalAmount,
    decimal? ExchangeRate
);

public record ParsedStatement(
    string Bank,
    string AccountType,
    string AccountSuffix,
    string Currency,
    DateOnly PeriodEnd,
    decimal OpeningBalance,
    decimal ClosingBalance,
    List<ParsedMovement> Movements,
    List<string> Warnings,
    bool TotalsOk
);
