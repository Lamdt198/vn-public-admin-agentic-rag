using LuanVanRag.Api.Models;
using LuanVanRag.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace LuanVanRag.Api.Controllers;

[ApiController]
[Route("api/chat")]
public sealed class ChatController : ControllerBase
{
    private readonly IAgentOrchestrator _orchestrator;

    public ChatController(IAgentOrchestrator orchestrator)
    {
        _orchestrator = orchestrator;
    }

    [HttpPost]
    public async Task<ActionResult<ChatResponse>> PostAsync(
        [FromBody] ChatRequest request,
        CancellationToken cancellationToken)
    {
        if (request is null || string.IsNullOrWhiteSpace(request.Question))
        {
            return BadRequest(new { error = "Trường 'question' không được để trống." });
        }

        var response = await _orchestrator.HandleAsync(request, cancellationToken);
        return Ok(response);
    }
}
