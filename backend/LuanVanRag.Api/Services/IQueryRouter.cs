using LuanVanRag.Api.Models;

namespace LuanVanRag.Api.Services;

public interface IQueryRouter
{
    Task<RouteDecision> RouteAsync(string question, CancellationToken cancellationToken = default);
}
