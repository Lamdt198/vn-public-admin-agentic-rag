namespace LuanVanRag.Api.Models;

public sealed record ChatRequest(
    string Question,
    string? Config = "agentic-gemini");

public sealed record ChatResponse(
    string Answer,
    bool Refused,
    double Confidence,
    List<CitationDto> Citations,
    List<AgentStepDto> Steps,
    long TotalDurationMs,
    int TotalTokens);

public sealed record CitationDto(
    string SourceFile,
    string Section,
    string Snippet,
    double Score);

public sealed record AgentStepDto(
    string Step,
    string Detail,
    long DurationMs);

public sealed record ThuTucDto(
    string MaThuTuc,
    string Ten,
    string LinhVuc,
    string CoQuan,
    int PhiVnd,
    int ThoiHanNgay,
    string? VanBanCanCu,
    string? UrlGoc);

public sealed record ChunkResult(
    int Id,
    string? MaThuTuc,
    string NguonLoai,
    string TenFile,
    string Muc,
    string NoiDung,
    double Score);

public sealed record RouteDecision(
    string Intent,
    double Confidence,
    string Reason,
    bool IsOutOfScope);

public sealed record LlmGenerationResult(
    string Text,
    int TotalTokens);

public sealed record VerificationResult(
    bool IsGrounded,
    double SupportRatio,
    string Reason,
    List<string> UnsupportedClaims);

public sealed record AgentLogEntry(
    string CauHoi,
    string CauHinh,
    string? RouterIntent,
    double? RouterConfidence,
    int VongRetrieve,
    string? ToolGoi,
    bool BiTuChoi,
    int ThoiGianMs,
    int TongToken,
    string KetQua);

public sealed record HealthResponse(
    string Status,
    string Database,
    string Mode);
