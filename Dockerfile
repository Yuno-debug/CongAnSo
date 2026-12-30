# ============================================================
# Multi-stage Dockerfile: 1 Container chay tron bo Web PWA + Java BE
# Toi uu cho Render Free Tier (512 MB RAM) va VPS Viet Nam
# ============================================================

# Stage 1: Build giao dien Web PWA cho iPhone & Trinh duyet (Expo Export)
FROM node:22-alpine AS web-builder
WORKDIR /app/mobile-expo
COPY mobile-expo/package.json mobile-expo/package-lock.json ./
RUN npm ci --legacy-peer-deps
COPY mobile-expo/ ./
RUN npm run build:web-pwa

# Stage 2: Build Java 21 Spring Boot JAR kem file tinh Web PWA
FROM maven:3.9-eclipse-temurin-21-alpine AS java-builder
WORKDIR /app/backend-java
COPY backend-java/pom.xml ./
RUN mvn dependency:go-offline -B
COPY backend-java/src ./src
COPY --from=web-builder /app/mobile-expo/dist ./src/main/resources/static
RUN mvn package -DskipTests -B

# Stage 3: Runtime sieu nhe (chi JRE 21 Alpine, < 360MB RAM)
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN mkdir -p /app/data/uploads
COPY --from=java-builder /app/backend-java/target/*.jar /app/app.jar

ENV PORT=8080
ENV JAVA_OPTS="-XX:MaxRAMPercentage=72.0 -XX:+UseSerialGC -Djava.security.egd=file:/dev/./urandom"
EXPOSE 8080

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar /app/app.jar"]
