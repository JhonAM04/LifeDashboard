using lifeDashboard.features.Auth;

namespace lifeDashboard.features.Finance;

public class Income
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Description { get; set; } // ej: "Sueldo de Fin de Mes", "Proyecto Freelance"
    public decimal TotalAmount { get; set; }
    
    // Porcentaje destinado a Ahorro (ej: 10 para 10%)
    public decimal SavingsPercentage { get; set; } = 0m;
    
    // Montos calculados
    public decimal SavingsAmount { get; set; }
    public decimal SpendableAmount { get; set; }
    
    // Fecha en la que se recibe/recibirá el ingreso
    public DateTime IncomeDate { get; set; }
    
    // Indica si el dinero ya impactó los saldos de la Billetera
    public bool IsReceived { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Banco al que llega el ingreso; null = sin banco. Es solo una etiqueta: no mueve ningún saldo.
    public Guid? BankId { get; set; }
    public Bank? Bank { get; set; }

    // Ingreso cargado desde un estado de cuenta: historial que no mueve el saldo de la billetera. ImportKey evita importarlo dos veces.
    public bool IsImported { get; set; }
    public string? ImportKey { get; set; }

    // Si el ingreso fue en otra moneda: TotalAmount ya está convertido a la moneda principal y aquí queda el monto original
    // (ej. USD 500) y el tipo de cambio que se usó (unidades de la moneda principal por 1 de la original). null = en la principal.
    public string? OriginalCurrency { get; set; }
    public decimal? OriginalAmount { get; set; }
    public decimal? ExchangeRate { get; set; }

    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
}