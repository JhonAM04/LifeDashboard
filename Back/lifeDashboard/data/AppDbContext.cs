using lifeDashboard.features.Auth;
using lifeDashboard.features.Tasks;
using lifeDashboard.features.Finance;
using lifeDashboard.features.Dashboard;
using lifeDashboard.features.Feedback;
using lifeDashboard.features.Money;
using lifeDashboard.features.Preferences;
using Microsoft.EntityFrameworkCore;

namespace lifeDashboard.data;
public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<User> Users { get; set; } = null!;
    public DbSet<UserTask> Tasks { get; set; } = null!;
    public DbSet<Category> Categories { get; set; } = null!;
    public DbSet<Wallet> Wallets { get; set; } = null!;
    public DbSet<Income> Incomes { get; set; } = null!;
    public DbSet<Expense> Expenses { get; set; } = null!;
    public DbSet<SavingsMovement> SavingsMovements { get; set; } = null!;
    public DbSet<RefreshToken> RefreshTokens { get; set; } = null!;
    public DbSet<EmailVerificationCode> EmailVerificationCodes { get; set; } = null!;
    public DbSet<Subscription> Subscriptions { get; set; } = null!;
    public DbSet<FeedbackReport> FeedbackReports { get; set; } = null!;
    public DbSet<Bank> Banks { get; set; } = null!;
    public DbSet<CreditCard> CreditCards { get; set; } = null!;
    public DbSet<UserPreferences> UserPreferences { get; set; } = null!;
    public DbSet<ExchangeRate> ExchangeRates { get; set; } = null!;

    // Cada vez que cambia el saldo de ahorro (ingreso, traspaso o ajuste manual) se anota en el historial,
    // dentro de la misma transacción que el cambio. Así los controladores no tienen que acordarse de hacerlo.
    private void RecordSavingsMovements()
    {
        var changedWallets = ChangeTracker.Entries<Wallet>()
            .Where(e => e.State == EntityState.Modified && e.Property(w => w.SavingsBalance).IsModified)
            .ToList();

        foreach (var entry in changedWallets)
        {
            var previous = entry.Property(w => w.SavingsBalance).OriginalValue;
            var delta = entry.Entity.SavingsBalance - previous;
            if (delta == 0) continue;

            SavingsMovements.Add(new SavingsMovement
            {
                UserId = entry.Entity.UserId,
                Amount = delta,
                BalanceAfter = entry.Entity.SavingsBalance
            });
        }
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        RecordSavingsMovements();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        RecordSavingsMovements();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.Entity<EmailVerificationCode>()
            .HasIndex(v => new { v.Email, v.CreatedAt });
        // Garantizar que el Email sea único en la base de datos
        modelBuilder.Entity<User>()
            .HasIndex(u => u.Email)
            .IsUnique();
        // Configuración de clave foránea y eliminación en cascada
        modelBuilder.Entity<UserTask>()
            .HasOne(t => t.User)
            .WithMany()
            .HasForeignKey(t => t.UserId)
            .OnDelete(DeleteBehavior.Cascade);
        
        modelBuilder.Entity<Wallet>()
            .HasOne(w => w.User)
            .WithOne()
            .HasForeignKey<Wallet>(w => w.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<SavingsMovement>()
            .HasOne(m => m.User)
            .WithMany()
            .HasForeignKey(m => m.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        // El historial se consulta siempre por usuario y por fecha
        modelBuilder.Entity<SavingsMovement>()
            .HasIndex(m => new { m.UserId, m.CreatedAt });

        modelBuilder.Entity<RefreshToken>()
            .HasOne(t => t.User)
            .WithMany()
            .HasForeignKey(t => t.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        // Se busca siempre por el hash del token que manda el cliente
        modelBuilder.Entity<RefreshToken>()
            .HasIndex(t => t.TokenHash)
            .IsUnique();

        modelBuilder.Entity<Subscription>()
            .HasOne(s => s.User)
            .WithMany()
            .HasForeignKey(s => s.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Subscription>()
            .HasOne(s => s.Category)
            .WithMany()
            .HasForeignKey(s => s.CategoryId)
            .OnDelete(DeleteBehavior.Cascade);

        // El proceso de cobros busca por usuario las suscripciones activas con fecha vencida
        modelBuilder.Entity<Subscription>()
            .HasIndex(s => new { s.UserId, s.NextDueDate });

        // Al borrar una suscripción sus gastos se conservan, solo pierden el enlace
        modelBuilder.Entity<Expense>()
            .HasOne<Subscription>()
            .WithMany()
            .HasForeignKey(e => e.SubscriptionId)
            .OnDelete(DeleteBehavior.SetNull);

        // Un cobro de una suscripción se registra una sola vez, pase lo que pase con peticiones simultáneas
        modelBuilder.Entity<Expense>()
            .HasIndex(e => new { e.SubscriptionId, e.SubscriptionDueDate })
            .IsUnique()
            .HasFilter("\"SubscriptionId\" IS NOT NULL");

        modelBuilder.Entity<FeedbackReport>()
            .HasOne(r => r.User)
            .WithMany()
            .HasForeignKey(r => r.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        // Se cuenta por usuario y por fecha para limitar los envíos seguidos
        modelBuilder.Entity<FeedbackReport>()
            .HasIndex(r => new { r.UserId, r.CreatedAt });

        // Una fila de preferencias por usuario (la clave es el propio usuario); se borra con la cuenta
        modelBuilder.Entity<UserPreferences>(entity =>
        {
            entity.HasKey(p => p.UserId);
            entity.HasOne(p => p.User).WithOne().HasForeignKey<UserPreferences>(p => p.UserId).OnDelete(DeleteBehavior.Cascade);
            entity.Property(p => p.Background).HasMaxLength(20);
            entity.Property(p => p.TextSize).HasMaxLength(20);
            entity.Property(p => p.TextColor).HasMaxLength(20);
            entity.Property(p => p.FontFamily).HasMaxLength(20);
        });

        // Moneda principal del usuario; las cuentas que ya existían quedan en soles
        modelBuilder.Entity<User>().Property(u => u.Currency).HasMaxLength(3).HasDefaultValue("PEN");
        modelBuilder.Entity<Income>().Property(i => i.OriginalCurrency).HasMaxLength(3);
        modelBuilder.Entity<Subscription>().Property(s => s.Currency).HasMaxLength(3);

        // Un tipo de cambio por moneda (se reemplazan todos en cada consulta a la API)
        modelBuilder.Entity<ExchangeRate>(entity =>
        {
            entity.HasKey(r => r.Code);
            entity.Property(r => r.Code).HasMaxLength(3);
            entity.Property(r => r.Source).HasMaxLength(40);
        });

        modelBuilder.Entity<Bank>()
            .HasOne(b => b.User)
            .WithMany()
            .HasForeignKey(b => b.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        // Un usuario no repite el nombre de un banco (la comparación sin mayúsculas la hace el controlador)
        modelBuilder.Entity<Bank>().HasIndex(b => new { b.UserId, b.Name }).IsUnique();

        // Al borrar un banco, lo que lo usaba se conserva y queda sin banco
        modelBuilder.Entity<Expense>().HasOne(e => e.Bank).WithMany().HasForeignKey(e => e.BankId).OnDelete(DeleteBehavior.SetNull);
        modelBuilder.Entity<Income>().HasOne(i => i.Bank).WithMany().HasForeignKey(i => i.BankId).OnDelete(DeleteBehavior.SetNull);
        modelBuilder.Entity<Subscription>().HasOne(s => s.Bank).WithMany().HasForeignKey(s => s.BankId).OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<CreditCard>()
            .HasOne(c => c.User)
            .WithMany()
            .HasForeignKey(c => c.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        // Un usuario no repite el nombre de una tarjeta (la comparación sin mayúsculas la hace el controlador)
        modelBuilder.Entity<CreditCard>().HasIndex(c => new { c.UserId, c.Name }).IsUnique();
        modelBuilder.Entity<CreditCard>().Property(c => c.Currency).HasMaxLength(3);

        // Al borrar el banco emisor, la tarjeta se conserva y queda sin banco (es solo una etiqueta, como en Expense/Income/Subscription)
        modelBuilder.Entity<CreditCard>().HasOne(c => c.Bank).WithMany().HasForeignKey(c => c.BankId).OnDelete(DeleteBehavior.SetNull);

        // Al borrar una tarjeta de crédito, lo que la usaba se conserva y queda sin tarjeta
        modelBuilder.Entity<Expense>().HasOne(e => e.CreditCard).WithMany().HasForeignKey(e => e.CreditCardId).OnDelete(DeleteBehavior.SetNull);
        modelBuilder.Entity<Subscription>().HasOne(s => s.CreditCard).WithMany().HasForeignKey(s => s.CreditCardId).OnDelete(DeleteBehavior.SetNull);

        // Todo se consulta por usuario. El índice único de abajo es parcial (solo filas importadas), así que no sustituye a estos.
        modelBuilder.Entity<Expense>().HasIndex(e => e.UserId);
        modelBuilder.Entity<Income>().HasIndex(i => i.UserId);

        // Un movimiento importado de un estado de cuenta se guarda una sola vez por usuario, pase lo que pase con peticiones simultáneas
        modelBuilder.Entity<Expense>()
            .HasIndex(e => new { e.UserId, e.ImportKey })
            .IsUnique()
            .HasFilter("\"ImportKey\" IS NOT NULL");

        modelBuilder.Entity<Income>()
            .HasIndex(i => new { i.UserId, i.ImportKey })
            .IsUnique()
            .HasFilter("\"ImportKey\" IS NOT NULL");

        // Sembrado de Categorías por defecto
        modelBuilder.Entity<Category>().HasData(
            new Category { Id = Guid.Parse("11111111-1111-1111-1111-111111111111"), Name = "Comida", IsDefault = true, UserId = null },
            new Category { Id = Guid.Parse("22222222-2222-2222-2222-222222222222"), Name = "Medicina", IsDefault = true, UserId = null },
            new Category { Id = Guid.Parse("33333333-3333-3333-3333-333333333333"), Name = "Servicios", IsDefault = true, UserId = null }
        );
    }
}
