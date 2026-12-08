using LuanVanRag.Api.Models;

namespace LuanVanRag.Api.Services;

public interface IThuTucRepository
{
    Task<bool> CheckHealthAsync(CancellationToken cancellationToken = default);

    Task<List<ThuTucDto>> GetByLinhVucAsync(string? linhVuc, CancellationToken cancellationToken = default);

    Task<List<ThuTucDto>> TraPhiThoiHanAsync(string keywordOrMa, CancellationToken cancellationToken = default);

    Task<List<ThuTucDto>> TraVanBanCanCuAsync(string keywordOrMa, CancellationToken cancellationToken = default);

    Task LogAgentAsync(AgentLogEntry entry, CancellationToken cancellationToken = default);
}
