namespace LuanVanRag.Api.Options;

public sealed class RagOptions
{
    public const string SectionName = "Rag";

    public string GeminiApiKey { get; set; } = string.Empty;

    public string ChatModel { get; set; } = "gemini-2.5-flash";

    public string EmbeddingModel { get; set; } = "text-embedding-004";

    public bool UseMockLlm { get; set; } = true;

    public double RouterConfidenceThreshold { get; set; } = 0.7;

    public bool IsMockMode => UseMockLlm || string.IsNullOrWhiteSpace(GeminiApiKey);
}
