namespace lifeDashboard.features.Money;

// Tipo de cambio de una moneda frente al dólar (USD), tal como lo trajo la última consulta a la API de tipos de cambio.
// Todas las monedas se comparan contra el dólar y de ahí sale el cambio entre cualquier par (ver ExchangeRateService).
// No es de ningún usuario: es una tabla compartida que se renueva sola.
public class ExchangeRate
{
    // Código ISO de la moneda (PEN, EUR...)
    public string Code { get; set; } = string.Empty;

    // Cuántas unidades de esta moneda vale 1 dólar (para PEN, unos 3.44)
    public decimal PerUsd { get; set; }

    // Cuándo se consultó (el mismo valor en todas las filas de una consulta)
    public DateTime FetchedAt { get; set; }

    // De qué API vino
    public string Source { get; set; } = string.Empty;
}
