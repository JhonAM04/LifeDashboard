namespace lifeDashboard.features.Finance;

// Cálculo de las fechas de cobro de una suscripción mensual. Todas las fechas son medianoche UTC.
public static class SubscriptionSchedule
{
    // Fecha de cobro de un mes: el día pedido, o el último del mes si no existe (el 31 en febrero cae el 28 o 29).
    public static DateTime InMonth(int year, int month, int dayOfMonth) =>
        new(year, month, Math.Min(dayOfMonth, DateTime.DaysInMonth(year, month)), 0, 0, 0, DateTimeKind.Utc);

    // El día de calendario de una fecha, como medianoche UTC
    public static DateTime AsDay(DateTime date) => new(date.Year, date.Month, date.Day, 0, 0, 0, DateTimeKind.Utc);

    // Cobro del mes siguiente al de `due`
    public static DateTime Next(DateTime due, int dayOfMonth)
    {
        var firstOfNextMonth = new DateTime(due.Year, due.Month, 1, 0, 0, 0, DateTimeKind.Utc).AddMonths(1);
        return InMonth(firstOfNextMonth.Year, firstOfNextMonth.Month, dayOfMonth);
    }

    // Primer cobro que cae en `from` o después
    public static DateTime OnOrAfter(DateTime from, int dayOfMonth)
    {
        var day = AsDay(from);
        var candidate = InMonth(day.Year, day.Month, dayOfMonth);
        return candidate >= day ? candidate : Next(candidate, dayOfMonth);
    }

    // Cuántos cobros hay desde `nextDue` hasta `today` incluidos (los pendientes). Tope para no iterar sin fin.
    public static int CountDue(DateTime nextDue, int dayOfMonth, DateTime today, int cap = 24)
    {
        var count = 0;
        var due = nextDue;
        while (due <= today && count < cap)
        {
            count++;
            due = Next(due, dayOfMonth);
        }
        return count;
    }
}
