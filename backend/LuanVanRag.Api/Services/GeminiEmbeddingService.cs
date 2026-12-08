using System.Net.Http.Json;
using System.Text.Json;
using LuanVanRag.Api.Options;
using Microsoft.Extensions.Options;

namespace LuanVanRag.Api.Services;

public sealed class GeminiEmbeddingService : IEmbeddingService
{
    private readonly HttpClient _httpClient;
    private readonly RagOptions _options;
    private readonly ILogger<GeminiEmbeddingService> _logger;

    public GeminiEmbeddingService(
        HttpClient httpClient,
        IOptions<RagOptions> options,
        ILogger<GeminiEmbeddingService> logger)
    {
        _httpClient = httpClient;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<float[]?> EmbedTextAsync(string text, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(text) || _options.IsMockMode)
        {
            return null;
        }

        var model = string.IsNullOrWhiteSpace(_options.EmbeddingModel)
            ? "text-embedding-004"
            : _options.EmbeddingModel.Trim();

        var endpoint = $"https://generativelanguage.googleapis.com/v1beta/models/{Uri.EscapeDataString(model)}:embedContent?key={Uri.EscapeDataString(_options.GeminiApiKey)}";

        var payload = new
        {
            model = $"models/{model}",
            content = new
            {
                parts = new[] { new { text } }
            },
            outputDimensionality = 768
        };

        try
        {
            using var response = await _httpClient.PostAsJsonAsync(endpoint, payload, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning(
                    "Gemini embedContent failed with HTTP {StatusCode}. Falling back to keyword search.",
                    (int)response.StatusCode);
                return null;
            }

            await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
            using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);

            if (doc.RootElement.TryGetProperty("embedding", out var embeddingElem)
                && embeddingElem.TryGetProperty("values", out var valuesElem)
                && valuesElem.ValueKind == JsonValueKind.Array)
            {
                var vector = new float[valuesElem.GetArrayLength()];
                var i = 0;
                foreach (var item in valuesElem.EnumerateArray())
                {
                    vector[i++] = item.GetSingle();
                }

                return vector.Length > 0 ? vector : null;
            }

            return null;
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            _logger.LogWarning(ex, "Failed to generate embedding from Gemini API. Falling back to keyword search.");
            return null;
        }
    }
}
