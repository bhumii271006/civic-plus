# =====================================================================
# Stage 1: Build Spring Boot JAR with Maven + Eclipse Temurin JDK 21
# =====================================================================
FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /build

# Copy Maven config, POM, and source
COPY pom.xml settings.xml ./
COPY src ./src

# Build with mirror and retry loop to avoid transient HTTP 429 rate limits
RUN set -eu; \
    for attempt in 1 2 3; do \
        echo "Maven build attempt ${attempt}/3..."; \
        if mvn -B -s settings.xml package -DskipTests -Dhttp.keepAlive=false; then \
            break; \
        fi; \
        if [ "${attempt}" -eq 3 ]; then \
            echo "Maven build failed after 3 attempts."; \
            exit 1; \
        fi; \
        sleep $((attempt * 5)); \
    done; \
    mv target/*.jar target/app.jar

# =====================================================================
# Stage 2: Minimal Runtime Image with Eclipse Temurin JRE 21
# =====================================================================
FROM eclipse-temurin:21-jre
WORKDIR /app

# Create non-root user and writable uploads directory
RUN groupadd --system civicplus \
    && useradd --system --gid civicplus --create-home civicplus \
    && mkdir -p /app/uploads \
    && chown -R civicplus:civicplus /app

COPY --from=build --chown=civicplus:civicplus /build/target/app.jar /app/app.jar

USER civicplus

ENV PORT=8080 \
    UPLOAD_DIR=/app/uploads

EXPOSE 8080

# exec forwards SIGTERM cleanly to the JVM; TieredStopAtLevel=1 + SerialGC speed up cold starts on Render free tier
ENTRYPOINT ["sh", "-c", "exec java -XX:TieredStopAtLevel=1 -XX:+UseSerialGC -Xmx384m ${JAVA_OPTS:-} -Dserver.port=${PORT:-8080} -jar /app/app.jar"]
