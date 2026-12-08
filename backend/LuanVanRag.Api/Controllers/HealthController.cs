using LuanVanRag.Api.Models;
using LuanVanRag.Api.Options;
using LuanVanRag.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace LuanVanRag.Api.Controllers;

[ApiController]
[Route("api/health")]
public sealed class HealthController : ControllerBase
{
    private readonly IThuTucRepository _repository;
    private readonly RagOptions _options;

    public HealthController(IThuTucRepository repository, IOptions<RagOptions> options)
    {
        _repository = repository;
        _options = options.Value;
    }

    [HttpGet]
    public async Task<ActionResult<HealthResponse>> GetAsync(CancellationToken cancellationToken)
    {
        var dbConnected = await _repository.CheckHealthAsync(cancellationToken);
        var response = new HealthResponse(
            Status: "ok",
            Database: dbConnected ? "connected" : "disconnected",
            Mode: _options.IsMockMode ? "mock" : "gemini");

        return Ok(response);
    }
}
