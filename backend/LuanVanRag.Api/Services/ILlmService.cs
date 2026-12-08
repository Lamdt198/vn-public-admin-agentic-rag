using LuanVanRag.Api.Models;

namespace LuanVanRag.Api.Services;

public interface ILlmService
{
    Task<LlmGenerationResult> GenerateAsync(
        string systemPrompt,
        string userPrompt,
        double temperature = 0.1,
        CancellationToken cancellationToken = default);

    Task<LlmGenerationResult> GenerateAnswerAsync(
        string question,
        IReadOnlyList<ChunkResult> chunks,
        IReadOnlyList<ThuTucDto> structuredRecords,
        string intent,
        CancellationToken cancellationToken = default);

    Task<string> RewriteQueryAsync(
        string originalQuestion,
        string intent,
        CancellationToken cancellationToken = default);
}
