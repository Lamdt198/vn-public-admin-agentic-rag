namespace LuanVanRag.Api.Services;

public interface IEmbeddingService
{
    Task<float[]?> EmbedTextAsync(string text, CancellationToken cancellationToken = default);
}
