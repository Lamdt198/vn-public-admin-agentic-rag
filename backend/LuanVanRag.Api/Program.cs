using System.Text.Json;
using LuanVanRag.Api.Options;
using LuanVanRag.Api.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.Configure<RagOptions>(
    builder.Configuration.GetSection(RagOptions.SectionName));

builder.Services
    .AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
        options.JsonSerializerOptions.DictionaryKeyPolicy = JsonNamingPolicy.CamelCase;
    });

builder.Services.AddOpenApi();

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        policy
            .WithOrigins("http://localhost:3000", "http://127.0.0.1:3000")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

builder.Services.AddHttpClient<IEmbeddingService, GeminiEmbeddingService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(30);
});

builder.Services.AddHttpClient<ILlmService, GeminiLlmService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(60);
});

builder.Services.AddScoped<IThuTucRepository, PostgresThuTucRepository>();
builder.Services.AddScoped<IHybridSearchService, PostgresHybridSearchService>();
builder.Services.AddScoped<IQueryRouter, IntentQueryRouter>();
builder.Services.AddScoped<ICitationVerifier, ClaimCitationVerifier>();
builder.Services.AddScoped<IAgentOrchestrator, AgenticRagOrchestrator>();

var app = builder.Build();

app.MapOpenApi();
app.UseCors("FrontendPolicy");
app.MapControllers();

app.Run();
