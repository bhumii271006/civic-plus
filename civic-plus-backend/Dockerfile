# =====================================================================
# Stage 1: Build Spring Boot JAR with Maven + Eclipse Temurin JDK 21
# =====================================================================
FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /build

# Cache dependencies first for faster rebuilds
COPY pom.xml .
RUN mvn -B -q dependency:go-offline

# Copy source and package executable JAR (tests run in CI/local)
COPY src ./src
RUN mvn -B -DskipTests package && mv target/*.jar target/app.jar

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

# exec forwards SIGTERM cleanly to the JVM; binds dynamically to Render's $PORT
ENTRYPOINT ["sh", "-c", "exec java ${JAVA_OPTS:-} -Dserver.port=${PORT:-8080} -jar /app/app.jar"]
