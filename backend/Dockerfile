# Stage 1: Build and publish .NET 10 Web API
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY LuanVanRag.sln ./
COPY LuanVanRag.Api/LuanVanRag.Api.csproj LuanVanRag.Api/
RUN dotnet restore LuanVanRag.Api/LuanVanRag.Api.csproj

COPY LuanVanRag.Api/ LuanVanRag.Api/
RUN dotnet publish LuanVanRag.Api/LuanVanRag.Api.csproj -c Release -o /app/publish /p:UseAppHost=false

# Stage 2: Runtime image
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app

ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080

COPY --from=build /app/publish ./
ENTRYPOINT ["dotnet", "LuanVanRag.Api.dll"]
