namespace lifeDashboard.features.Auth;

public static class VerificationPolicy
{
    // Vida útil de un código de verificación: pasado este tiempo ya no sirve y hay que pedir otro.
    public const int CodeLifetimeMinutes = 15;
}
