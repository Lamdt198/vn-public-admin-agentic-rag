using System.Diagnostics;
using LuanVanRag.Api.Models;

namespace LuanVanRag.Api.Services;

public sealed class AgenticRagOrchestrator : IAgentOrchestrator
{
    private const double SufficientTopScore = 0.65;
    private const int SufficientChunkCount = 2;

    private readonly IQueryRouter _router;
    private readonly IHybridSearchService _searchService;
    private readonly IThuTucRepository _repository;
    private readonly ILlmService _llmService;
    private readonly ICitationVerifier _verifier;

    public AgenticRagOrchestrator(
        IQueryRouter router,
        IHybridSearchService searchService,
        IThuTucRepository repository,
        ILlmService llmService,
        ICitationVerifier verifier)
    {
        _router = router;
        _searchService = searchService;
        _repository = repository;
        _llmService = llmService;
        _verifier = verifier;
    }

    public async Task<ChatResponse> HandleAsync(ChatRequest request, CancellationToken cancellationToken = default)
    {
        var totalSw = Stopwatch.StartNew();
        var config = string.IsNullOrWhiteSpace(request.Config)
            ? "agentic-gemini"
            : request.Config.Trim().ToLowerInvariant();
        var question = request.Question?.Trim() ?? string.Empty;

        var steps = new List<AgentStepDto>();
        var toolsCalled = new List<string>();
        var totalTokens = 0;

        if (config == "baseline-rag")
        {
            return await RunBaselineRagAsync(question, config, steps, totalSw, cancellationToken);
        }

        var enableRewrite = config != "agentic-no-rewrite";
        var enableVerify = config != "agentic-no-verify";

        // Step 1: Intent Router
        var stepSw = Stopwatch.StartNew();
        var route = await _router.RouteAsync(question, cancellationToken);
        stepSw.Stop();
        steps.Add(new AgentStepDto(
            Step: "Router phân loại ý định",
            Detail: $"Ý định: {route.Intent} (độ tin cậy: {route.Confidence:F2}). {route.Reason}",
            DurationMs: stepSw.ElapsedMilliseconds));

        if (route.IsOutOfScope)
        {
            totalSw.Stop();
            await _repository.LogAgentAsync(new AgentLogEntry(
                CauHoi: question,
                CauHinh: config,
                RouterIntent: route.Intent,
                RouterConfidence: route.Confidence,
                VongRetrieve: 0,
                ToolGoi: null,
                BiTuChoi: true,
                ThoiGianMs: (int)totalSw.ElapsedMilliseconds,
                TongToken: 0,
                KetQua: ClaimCitationVerifier.RefusalMessage), cancellationToken);

            return new ChatResponse(
                Answer: ClaimCitationVerifier.RefusalMessage,
                Refused: true,
                Confidence: route.Confidence,
                Citations: [],
                Steps: steps,
                TotalDurationMs: totalSw.ElapsedMilliseconds,
                TotalTokens: 0);
        }

        // Step 2: Structured SQL Tool lookup (exact fees, deadlines, legal basis)
        var structuredRecords = new List<ThuTucDto>();
        if (route.Intent == "tra_phi_thoi_han")
        {
            stepSw.Restart();
            structuredRecords = await _repository.TraPhiThoiHanAsync(question, cancellationToken);
            stepSw.Stop();
            toolsCalled.Add("TraPhiThoiHan");
            steps.Add(new AgentStepDto(
                Step: "Công cụ SQL: TraPhiThoiHan",
                Detail: structuredRecords.Count > 0
                    ? $"Tìm thấy {structuredRecords.Count} thủ tục khớp ({string.Join(", ", structuredRecords.Select(r => r.MaThuTuc))})."
                    : "Không tìm thấy bản ghi khớp trực tiếp trong bảng thu_tuc.",
                DurationMs: stepSw.ElapsedMilliseconds));
        }
        else if (route.Intent == "tra_can_cu_phap_ly")
        {
            stepSw.Restart();
            structuredRecords = await _repository.TraVanBanCanCuAsync(question, cancellationToken);
            stepSw.Stop();
            toolsCalled.Add("TraVanBanCanCu");
            steps.Add(new AgentStepDto(
                Step: "Công cụ SQL: TraVanBanCanCu",
                Detail: structuredRecords.Count > 0
                    ? $"Tìm thấy văn bản căn cứ của {structuredRecords.Count} thủ tục ({string.Join(", ", structuredRecords.Select(r => r.MaThuTuc))})."
                    : "Không tìm thấy bản ghi khớp trực tiếp trong bảng thu_tuc.",
                DurationMs: stepSw.ElapsedMilliseconds));
        }
        else
        {
            stepSw.Restart();
            structuredRecords = await _repository.TraPhiThoiHanAsync(question, cancellationToken);
            stepSw.Stop();
            if (structuredRecords.Count > 0)
            {
                toolsCalled.Add("TraThuTucMetadata");
                steps.Add(new AgentStepDto(
                    Step: "Công cụ SQL: Tra cứu thông tin thủ tục",
                    Detail: $"Đối chiếu được {structuredRecords.Count} thủ tục ({string.Join(", ", structuredRecords.Select(r => r.MaThuTuc))}).",
                    DurationMs: stepSw.ElapsedMilliseconds));
            }
        }

        // Step 3: 3-Round Agentic Retrieval Planner
        var mergedChunks = new Dictionary<int, ChunkResult>();
        var retrievalRounds = 0;

        // Round 1: Hybrid search on 'thu_tuc'
        stepSw.Restart();
        var round1 = await _searchService.SearchAsync(question, nguonLoai: "thu_tuc", topK: 5, cancellationToken);
        stepSw.Stop();
        retrievalRounds++;
        MergeChunks(mergedChunks, round1);
        steps.Add(new AgentStepDto(
            Step: "Vòng 1: Truy xuất Hybrid (tài liệu thủ tục)",
            Detail: round1.Count > 0
                ? $"Thu được {round1.Count} đoạn từ nguồn 'thu_tuc' (điểm cao nhất: {round1[0].Score:F3})."
                : "Chưa tìm thấy đoạn phù hợp ở vòng 1 trong nguồn 'thu_tuc'.",
            DurationMs: stepSw.ElapsedMilliseconds));

        var needMoreEvidence = mergedChunks.Count < SufficientChunkCount
            || (mergedChunks.Count > 0 && mergedChunks.Values.Max(c => c.Score) < SufficientTopScore);

        // Round 2: Query Rewrite + Hybrid search on 'thu_tuc' (skipped in agentic-no-rewrite)
        var rewrittenQuery = question;
        if (needMoreEvidence && enableRewrite)
        {
            stepSw.Restart();
            rewrittenQuery = await _llmService.RewriteQueryAsync(question, route.Intent, cancellationToken);
            var round2 = await _searchService.SearchAsync(rewrittenQuery, nguonLoai: "thu_tuc", topK: 5, cancellationToken);
            stepSw.Stop();
            retrievalRounds++;
            MergeChunks(mergedChunks, round2);
            toolsCalled.Add("QueryRewrite");
            steps.Add(new AgentStepDto(
                Step: "Vòng 2: Viết lại truy vấn & truy xuất bổ sung",
                Detail: $"Truy vấn mở rộng: \"{VietnameseTextHelper.TruncateSnippet(rewrittenQuery, 120)}\" -> thu được {round2.Count} đoạn.",
                DurationMs: stepSw.ElapsedMilliseconds));

            needMoreEvidence = mergedChunks.Count < SufficientChunkCount
                || (mergedChunks.Count > 0 && mergedChunks.Values.Max(c => c.Score) < SufficientTopScore);
        }
        else if (needMoreEvidence && !enableRewrite)
        {
            steps.Add(new AgentStepDto(
                Step: "Vòng 2: Bỏ qua viết lại truy vấn (Ablation)",
                Detail: "Cấu hình agentic-no-rewrite tắt bước viết lại truy vấn.",
                DurationMs: 0));
        }

        // Round 3: Expand to legal basis corpus ('phap_luat') when intent needs legal basis or evidence is still thin
        if (route.Intent == "tra_can_cu_phap_ly" || needMoreEvidence)
        {
            stepSw.Restart();
            var round3 = await _searchService.SearchAsync(rewrittenQuery, nguonLoai: "phap_luat", topK: 4, cancellationToken);
            stepSw.Stop();
            retrievalRounds++;
            MergeChunks(mergedChunks, round3);
            toolsCalled.Add("LegalCorpusSearch");
            steps.Add(new AgentStepDto(
                Step: "Vòng 3: Mở rộng sang văn bản pháp luật",
                Detail: round3.Count > 0
                    ? $"Thu được {round3.Count} đoạn từ nguồn 'phap_luat' (điểm cao nhất: {round3[0].Score:F3})."
                    : "Không tìm thấy đoạn liên quan trong kho văn bản pháp luật.",
                DurationMs: stepSw.ElapsedMilliseconds));
        }

        var topChunks = mergedChunks.Values
            .OrderByDescending(c => c.Score)
            .Take(5)
            .ToList();

        if (topChunks.Count == 0 && structuredRecords.Count == 0)
        {
            totalSw.Stop();
            steps.Add(new AgentStepDto(
                Step: "Kiểm tra bằng chứng",
                Detail: "Không tìm thấy tài liệu hoặc bản ghi thủ tục phù hợp -> từ chối trả lời để tránh ảo giác.",
                DurationMs: 0));

            await _repository.LogAgentAsync(new AgentLogEntry(
                CauHoi: question,
                CauHinh: config,
                RouterIntent: route.Intent,
                RouterConfidence: route.Confidence,
                VongRetrieve: retrievalRounds,
                ToolGoi: toolsCalled.Count > 0 ? string.Join(',', toolsCalled) : null,
                BiTuChoi: true,
                ThoiGianMs: (int)totalSw.ElapsedMilliseconds,
                TongToken: totalTokens,
                KetQua: ClaimCitationVerifier.RefusalMessage), cancellationToken);

            return new ChatResponse(
                Answer: ClaimCitationVerifier.RefusalMessage,
                Refused: true,
                Confidence: 0.0,
                Citations: [],
                Steps: steps,
                TotalDurationMs: totalSw.ElapsedMilliseconds,
                TotalTokens: totalTokens);
        }

        // Step 4: Answer Generation
        stepSw.Restart();
        var generation = await _llmService.GenerateAnswerAsync(question, topChunks, structuredRecords, route.Intent, cancellationToken);
        stepSw.Stop();
        totalTokens += generation.TotalTokens;
        steps.Add(new AgentStepDto(
            Step: "Tổng hợp câu trả lời có trích dẫn",
            Detail: $"Sinh câu trả lời từ {topChunks.Count} đoạn tài liệu và {structuredRecords.Count} bản ghi CSDL ({generation.TotalTokens} token).",
            DurationMs: stepSw.ElapsedMilliseconds));

        var finalAnswer = generation.Text;
        var refused = finalAnswer.Trim().Equals(ClaimCitationVerifier.RefusalMessage, StringComparison.OrdinalIgnoreCase);
        var finalConfidence = ComputeConfidence(route.Confidence, topChunks, structuredRecords);

        // Step 5: Claim-level Citation Verification (skipped in agentic-no-verify)
        if (enableVerify && !refused)
        {
            stepSw.Restart();
            var verification = await _verifier.VerifyAsync(finalAnswer, topChunks, structuredRecords, cancellationToken);
            stepSw.Stop();
            toolsCalled.Add("ClaimCitationVerifier");
            steps.Add(new AgentStepDto(
                Step: "Kiểm chứng trích dẫn mức mệnh đề",
                Detail: verification.Reason,
                DurationMs: stepSw.ElapsedMilliseconds));

            if (!verification.IsGrounded)
            {
                refused = true;
                finalAnswer = ClaimCitationVerifier.RefusalMessage;
                finalConfidence = Math.Round(verification.SupportRatio * 0.5, 3);
            }
            else
            {
                finalConfidence = Math.Round((finalConfidence + verification.SupportRatio) / 2.0, 3);
            }
        }
        else if (!enableVerify)
        {
            steps.Add(new AgentStepDto(
                Step: "Bỏ qua kiểm chứng trích dẫn (Ablation)",
                Detail: "Cấu hình agentic-no-verify tắt bước kiểm chứng mệnh đề.",
                DurationMs: 0));
        }

        var citations = refused ? [] : BuildCitations(topChunks, structuredRecords);

        totalSw.Stop();
        await _repository.LogAgentAsync(new AgentLogEntry(
            CauHoi: question,
            CauHinh: config,
            RouterIntent: route.Intent,
            RouterConfidence: route.Confidence,
            VongRetrieve: retrievalRounds,
            ToolGoi: toolsCalled.Count > 0 ? string.Join(',', toolsCalled) : null,
            BiTuChoi: refused,
            ThoiGianMs: (int)totalSw.ElapsedMilliseconds,
            TongToken: totalTokens,
            KetQua: finalAnswer), cancellationToken);

        return new ChatResponse(
            Answer: finalAnswer,
            Refused: refused,
            Confidence: finalConfidence,
            Citations: citations,
            Steps: steps,
            TotalDurationMs: totalSw.ElapsedMilliseconds,
            TotalTokens: totalTokens);
    }

    private async Task<ChatResponse> RunBaselineRagAsync(
        string question,
        string config,
        List<AgentStepDto> steps,
        Stopwatch totalSw,
        CancellationToken cancellationToken)
    {
        var stepSw = Stopwatch.StartNew();
        var chunks = await _searchService.SearchAsync(question, nguonLoai: null, topK: 5, cancellationToken);
        stepSw.Stop();
        steps.Add(new AgentStepDto(
            Step: "Baseline RAG: Truy xuất 1 vòng",
            Detail: $"Truy xuất trực tiếp {chunks.Count} đoạn tài liệu (không Router, không SQL Tool, không kiểm chứng).",
            DurationMs: stepSw.ElapsedMilliseconds));

        stepSw.Restart();
        var generation = await _llmService.GenerateAnswerAsync(question, chunks, [], "baseline", cancellationToken);
        stepSw.Stop();
        steps.Add(new AgentStepDto(
            Step: "Baseline RAG: Sinh câu trả lời",
            Detail: $"Sinh câu trả lời từ {chunks.Count} đoạn tài liệu ({generation.TotalTokens} token).",
            DurationMs: stepSw.ElapsedMilliseconds));

        var refused = generation.Text.Trim().Equals(ClaimCitationVerifier.RefusalMessage, StringComparison.OrdinalIgnoreCase);
        var confidence = chunks.Count > 0 ? Math.Round(chunks[0].Score, 3) : 0.0;
        var citations = refused ? [] : BuildCitations(chunks, []);

        totalSw.Stop();
        await _repository.LogAgentAsync(new AgentLogEntry(
            CauHoi: question,
            CauHinh: config,
            RouterIntent: null,
            RouterConfidence: null,
            VongRetrieve: 1,
            ToolGoi: null,
            BiTuChoi: refused,
            ThoiGianMs: (int)totalSw.ElapsedMilliseconds,
            TongToken: generation.TotalTokens,
            KetQua: generation.Text), cancellationToken);

        return new ChatResponse(
            Answer: generation.Text,
            Refused: refused,
            Confidence: confidence,
            Citations: citations,
            Steps: steps,
            TotalDurationMs: totalSw.ElapsedMilliseconds,
            TotalTokens: generation.TotalTokens);
    }

    private static void MergeChunks(Dictionary<int, ChunkResult> target, IEnumerable<ChunkResult> incoming)
    {
        foreach (var chunk in incoming)
        {
            if (target.TryGetValue(chunk.Id, out var existing))
            {
                if (chunk.Score > existing.Score)
                {
                    target[chunk.Id] = chunk;
                }
            }
            else
            {
                target[chunk.Id] = chunk;
            }
        }
    }

    private static double ComputeConfidence(
        double routerConfidence,
        IReadOnlyList<ChunkResult> chunks,
        IReadOnlyList<ThuTucDto> structuredRecords)
    {
        var topChunkScore = chunks.Count > 0 ? chunks[0].Score : 0.0;
        var sqlBonus = structuredRecords.Count > 0 ? 0.15 : 0.0;
        var combined = Math.Min(0.99, (routerConfidence * 0.4) + (topChunkScore * 0.6) + sqlBonus);
        return Math.Round(combined, 3);
    }

    private static List<CitationDto> BuildCitations(
        IReadOnlyList<ChunkResult> chunks,
        IReadOnlyList<ThuTucDto> structuredRecords)
    {
        var list = chunks
            .Select(c => new CitationDto(
                SourceFile: c.TenFile,
                Section: string.IsNullOrWhiteSpace(c.Muc) ? c.NguonLoai : c.Muc,
                Snippet: VietnameseTextHelper.TruncateSnippet(c.NoiDung),
                Score: Math.Round(c.Score, 4)))
            .ToList();

        if (list.Count == 0 && structuredRecords.Count > 0)
        {
            foreach (var r in structuredRecords)
            {
                list.Add(new CitationDto(
                    SourceFile: $"thu_tuc/{r.MaThuTuc}",
                    Section: r.Ten,
                    Snippet: $"Cơ quan: {r.CoQuan}. Lệ phí: {r.PhiVnd} VNĐ. Thời hạn: {r.ThoiHanNgay} ngày làm việc. Căn cứ: {r.VanBanCanCu ?? "N/A"}.",
                    Score: 1.0));
            }
        }

        return list;
    }
}
