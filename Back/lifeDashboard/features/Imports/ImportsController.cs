using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace lifeDashboard.features.Imports;

// Importar el estado de cuenta de un banco. En dos pasos: la vista previa lee el PDF y lo compara con lo que el usuario ya
// tiene (no guarda nada, ni siquiera el archivo); la confirmación guarda lo que el usuario eligió.
[Authorize]
[ApiController]
[Route("api/[controller]")]
public class ImportsController : ControllerBase
{
    private readonly StatementImportService _service;
    private readonly CardStatementImportService _cardService;

    public ImportsController(StatementImportService service, CardStatementImportService cardService)
    {
        _service = service;
        _cardService = cardService;
    }

    private Guid GetUserId() => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private IActionResult Fail(StatementException ex) => StatusCode(ex.StatusCode, new { message = ex.Message, code = ex.Code });

    [HttpPost("statement/preview")]
    [RequestSizeLimit(StatementImportService.MaxRequestBytes)]
    public async Task<IActionResult> Preview(IFormFile? file, [FromForm] string? password, CancellationToken ct)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "Elige el PDF de tu estado de cuenta.", code = "invalid_request" });
        if (file.Length > StatementImportService.MaxBytes)
            return StatusCode(StatusCodes.Status413PayloadTooLarge, new { message = "El archivo es demasiado pesado (el máximo es 5 MB).", code = "too_large" });

        // El PDF se lee en memoria y se descarta: no se escribe en disco
        using var memory = new MemoryStream();
        await file.CopyToAsync(memory, ct);
        memory.Position = 0;

        // Algunos bancos (BCP) anteponen unos bytes de control a la cabecera "%PDF-"; los lectores de PDF lo toleran si está al comienzo
        var head = new byte[1024];
        var headLength = memory.Read(head, 0, head.Length);
        if (System.Text.Encoding.Latin1.GetString(head, 0, headLength).IndexOf("%PDF-", StringComparison.Ordinal) < 0)
            return BadRequest(new { message = "El archivo no es un PDF.", code = "not_pdf" });
        memory.Position = 0;

        try
        {
            return Ok(await _service.PreviewAsync(GetUserId(), memory, password, ct));
        }
        catch (StatementException ex)
        {
            return Fail(ex);
        }
    }

    [HttpPost("statement/confirm")]
    public async Task<IActionResult> Confirm([FromBody] ConfirmImportRequest request, CancellationToken ct)
    {
        try
        {
            return Ok(await _service.ConfirmAsync(GetUserId(), request, DateOnly.FromDateTime(DateTime.UtcNow), ct));
        }
        catch (StatementException ex)
        {
            return Fail(ex);
        }
    }

    // Importar el estado de cuenta de una tarjeta de crédito: misma idea en dos pasos, pero siempre asociado a una tarjeta
    // (una que ya existe o una nueva que se crea al confirmar).
    [HttpPost("card-statement/preview")]
    [RequestSizeLimit(CardStatementImportService.MaxRequestBytes)]
    public async Task<IActionResult> PreviewCard(IFormFile? file, [FromForm] string? password, CancellationToken ct)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "Elige el PDF de tu estado de cuenta.", code = "invalid_request" });
        if (file.Length > CardStatementImportService.MaxBytes)
            return StatusCode(StatusCodes.Status413PayloadTooLarge, new { message = "El archivo es demasiado pesado (el máximo es 5 MB).", code = "too_large" });

        using var memory = new MemoryStream();
        await file.CopyToAsync(memory, ct);
        memory.Position = 0;

        var head = new byte[1024];
        var headLength = memory.Read(head, 0, head.Length);
        if (System.Text.Encoding.Latin1.GetString(head, 0, headLength).IndexOf("%PDF-", StringComparison.Ordinal) < 0)
            return BadRequest(new { message = "El archivo no es un PDF.", code = "not_pdf" });
        memory.Position = 0;

        try
        {
            return Ok(await _cardService.PreviewAsync(GetUserId(), memory, password, ct));
        }
        catch (StatementException ex)
        {
            return Fail(ex);
        }
    }

    [HttpPost("card-statement/confirm")]
    public async Task<IActionResult> ConfirmCard([FromBody] ConfirmCardImportRequest request, CancellationToken ct)
    {
        try
        {
            return Ok(await _cardService.ConfirmAsync(GetUserId(), request, DateOnly.FromDateTime(DateTime.UtcNow), ct));
        }
        catch (StatementException ex)
        {
            return Fail(ex);
        }
    }
}
