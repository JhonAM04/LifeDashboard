namespace lifeDashboard.features.Finance;

// Cálculos de un pago a cuotas con cuota fija (el sistema que usan los bancos y las tiendas). La tasa mensual sale de la
// TEA (tasa efectiva anual). Los montos se redondean a céntimos; la tasa se calcula con decimales sin redondear.
// Hay una copia de estas fórmulas en la web y el móvil (Utils/Installments.js) para el cálculo en vivo del formulario:
// si se cambia una, hay que cambiar la otra.
public static class Installments
{
    public const int MinCount = 2;
    public const int MaxCount = 120;

    // Tasa mensual máxima que se acepta (100 % al mes): más allá casi seguro es un error al escribir los montos.
    private const double MaxMonthlyRate = 1.0;

    // El monto de cada cuota se redondea a céntimos, así que n cuotas pueden diferir del precio hasta medio céntimo cada una
    private static decimal Slack(int count) => count * 0.005m;

    public static double MonthlyFromAnnual(double annualRate) => Math.Pow(1 + annualRate, 1.0 / 12) - 1;

    public static double AnnualFromMonthly(double monthlyRate) => Math.Pow(1 + monthlyRate, 12) - 1;

    // Cuota fija que paga `principal` en `count` meses a la tasa mensual dada
    public static decimal Payment(decimal principal, double monthlyRate, int count)
    {
        if (monthlyRate <= 0) return Math.Round(principal / count, 2);
        var i = monthlyRate;
        var payment = (double)principal * i / (1 - Math.Pow(1 + i, -count));
        return Math.Round((decimal)payment, 2);
    }

    // Tasa mensual que hace que `count` cuotas de `payment` paguen exactamente `principal`.
    // 0 si no hay interés. null si los datos no cuadran: el precio no puede ser mayor al total de las cuotas ni la tasa pasar del tope.
    public static double? ImpliedMonthlyRate(decimal principal, decimal payment, int count)
    {
        var total = payment * count;
        if (principal > total + Slack(count)) return null;
        if (total - principal <= Slack(count)) return 0;

        double Pv(double i) => (double)payment * (1 - Math.Pow(1 + i, -count)) / i;
        var target = (double)principal;
        double lo = 0, hi = MaxMonthlyRate;
        if (Pv(hi) > target) return null;

        for (var step = 0; step < 200; step++)
        {
            var mid = (lo + hi) / 2;
            if (Pv(mid) > target) lo = mid;
            else hi = mid;
        }
        return (lo + hi) / 2;
    }

    // Capital que aún se debe después de pagar `paid` cuotas
    public static decimal BalanceAfter(decimal principal, decimal payment, double monthlyRate, int paid)
    {
        if (paid <= 0) return principal;
        if (monthlyRate <= 0) return Math.Max(principal - payment * paid, 0m);
        var growth = Math.Pow(1 + monthlyRate, paid);
        var balance = (double)principal * growth - (double)payment * (growth - 1) / monthlyRate;
        return Math.Max(Math.Round((decimal)balance, 2), 0m);
    }

    // Resumen de un plan. principal = precio al contado (null si el usuario no lo dijo: entonces no se conoce el interés).
    public record Summary(decimal RemainingDebt, decimal? TotalInterest, decimal? RemainingInterest, decimal? AnnualRatePercent);

    public static Summary Summarize(decimal payment, int count, int done, decimal? principal)
    {
        var remaining = Math.Max(count - done, 0);
        var remainingDebt = Math.Round(payment * remaining, 2);
        if (principal is not decimal price) return new Summary(remainingDebt, null, null, null);

        var rate = ImpliedMonthlyRate(price, payment, count);
        if (rate is not double monthly) return new Summary(remainingDebt, null, null, null);

        var totalInterest = Math.Max(Math.Round(payment * count - price, 2), 0m);
        if (monthly == 0) return new Summary(remainingDebt, 0m, 0m, 0m);

        var remainingInterest = Math.Max(Math.Round(remainingDebt - BalanceAfter(price, payment, monthly, done), 2), 0m);
        return new Summary(remainingDebt, totalInterest, remainingInterest, Math.Round((decimal)AnnualFromMonthly(monthly) * 100, 2));
    }
}
