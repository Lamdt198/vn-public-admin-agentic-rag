using LuanVanRag.Api.Models;

namespace LuanVanRag.Api.Services;

public interface ICitationVerifier
{
    Task<VerificationResult> VerifyAsync(
        string answer,
        IReadOnlyList<ChunkResult> chunks,
        IReadOnlyList<ThuTucDto> structuredRecords,
        CancellationToken cancellationToken = default);
}
