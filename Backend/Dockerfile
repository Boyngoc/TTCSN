# ---------- Giai doan 1: bien dich bang Maven ----------
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /build

# Cache phu thuoc Maven: chi tai lai khi pom.xml doi
COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
RUN mvn -B -q clean package -DskipTests

# ---------- Giai doan 2: anh chay ----------
FROM eclipse-temurin:17-jre
WORKDIR /app
ENV TZ=Asia/Ho_Chi_Minh
COPY --from=build /build/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
