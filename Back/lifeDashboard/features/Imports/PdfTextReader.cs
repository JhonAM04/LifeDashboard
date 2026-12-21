using UglyToad.PdfPig;
using UglyToad.PdfPig.Exceptions;

namespace lifeDashboard.features.Imports;

// Una palabra de la página con su posición horizontal (puntos del PDF). La posición hace falta cuando el banco no marca si un
// importe es cargo o abono con un signo, sino con la columna en la que lo imprime.
public record PdfWord(string Text, double Left, double Right);

public record PdfLine(List<PdfWord> Words)
{
    public string Text => string.Join(" ", Words.Select(w => w.Text));
}

// Saca el texto de un PDF como líneas, de arriba abajo y de izquierda a derecha, tal como se ve en la página.
// No guarda nada: trabaja sobre el flujo en memoria.
public static class PdfTextReader
{
    private const int MaxPages = 40;

    // Dos palabras están en la misma línea si sus centros verticales difieren menos que esto (puntos del PDF)
    private const double LineTolerance = 3.0;

    public static List<string> ReadLines(Stream pdf, string? password) =>
        ReadPositionedLines(pdf, password).Select(line => line.Text).ToList();

    public static List<PdfLine> ReadPositionedLines(Stream pdf, string? password)
    {
        try
        {
            var options = new ParsingOptions { UseLenientParsing = true, Password = password ?? string.Empty };
            using var document = PdfDocument.Open(pdf, options);

            if (document.NumberOfPages > MaxPages)
                throw new StatementException("too_many_pages", $"El PDF tiene demasiadas páginas ({document.NumberOfPages}). Sube el estado de cuenta de un solo mes.");

            var lines = new List<PdfLine>();
            foreach (var page in document.GetPages())
            {
                // Solo texto horizontal: el texto girado (como la dirección del banco en el margen, letra por letra) se mezclaría
                // con las filas de la tabla
                var words = page.GetWords()
                    .Where(w => w.TextOrientation == UglyToad.PdfPig.Content.TextOrientation.Horizontal)
                    .OrderByDescending(w => w.BoundingBox.Centroid.Y)
                    .ToList();
                var current = new List<UglyToad.PdfPig.Content.Word>();
                double? lineY = null;

                void Flush()
                {
                    if (current.Count == 0) return;
                    lines.Add(new PdfLine(current
                        .OrderBy(w => w.BoundingBox.Left)
                        .Select(w => new PdfWord(w.Text, w.BoundingBox.Left, w.BoundingBox.Right))
                        .ToList()));
                    current.Clear();
                }

                foreach (var word in words)
                {
                    var y = word.BoundingBox.Centroid.Y;
                    if (lineY == null || Math.Abs(lineY.Value - y) > LineTolerance)
                    {
                        Flush();
                        lineY = y;
                    }
                    current.Add(word);
                }
                Flush();
            }
            return lines;
        }
        catch (PdfDocumentEncryptedException)
        {
            throw string.IsNullOrEmpty(password)
                ? new StatementException("password_required", "Este PDF está protegido con contraseña. Escríbela para poder leerlo.")
                : new StatementException("wrong_password", "La contraseña del PDF no es correcta.");
        }
        catch (StatementException)
        {
            throw;
        }
        catch (Exception)
        {
            // Cualquier otro fallo del lector: el archivo está dañado o no es un PDF de texto
            throw new StatementException("unreadable_pdf", "No pudimos leer el archivo. Asegúrate de subir el PDF del estado de cuenta tal como lo descargaste del banco.");
        }
    }
}
