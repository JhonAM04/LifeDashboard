namespace lifeDashboard.features.Preferences;

public record PreferencesResponse(string Background, string TextSize, string TextColor, string FontFamily, bool PerformanceMode);

// Se envían siempre todas las preferencias: el cliente guarda el conjunto completo que está viendo
public record UpdatePreferencesRequest(string? Background, string? TextSize, string? TextColor, string? FontFamily, bool PerformanceMode);
