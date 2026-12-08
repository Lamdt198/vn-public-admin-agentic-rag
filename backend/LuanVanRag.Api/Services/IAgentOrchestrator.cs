using LuanVanRag.Api.Models;

namespace LuanVanRag.Api.Services;

public interface IAgentOrchestrator
{
    Task<ChatResponse> HandleAsync(ChatRequest request, CancellationToken cancellationToken = default);
}
