package lockin.fleeflow.apigateway;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.context.annotation.Bean;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.util.Iterator;
import java.util.List;
import java.util.Map;

@RestController
public class AggregatedOpenApiController {

    private record ServiceSpec(String id, String label, String docsUri, String pathPrefix) {}

    private static final List<ServiceSpec> SERVICES = List.of(
            new ServiceSpec("users", "Users", "http://Users/api/v3/api-docs", "/api"),
            new ServiceSpec("orders", "Orders", "http://orders-packages-service/v3/api-docs", ""),
            new ServiceSpec("storage", "Storage", "http://Storage/api/v3/api-docs", "/api"),
            new ServiceSpec("vehicles", "Vehicles", "http://Vehicles/vmapi/v3/api-docs", "/vmapi"),
            new ServiceSpec("drivers", "Drivers", "http://Drivers/api/drivers/v3/api-docs", "/api/drivers"),
            new ServiceSpec("deliveries", "Deliveries", "http://Deliveries/api/v3/api-docs", "/api")
    );

    private final WebClient webClient;
    private final ObjectMapper mapper = new ObjectMapper();

    public AggregatedOpenApiController(@LoadBalanced WebClient.Builder lbWebClientBuilder) {
        this.webClient = lbWebClientBuilder.build();
    }

    @GetMapping(value = "/v3/api-docs/all", produces = MediaType.APPLICATION_JSON_VALUE)
    public Mono<String> getAllDocs() {
        List<Mono<FetchedSpec>> calls = SERVICES.stream()
                .map(svc -> webClient.get()
                        .uri(svc.docsUri())
                        .retrieve()
                        .bodyToMono(String.class)
                        .timeout(Duration.ofSeconds(4))
                        .map(body -> new FetchedSpec(svc, parseSafely(body)))
                        .onErrorResume(ex -> Mono.just(new FetchedSpec(svc, null))))
                .toList();

        return Mono.zip(calls, results -> {
            ObjectNode root = mapper.createObjectNode();
            root.put("openapi", "3.0.1");

            ObjectNode info = root.putObject("info");
            info.put("title", "FleetFlow — All Microservices");
            info.put("version", "1.0.0");
            info.put("description", "Aggregated OpenAPI specification for Users, Orders, Storage, Vehicles, Drivers, and Deliveries via APIGateway");

            ArrayNode servers = root.putArray("servers");
            ObjectNode gwServer = servers.addObject();
            gwServer.put("url", "http://localhost:9000");
            gwServer.put("description", "API Gateway");

            ArrayNode tags = root.putArray("tags");
            ObjectNode paths = root.putObject("paths");
            ObjectNode components = root.putObject("components");
            ObjectNode schemas = components.putObject("schemas");

            ObjectNode securitySchemes = components.putObject("securitySchemes");
            ObjectNode bearer = securitySchemes.putObject("bearerAuth");
            bearer.put("type", "http");
            bearer.put("scheme", "bearer");
            bearer.put("bearerFormat", "JWT");

            ArrayNode security = root.putArray("security");
            security.addObject().putArray("bearerAuth");

            for (Object item : results) {
                FetchedSpec fetched = (FetchedSpec) item;
                if (fetched.doc() == null) continue;
                mergeServiceSpec(fetched.spec(), fetched.doc(), tags, paths, schemas);
            }
            try {
                return mapper.writeValueAsString(root);
            } catch (Exception e) {
                throw new IllegalStateException("Failed to serialize aggregated OpenAPI spec", e);
            }
        });
    }

    private ObjectNode parseSafely(String json) {
        try {
            JsonNode node = mapper.readTree(json);
            return node instanceof ObjectNode obj ? obj : null;
        } catch (Exception e) {
            return null;
        }
    }

    private void mergeServiceSpec(ServiceSpec svc, ObjectNode doc, ArrayNode tags, ObjectNode paths, ObjectNode schemas) {
        String schemaPrefix = svc.id() + "_";

        // Prefix schema references so identical DTO names across services never collide
        JsonNode rewritten = rewriteSchemaRefs(doc, schemaPrefix);

        if (rewritten.get("tags") instanceof ArrayNode svcTags) {
            for (JsonNode t : svcTags) {
                if (t instanceof ObjectNode tObj && tObj.has("name")) {
                    ObjectNode copy = tObj.deepCopy();
                    copy.put("name", "[" + svc.label() + "] " + tObj.get("name").asText());
                    tags.add(copy);
                }
            }
        }

        if (rewritten.get("paths") instanceof ObjectNode svcPaths) {
            Iterator<Map.Entry<String, JsonNode>> fields = svcPaths.fields();
            while (fields.hasNext()) {
                Map.Entry<String, JsonNode> entry = fields.next();
                String fullPath = svc.pathPrefix() + entry.getKey();
                if (entry.getValue() instanceof ObjectNode pathItem) {
                    ObjectNode pathCopy = pathItem.deepCopy();
                    prefixOperationTags(pathCopy, svc.label());
                    paths.set(fullPath, pathCopy);
                }
            }
        }

        if (rewritten.path("components").path("schemas") instanceof ObjectNode svcSchemas) {
            Iterator<Map.Entry<String, JsonNode>> sFields = svcSchemas.fields();
            while (sFields.hasNext()) {
                Map.Entry<String, JsonNode> entry = sFields.next();
                schemas.set(schemaPrefix + entry.getKey(), entry.getValue());
            }
        }
    }

    private void prefixOperationTags(ObjectNode pathItem, String label) {
        Iterator<Map.Entry<String, JsonNode>> ops = pathItem.fields();
        while (ops.hasNext()) {
            JsonNode op = ops.next().getValue();
            if (op instanceof ObjectNode opObj && opObj.get("tags") instanceof ArrayNode opTags) {
                ArrayNode updated = mapper.createArrayNode();
                for (JsonNode t : opTags) {
                    updated.add("[" + label + "] " + t.asText());
                }
                opObj.set("tags", updated);
            }
        }
    }

    private JsonNode rewriteSchemaRefs(JsonNode node, String prefix) {
        if (node instanceof ObjectNode obj) {
            ObjectNode copy = mapper.createObjectNode();
            Iterator<Map.Entry<String, JsonNode>> fields = obj.fields();
            while (fields.hasNext()) {
                Map.Entry<String, JsonNode> e = fields.next();
                if ("$ref".equals(e.getKey()) && e.getValue().isTextual()) {
                    String val = e.getValue().asText();
                    if (val.startsWith("#/components/schemas/")) {
                        val = "#/components/schemas/" + prefix + val.substring("#/components/schemas/".length());
                    }
                    copy.put("$ref", val);
                } else {
                    copy.set(e.getKey(), rewriteSchemaRefs(e.getValue(), prefix));
                }
            }
            return copy;
        }
        if (node instanceof ArrayNode arr) {
            ArrayNode copy = mapper.createArrayNode();
            for (JsonNode item : arr) {
                copy.add(rewriteSchemaRefs(item, prefix));
            }
            return copy;
        }
        return node;
    }

    private record FetchedSpec(ServiceSpec spec, ObjectNode doc) {}
}
