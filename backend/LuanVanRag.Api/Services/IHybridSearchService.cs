using LuanVanRag.Api.Models;

namespace LuanVanRag.Api.Services;

public interface IHybridSearchService
{
    Task<List<ChunkResult>> SearchAsync(
        string query,
        string? nguonLoai = null,
        int topK = 5,
        CancellationToken cancellationToken = default);
}
