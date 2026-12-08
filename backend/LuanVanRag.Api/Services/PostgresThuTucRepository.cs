using LuanVanRag.Api.Models;
using LuanVanRag.Api.Options;
using Microsoft.Extensions.Options;
using Npgsql;
using NpgsqlTypes;

namespace LuanVanRag.Api.Services;

public sealed class PostgresThuTucRepository : IThuTucRepository
{
    private readonly string _connectionString;
    private readonly RagOptions _options;
    private readonly IHostEnvironment _environment;
    private readonly ILogger<PostgresThuTucRepository> _logger;

    public PostgresThuTucRepository(
        IConfiguration configuration,
        IOptions<RagOptions> options,
        IHostEnvironment environment,
        ILogger<PostgresThuTucRepository> logger)
    {
        var raw = configuration.GetConnectionString("DefaultConnection")
            ?? "Host=localhost;Port=5432;Database=luan_van_rag;Username=postgres;Password=postgres";

        var builder = new NpgsqlConnectionStringBuilder(raw);
        if (!raw.Contains("Timeout=", StringComparison.OrdinalIgnoreCase))
        {
            builder.Timeout = 3;
        }

        if (!raw.Contains("Command Timeout=", StringComparison.OrdinalIgnoreCase))
        {
            builder.CommandTimeout = 5;
        }

        _connectionString = builder.ConnectionString;
        _options = options.Value;
        _environment = environment;
        _logger = logger;
    }

    public async Task<bool> CheckHealthAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            await using var conn = new NpgsqlConnection(_connectionString);
            await conn.OpenAsync(cancellationToken);
            await using var cmd = new NpgsqlCommand("SELECT 1", conn);
            var result = await cmd.ExecuteScalarAsync(cancellationToken);
            return result is int i && i == 1;
        }
        catch (Exception ex)
        {
            _logger.LogDebug(ex, "Database health check failed.");
            return false;
        }
    }

    public async Task<List<ThuTucDto>> GetByLinhVucAsync(string? linhVuc, CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT ma_thu_tuc, ten, linh_vuc, co_quan, phi_vnd, thoi_han_ngay, van_ban_can_cu, url_goc
            FROM thu_tuc
            WHERE (@linh_vuc::text IS NULL OR linh_vuc = @linh_vuc::text)
            ORDER BY id ASC
            """;

        try
        {
            await using var conn = new NpgsqlConnection(_connectionString);
            await conn.OpenAsync(cancellationToken);
            await using var cmd = new NpgsqlCommand(sql, conn);

            var cleanLinhVuc = string.IsNullOrWhiteSpace(linhVuc) ? null : linhVuc.Trim();
            cmd.Parameters.Add("linh_vuc", NpgsqlDbType.Text).Value = (object?)cleanLinhVuc ?? DBNull.Value;

            var results = new List<ThuTucDto>();
            await using var reader = await cmd.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                results.Add(ReadThuTuc(reader));
            }

            return results;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Database unavailable in GetByLinhVucAsync. Returning fallback sample procedures.");
            return GetFallbackByLinhVuc(linhVuc);
        }
    }

    public Task<List<ThuTucDto>> TraPhiThoiHanAsync(string keywordOrMa, CancellationToken cancellationToken = default)
    {
        return LookupProceduresAsync(keywordOrMa, cancellationToken);
    }

    public Task<List<ThuTucDto>> TraVanBanCanCuAsync(string keywordOrMa, CancellationToken cancellationToken = default)
    {
        return LookupProceduresAsync(keywordOrMa, cancellationToken);
    }

    public async Task LogAgentAsync(AgentLogEntry entry, CancellationToken cancellationToken = default)
    {
        const string sql = """
            INSERT INTO log_agent (
                cau_hoi,
                cau_hinh,
                router_intent,
                router_confidence,
                vong_retrieve,
                tool_goi,
                bi_tu_choi,
                thoi_gian_ms,
                tong_token,
                ket_qua
            )
            VALUES (
                @cau_hoi,
                @cau_hinh,
                @router_intent,
                @router_confidence,
                @vong_retrieve,
                @tool_goi,
                @bi_tu_choi,
                @thoi_gian_ms,
                @tong_token,
                @ket_qua
            )
            """;

        try
        {
            await using var conn = new NpgsqlConnection(_connectionString);
            await conn.OpenAsync(cancellationToken);
            await using var cmd = new NpgsqlCommand(sql, conn);

            cmd.Parameters.Add("cau_hoi", NpgsqlDbType.Text).Value = entry.CauHoi;
            cmd.Parameters.Add("cau_hinh", NpgsqlDbType.Varchar).Value = entry.CauHinh;
            cmd.Parameters.Add("router_intent", NpgsqlDbType.Varchar).Value = (object?)entry.RouterIntent ?? DBNull.Value;
            cmd.Parameters.Add("router_confidence", NpgsqlDbType.Double).Value = (object?)entry.RouterConfidence ?? DBNull.Value;
            cmd.Parameters.Add("vong_retrieve", NpgsqlDbType.Integer).Value = entry.VongRetrieve;
            cmd.Parameters.Add("tool_goi", NpgsqlDbType.Text).Value = (object?)entry.ToolGoi ?? DBNull.Value;
            cmd.Parameters.Add("bi_tu_choi", NpgsqlDbType.Boolean).Value = entry.BiTuChoi;
            cmd.Parameters.Add("thoi_gian_ms", NpgsqlDbType.Integer).Value = entry.ThoiGianMs;
            cmd.Parameters.Add("tong_token", NpgsqlDbType.Integer).Value = entry.TongToken;
            cmd.Parameters.Add("ket_qua", NpgsqlDbType.Text).Value = entry.KetQua;

            await cmd.ExecuteNonQueryAsync(cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Could not persist agent log to PostgreSQL (continuing without failing request).");
        }
    }

    private async Task<List<ThuTucDto>> LookupProceduresAsync(string keywordOrMa, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(keywordOrMa))
        {
            return [];
        }

        var normalizedQuery = VietnameseTextHelper.Normalize(keywordOrMa);
        var keywords = VietnameseTextHelper.ExtractKeywords(keywordOrMa);
        var patterns = BuildLikePatterns(normalizedQuery, keywords);

        const string sql = """
            SELECT ma_thu_tuc, ten, linh_vuc, co_quan, phi_vnd, thoi_han_ngay, van_ban_can_cu, url_goc
            FROM thu_tuc
            WHERE lower(ma_thu_tuc) = @exact
               OR unaccent(lower(ten)) ILIKE ANY(@patterns)
               OR unaccent(lower(ma_thu_tuc)) ILIKE ANY(@patterns)
               OR similarity(unaccent(lower(ten)), @normalized) > 0.2
            ORDER BY
                CASE WHEN lower(ma_thu_tuc) = @exact THEN 2.0 ELSE 0.0 END
                + similarity(unaccent(lower(ten)), @normalized) DESC
            LIMIT 3
            """;

        try
        {
            await using var conn = new NpgsqlConnection(_connectionString);
            await conn.OpenAsync(cancellationToken);
            await using var cmd = new NpgsqlCommand(sql, conn);

            cmd.Parameters.Add("exact", NpgsqlDbType.Text).Value = keywordOrMa.Trim().ToLowerInvariant();
            cmd.Parameters.Add("normalized", NpgsqlDbType.Text).Value = normalizedQuery;
            cmd.Parameters.Add("patterns", NpgsqlDbType.Array | NpgsqlDbType.Text).Value = patterns;

            var results = new List<ThuTucDto>();
            await using var reader = await cmd.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                results.Add(ReadThuTuc(reader));
            }

            return results;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Database unavailable during procedure lookup. Using fallback search.");
            return _options.IsMockMode || _environment.IsDevelopment()
                ? SearchFallbackProcedures(normalizedQuery, keywords)
                : [];
        }
    }

    private static List<ThuTucDto> GetFallbackByLinhVuc(string? linhVuc)
    {
        if (string.IsNullOrWhiteSpace(linhVuc))
        {
            return [.. SampleFallbackData.Procedures];
        }

        var target = linhVuc.Trim();
        return SampleFallbackData.Procedures
            .Where(p => p.LinhVuc.Equals(target, StringComparison.OrdinalIgnoreCase))
            .ToList();
    }

    private static List<ThuTucDto> SearchFallbackProcedures(string normalizedQuery, List<string> keywords)
    {
        var scored = new List<(ThuTucDto Item, double Score)>();

        foreach (var proc in SampleFallbackData.Procedures)
        {
            var normTen = VietnameseTextHelper.Normalize(proc.Ten);
            var normMa = VietnameseTextHelper.Normalize(proc.MaThuTuc);
            var combined = $"{normMa} {normTen}";

            double score = 0;
            if (normMa.Equals(normalizedQuery, StringComparison.Ordinal) || normalizedQuery.Contains(normTen, StringComparison.Ordinal))
            {
                score += 3.0;
            }

            // Phrase match for core civil status procedure names
            var corePhrases = new[] { "khai sinh", "ket hon", "khai tu", "tinh trang hon nhan", "doc than" };
            foreach (var phrase in corePhrases)
            {
                if (normalizedQuery.Contains(phrase, StringComparison.Ordinal)
                    && combined.Contains(phrase, StringComparison.Ordinal))
                {
                    score += 2.5;
                }
            }

            var procKeywords = VietnameseTextHelper.ExtractKeywords(proc.Ten);
            var overlap = procKeywords.Count(pk => keywords.Contains(pk, StringComparer.Ordinal));
            if (procKeywords.Count > 0)
            {
                score += (double)overlap / procKeywords.Count;
            }

            if (score >= 0.6)
            {
                scored.Add((proc, score));
            }
        }

        return scored
            .OrderByDescending(x => x.Score)
            .Take(3)
            .Select(x => x.Item)
            .ToList();
    }

    private static string[] BuildLikePatterns(string normalizedQuery, List<string> keywords)
    {
        var list = new List<string>();
        var corePhrases = new[]
        {
            "khai sinh", "ket hon", "khai tu", "tinh trang hon nhan",
            "giam ho", "nhan cha me con", "thay doi ho ten", "trich luc"
        };

        foreach (var phrase in corePhrases)
        {
            if (normalizedQuery.Contains(phrase, StringComparison.Ordinal))
            {
                list.Add($"%{phrase}%");
            }
        }

        if (list.Count == 0)
        {
            foreach (var kw in keywords.Where(k => k.Length >= 3).Take(5))
            {
                list.Add($"%{kw}%");
            }
        }

        if (list.Count == 0 && !string.IsNullOrWhiteSpace(normalizedQuery))
        {
            list.Add($"%{normalizedQuery}%");
        }

        return [.. list.Distinct(StringComparer.Ordinal)];
    }

    private static ThuTucDto ReadThuTuc(NpgsqlDataReader reader)
    {
        return new ThuTucDto(
            MaThuTuc: reader.GetString(0),
            Ten: reader.GetString(1),
            LinhVuc: reader.GetString(2),
            CoQuan: reader.GetString(3),
            PhiVnd: reader.GetInt32(4),
            ThoiHanNgay: reader.GetInt32(5),
            VanBanCanCu: reader.IsDBNull(6) ? null : reader.GetString(6),
            UrlGoc: reader.IsDBNull(7) ? null : reader.GetString(7));
    }
}
