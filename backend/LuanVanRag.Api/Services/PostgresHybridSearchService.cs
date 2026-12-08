using System.Globalization;
using LuanVanRag.Api.Models;
using LuanVanRag.Api.Options;
using Microsoft.Extensions.Options;
using Npgsql;
using NpgsqlTypes;

namespace LuanVanRag.Api.Services;

public sealed class PostgresHybridSearchService : IHybridSearchService
{
    private const double RrfK = 60.0;

    private readonly string _connectionString;
    private readonly IEmbeddingService _embeddingService;
    private readonly RagOptions _options;
    private readonly IHostEnvironment _environment;
    private readonly ILogger<PostgresHybridSearchService> _logger;

    public PostgresHybridSearchService(
        IConfiguration configuration,
        IEmbeddingService embeddingService,
        IOptions<RagOptions> options,
        IHostEnvironment environment,
        ILogger<PostgresHybridSearchService> logger)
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
            builder.CommandTimeout = 8;
        }

        _connectionString = builder.ConnectionString;
        _embeddingService = embeddingService;
        _options = options.Value;
        _environment = environment;
        _logger = logger;
    }

    public async Task<List<ChunkResult>> SearchAsync(
        string query,
        string? nguonLoai = null,
        int topK = 5,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(query) || topK <= 0)
        {
            return [];
        }

        var candidateLimit = Math.Max(topK * 3, 15);
        var queryEmbedding = await _embeddingService.EmbedTextAsync(query, cancellationToken);

        try
        {
            await using var conn = new NpgsqlConnection(_connectionString);
            await conn.OpenAsync(cancellationToken);

            var vectorResults = queryEmbedding is { Length: > 0 }
                ? await RunVectorSearchAsync(conn, queryEmbedding, nguonLoai, candidateLimit, cancellationToken)
                : [];

            var keywordResults = await RunKeywordSearchAsync(conn, query, nguonLoai, candidateLimit, cancellationToken);

            return MergeWithRrf(vectorResults, keywordResults, topK);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Database unavailable during hybrid search. Using built-in fallback search.");
            return _options.IsMockMode || _environment.IsDevelopment()
                ? SearchFallbackChunks(query, nguonLoai, topK)
                : [];
        }
    }

    private static async Task<List<ChunkResult>> RunVectorSearchAsync(
        NpgsqlConnection conn,
        float[] embedding,
        string? nguonLoai,
        int limit,
        CancellationToken cancellationToken)
    {
        const string sql = """
            SELECT id, ma_thu_tuc, nguon_loai, ten_file, COALESCE(muc, ''), noi_dung,
                   1.0 - (embedding <=> CAST(@query_vec AS vector)) AS sim
            FROM tai_lieu_chunk
            WHERE embedding IS NOT NULL
              AND (@nguon_loai::text IS NULL OR nguon_loai = @nguon_loai::text)
            ORDER BY embedding <=> CAST(@query_vec AS vector)
            LIMIT @limit
            """;

        var vecLiteral = "[" + string.Join(',', embedding.Select(v => v.ToString("G9", CultureInfo.InvariantCulture))) + "]";

        await using var cmd = new NpgsqlCommand(sql, conn);
        cmd.Parameters.Add("query_vec", NpgsqlDbType.Text).Value = vecLiteral;
        cmd.Parameters.Add("nguon_loai", NpgsqlDbType.Text).Value = (object?)nguonLoai ?? DBNull.Value;
        cmd.Parameters.Add("limit", NpgsqlDbType.Integer).Value = limit;

        var results = new List<ChunkResult>();
        await using var reader = await cmd.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            results.Add(ReadChunk(reader));
        }

        return results;
    }

    private static async Task<List<ChunkResult>> RunKeywordSearchAsync(
        NpgsqlConnection conn,
        string query,
        string? nguonLoai,
        int limit,
        CancellationToken cancellationToken)
    {
        var normalizedQuery = VietnameseTextHelper.Normalize(query);
        var keywords = VietnameseTextHelper.ExtractKeywords(query);
        var patterns = keywords
            .Where(k => k.Length >= 3)
            .Take(8)
            .Select(k => $"%{k}%")
            .ToArray();

        if (patterns.Length == 0 && !string.IsNullOrWhiteSpace(normalizedQuery))
        {
            patterns = [$"%{normalizedQuery}%"];
        }

        const string sql = """
            SELECT id, ma_thu_tuc, nguon_loai, ten_file, COALESCE(muc, ''), noi_dung,
                   (
                       COALESCE(ts_rank_cd(tsv, plainto_tsquery('simple', @query)), 0.0)
                       + COALESCE(similarity(unaccent(lower(noi_dung)), @normalized), 0.0) * 0.65
                       + COALESCE(similarity(unaccent(lower(COALESCE(muc, ''))), @normalized), 0.0) * 0.35
                   ) AS kw_score
            FROM tai_lieu_chunk
            WHERE (@nguon_loai::text IS NULL OR nguon_loai = @nguon_loai::text)
              AND (
                    tsv @@ plainto_tsquery('simple', @query)
                 OR similarity(unaccent(lower(noi_dung)), @normalized) > 0.08
                 OR similarity(unaccent(lower(COALESCE(muc, ''))), @normalized) > 0.12
                 OR (cardinality(@patterns) > 0 AND unaccent(lower(noi_dung)) ILIKE ANY(@patterns))
                 OR (cardinality(@patterns) > 0 AND unaccent(lower(COALESCE(muc, ''))) ILIKE ANY(@patterns))
              )
            ORDER BY kw_score DESC, id ASC
            LIMIT @limit
            """;

        await using var cmd = new NpgsqlCommand(sql, conn);
        cmd.Parameters.Add("query", NpgsqlDbType.Text).Value = query;
        cmd.Parameters.Add("normalized", NpgsqlDbType.Text).Value = normalizedQuery;
        cmd.Parameters.Add("nguon_loai", NpgsqlDbType.Text).Value = (object?)nguonLoai ?? DBNull.Value;
        cmd.Parameters.Add("patterns", NpgsqlDbType.Array | NpgsqlDbType.Text).Value = patterns;
        cmd.Parameters.Add("limit", NpgsqlDbType.Integer).Value = limit;

        var results = new List<ChunkResult>();
        await using var reader = await cmd.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            results.Add(ReadChunk(reader));
        }

        return results;
    }

    private static List<ChunkResult> MergeWithRrf(
        IReadOnlyList<ChunkResult> vectorResults,
        IReadOnlyList<ChunkResult> keywordResults,
        int topK)
    {
        var items = new Dictionary<int, ChunkResult>();
        var rrfScores = new Dictionary<int, double>();
        var rawScores = new Dictionary<int, double>();

        for (var i = 0; i < vectorResults.Count; i++)
        {
            var chunk = vectorResults[i];
            items[chunk.Id] = chunk;
            rrfScores[chunk.Id] = rrfScores.GetValueOrDefault(chunk.Id) + (1.0 / (RrfK + i + 1));
            rawScores[chunk.Id] = Math.Max(rawScores.GetValueOrDefault(chunk.Id), chunk.Score);
        }

        for (var i = 0; i < keywordResults.Count; i++)
        {
            var chunk = keywordResults[i];
            items.TryAdd(chunk.Id, chunk);
            rrfScores[chunk.Id] = rrfScores.GetValueOrDefault(chunk.Id) + (1.0 / (RrfK + i + 1));
            rawScores[chunk.Id] = Math.Max(rawScores.GetValueOrDefault(chunk.Id), chunk.Score);
        }

        if (rrfScores.Count == 0)
        {
            return [];
        }

        var maxPossible = (vectorResults.Count > 0 ? 1.0 / (RrfK + 1) : 0.0)
            + (keywordResults.Count > 0 ? 1.0 / (RrfK + 1) : 0.0);

        return rrfScores
            .OrderByDescending(kv => kv.Value)
            .ThenByDescending(kv => rawScores.GetValueOrDefault(kv.Key))
            .Take(topK)
            .Select(kv =>
            {
                var c = items[kv.Key];
                var normalizedScore = maxPossible > 0 ? Math.Round(kv.Value / maxPossible, 4) : 0.0;
                return c with { Score = normalizedScore };
            })
            .ToList();
    }

    private static List<ChunkResult> SearchFallbackChunks(string query, string? nguonLoai, int topK)
    {
        var normalizedQuery = VietnameseTextHelper.Normalize(query);
        var queryTokens = VietnameseTextHelper.ExtractKeywords(query);
        if (queryTokens.Count == 0)
        {
            return [];
        }

        var corePhrases = new[]
        {
            "khai sinh", "ket hon", "khai tu", "tinh trang hon nhan",
            "giay chung sinh", "le phi", "thoi han", "luat ho tich", "nghi dinh"
        };

        var scored = new List<ChunkResult>();
        foreach (var chunk in SampleFallbackData.Chunks)
        {
            if (!string.IsNullOrWhiteSpace(nguonLoai)
                && !chunk.NguonLoai.Equals(nguonLoai, StringComparison.OrdinalIgnoreCase))
            {
                continue;
            }

            var normText = VietnameseTextHelper.Normalize($"{chunk.Muc} {chunk.NoiDung} {chunk.TenFile}");
            var matchedCount = queryTokens.Count(t => normText.Contains(t, StringComparison.Ordinal));
            if (matchedCount == 0)
            {
                continue;
            }

            var score = (double)matchedCount / queryTokens.Count;
            foreach (var phrase in corePhrases)
            {
                if (normalizedQuery.Contains(phrase, StringComparison.Ordinal)
                    && normText.Contains(phrase, StringComparison.Ordinal))
                {
                    score += 0.35;
                }
            }

            if (score >= 0.35)
            {
                scored.Add(chunk with { Score = Math.Round(Math.Min(score, 1.0), 4) });
            }
        }

        return scored
            .OrderByDescending(c => c.Score)
            .Take(topK)
            .ToList();
    }

    private static ChunkResult ReadChunk(NpgsqlDataReader reader)
    {
        return new ChunkResult(
            Id: reader.GetInt32(0),
            MaThuTuc: reader.IsDBNull(1) ? null : reader.GetString(1),
            NguonLoai: reader.GetString(2),
            TenFile: reader.GetString(3),
            Muc: reader.GetString(4),
            NoiDung: reader.GetString(5),
            Score: reader.IsDBNull(6) ? 0.0 : Convert.ToDouble(reader.GetValue(6), CultureInfo.InvariantCulture));
    }
}
