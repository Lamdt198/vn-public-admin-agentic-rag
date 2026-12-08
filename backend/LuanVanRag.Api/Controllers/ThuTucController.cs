using LuanVanRag.Api.Models;
using LuanVanRag.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace LuanVanRag.Api.Controllers;

[ApiController]
[Route("api/thu-tuc")]
public sealed class ThuTucController : ControllerBase
{
    private readonly IThuTucRepository _repository;

    public ThuTucController(IThuTucRepository repository)
    {
        _repository = repository;
    }

    [HttpGet]
    public async Task<ActionResult<List<ThuTucDto>>> GetAsync(
        [FromQuery(Name = "linh_vuc")] string? linhVuc,
        CancellationToken cancellationToken)
    {
        var items = await _repository.GetByLinhVucAsync(linhVuc, cancellationToken);
        return Ok(items);
    }
}
