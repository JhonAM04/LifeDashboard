using System.Net;
using System.Text.RegularExpressions;
using lifeDashboard.features.Auth;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace lifeDashboard.services;

public interface IEmailService
{
    Task SendVerificationCodeAsync(string toEmail, string code);
    Task SendFeedbackAsync(FeedbackEmail feedback);
}

public class EmailService : IEmailService
{
    private readonly IConfiguration _config;
    public EmailService(IConfiguration config) => _config = config;

    private string RequiredSetting(string name)
    {
        var value = _config[$"Smtp:{name}"];
        if (string.IsNullOrWhiteSpace(value))
            throw new InvalidOperationException($"Falta configurar Smtp:{name}.");
        return value;
    }

    // Quita saltos de línea y tabulaciones: lo que escribe el usuario no puede inyectar cabeceras en el correo.
    private static string OneLine(string text) => Regex.Replace(text, @"[\r\n\t]+", " ").Trim();

    public async Task SendVerificationCodeAsync(string toEmail, string code)
    {
        var sender = RequiredSetting("SenderEmail");
        var email = new MimeMessage();
        email.From.Add(new MailboxAddress("Life Dashboard", sender));
        email.To.Add(MailboxAddress.Parse(toEmail));
        email.Subject = "Tu código de verificación - Life Dashboard";
        var body = new BodyBuilder
        {
            TextBody = $"Tu código de verificación es {code}. Expira en {VerificationPolicy.CodeLifetimeMinutes} minutos. Si no solicitaste esta cuenta, ignora este correo.",
            HtmlBody = $"""
                <div style="font-family:Arial,sans-serif;padding:20px;text-align:center">
                    <h2>¡Bienvenido a Life Dashboard!</h2>
                    <p>Tu código de verificación para activar tu cuenta es:</p>
                    <h1 style="color:#4F46E5;letter-spacing:5px;font-size:36px">{code}</h1>
                    <p>Este código expira en {VerificationPolicy.CodeLifetimeMinutes} minutos.</p>
                    <p>Si no solicitaste esta cuenta, ignora este correo.</p>
                </div>
                """
        };
        email.Body = body.ToMessageBody();
        await SendAsync(email);
    }

    // Llega a Feedback:ToEmail; si no está configurado, a la propia cuenta que envía (Smtp:SenderEmail).
    // Reply-To es el correo del usuario: responder desde el buzón le contesta a él.
    public async Task SendFeedbackAsync(FeedbackEmail feedback)
    {
        var sender = RequiredSetting("SenderEmail");
        var destination = _config["Feedback:ToEmail"];
        if (string.IsNullOrWhiteSpace(destination)) destination = sender;

        await SendAsync(BuildFeedbackMessage(sender, destination, feedback));
    }

    public static MimeMessage BuildFeedbackMessage(string sender, string destination, FeedbackEmail feedback)
    {
        var name = OneLine(feedback.Name);
        var email = new MimeMessage();
        email.From.Add(new MailboxAddress("Life Dashboard", sender));
        email.To.Add(MailboxAddress.Parse(destination));
        email.ReplyTo.Add(new MailboxAddress(name, feedback.UserEmail));
        email.Subject = $"[Life Dashboard] {feedback.Subject} - {name}";

        var age = feedback.Age?.ToString() ?? "No indicada";
        var gender = feedback.Gender ?? "No indicado";
        var platform = feedback.AppVersion is null ? feedback.Platform : $"{feedback.Platform} (versión {feedback.AppVersion})";
        var date = feedback.CreatedAtUtc.ToString("yyyy-MM-dd HH:mm") + " UTC";

        string Row(string label, string value) =>
            $"<tr><td style=\"padding:6px 12px 6px 0;color:#64748b;white-space:nowrap;vertical-align:top\">{label}</td><td style=\"padding:6px 0;font-weight:600\">{WebUtility.HtmlEncode(value)}</td></tr>";

        var body = new BodyBuilder
        {
            TextBody = $"""
                Asunto: {feedback.Subject}
                Nombre: {name}
                Correo: {feedback.UserEmail}
                Edad: {age}
                Género: {gender}
                Plataforma: {platform}
                Fecha: {date}

                {feedback.Message}
                """,
            HtmlBody = $"""
                <div style="font-family:Arial,sans-serif;max-width:640px;color:#0f172a">
                    <h2 style="margin:0 0 4px">{WebUtility.HtmlEncode(feedback.Subject)}</h2>
                    <p style="margin:0 0 16px;color:#64748b">Nuevo reporte desde la app</p>
                    <table style="border-collapse:collapse;font-size:14px">
                        {Row("Nombre", name)}
                        {Row("Correo", feedback.UserEmail)}
                        {Row("Edad", age)}
                        {Row("Género", gender)}
                        {Row("Plataforma", platform)}
                        {Row("Fecha", date)}
                    </table>
                    <h3 style="margin:20px 0 8px;font-size:15px">Detalle</h3>
                    <div style="white-space:pre-wrap;line-height:1.5;border-left:4px solid #8b5cf6;padding:4px 0 4px 14px">{WebUtility.HtmlEncode(feedback.Message)}</div>
                </div>
                """
        };
        email.Body = body.ToMessageBody();
        return email;
    }

    private async Task SendAsync(MimeMessage email)
    {
        var host = RequiredSetting("Host");
        var username = RequiredSetting("Username");
        var password = RequiredSetting("Password");
        if (!int.TryParse(RequiredSetting("Port"), out var port) || port is < 1 or > 65535)
            throw new InvalidOperationException("Smtp:Port debe ser un puerto válido.");

        // 587 usa STARTTLS y 465 TLS desde la conexión. Nunca bajar a texto plano.
        var security = port == 465 ? SecureSocketOptions.SslOnConnect : SecureSocketOptions.StartTls;
        using var smtp = new SmtpClient { Timeout = 15000 };
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(30));
        await smtp.ConnectAsync(host, port, security, timeout.Token);
        await smtp.AuthenticateAsync(username, password, timeout.Token);
        await smtp.SendAsync(email, timeout.Token);
        // Una desconexión fallida después del envío no debe revertir un correo ya entregado.
        try { await smtp.DisconnectAsync(true, timeout.Token); }
        catch (Exception ex) when (ex is IOException or OperationCanceledException or SmtpProtocolException) { }
    }
}
