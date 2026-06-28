package org.example.demo.service.recommendation;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.example.demo.dto.recommendation.RecommendedProductDTO;
import org.example.demo.entity.product.core.ProductDetail;
import org.example.demo.entity.product.properties.Image;
import org.example.demo.repository.recommendation.RecommendationRepository;
import org.example.demo.util.event.EventUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.util.*;
import java.util.stream.Collectors;

/**
 * RecommendationService
 * - Gọi Python ML service (port 5000) để lấy danh sách id gợi ý
 * - Fetch đầy đủ thông tin ProductDetail từ DB
 * - Fallback về top-selling nếu Python service không phản hồi
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RecommendationService {

    private final RecommendationRepository recommendationRepository;
    private final WebClient.Builder         webClientBuilder;
    private final ObjectMapper              objectMapper;

    @Value("${recommendation.python.url:http://localhost:5000}")
    private String pythonServiceUrl;

    private static final int TIMEOUT_SECONDS = 5;
    private static final int FALLBACK_LIMIT  = 10;

    // ────────────────────────────────────────────────
    //  Gợi ý Hybrid cho user đã đăng nhập
    // ────────────────────────────────────────────────
    public List<RecommendedProductDTO> recommendForUser(Integer customerId, int topN) {
        try {
            // Lấy nhiều hơn (x3) từ Python để phòng trừ trùng lặp master product
            List<Integer> ids = callPythonUserRecommend(customerId, topN * 3);
            if (ids == null || ids.isEmpty()) {
                return getTopSelling(FALLBACK_LIMIT, "POPULAR");
            }
            return fetchAndBuild(ids, "FOR_YOU", topN);
        } catch (Exception e) {
            log.warn("[Recommendation] Python service lỗi, dùng fallback: {}", e.getMessage());
            return getTopSelling(FALLBACK_LIMIT, "POPULAR");
        }
    }

    // ────────────────────────────────────────────────
    //  Sản phẩm tương tự (CBF)
    // ────────────────────────────────────────────────
    public List<RecommendedProductDTO> similarProducts(Integer productDetailId, int topN) {
        try {
            // Lấy nhiều hơn (x3) từ Python để phòng trừ trùng lặp master product
            List<Integer> ids = callPythonSimilar(productDetailId, topN * 3);
            if (ids == null || ids.isEmpty()) {
                return getTopSelling(FALLBACK_LIMIT, "POPULAR");
            }
            return fetchAndBuild(ids, "SIMILAR", topN);
        } catch (Exception e) {
            log.warn("[Recommendation] Python service lỗi, dùng fallback: {}", e.getMessage());
            return getTopSelling(FALLBACK_LIMIT, "POPULAR");
        }
    }

    // ────────────────────────────────────────────────
    //  Top-selling (fallback & user chưa đăng nhập)
    // ────────────────────────────────────────────────
    public List<RecommendedProductDTO> getTopSelling(int topN, String type) {
        try {
            // Lấy nhiều hơn (x3) từ DB để lọc trùng
            List<Integer> ids = recommendationRepository.findTopSellingProductDetailIds(topN * 3);
            if (ids == null || ids.isEmpty()) {
                // Fallback nếu CSDL chưa có ai mua hàng
                ids = recommendationRepository.findNewestProductDetailIds(topN * 3);
            }
            if (ids == null || ids.isEmpty()) return Collections.emptyList();
            return fetchAndBuild(ids, type, topN);
        } catch (Exception e) {
            log.error("[Recommendation] getTopSelling error: {}", e.getMessage());
            return Collections.emptyList();
        }
    }

    // ────────────────────────────────────────────────
    //  HTTP calls tới Python service
    // ────────────────────────────────────────────────
    private List<Integer> callPythonUserRecommend(Integer customerId, int topN) {
        String url = pythonServiceUrl + "/recommend/user/" + customerId + "?top_n=" + topN;
        String json = webClientBuilder.build()
                .get()
                .uri(url)
                .retrieve()
                .bodyToMono(String.class)
                .timeout(Duration.ofSeconds(TIMEOUT_SECONDS))
                .onErrorResume(e -> Mono.empty())
                .block();
        return parseRecommendedIds(json, "recommended_ids");
    }

    private List<Integer> callPythonSimilar(Integer productDetailId, int topN) {
        String url = pythonServiceUrl + "/recommend/similar/" + productDetailId + "?top_n=" + topN;
        String json = webClientBuilder.build()
                .get()
                .uri(url)
                .retrieve()
                .bodyToMono(String.class)
                .timeout(Duration.ofSeconds(TIMEOUT_SECONDS))
                .onErrorResume(e -> Mono.empty())
                .block();
        return parseRecommendedIds(json, "similar_ids");
    }

    private List<Integer> parseRecommendedIds(String json, String field) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            JsonNode root = objectMapper.readTree(json);
            JsonNode arr  = root.get(field);
            if (arr == null || !arr.isArray()) return Collections.emptyList();
            List<Integer> ids = new ArrayList<>();
            arr.forEach(node -> ids.add(node.asInt()));
            return ids;
        } catch (Exception e) {
            log.warn("[Recommendation] JSON parse error: {}", e.getMessage());
            return Collections.emptyList();
        }
    }

    // ────────────────────────────────────────────────
    //  Fetch ProductDetail và build DTO
    // ────────────────────────────────────────────────
    private List<RecommendedProductDTO> fetchAndBuild(List<Integer> ids, String type, int limitN) {
        if (ids.isEmpty()) return Collections.emptyList();

        List<ProductDetail> details = recommendationRepository.findAllByIdInWithDetails(ids);

        // Giữ đúng thứ tự theo danh sách id gợi ý
        Map<Integer, ProductDetail> detailMap = details.stream()
                .collect(Collectors.toMap(pd -> pd.getId(), pd -> pd));

        List<RecommendedProductDTO> result = new ArrayList<>();
        Set<Integer> seenProductIds = new HashSet<>();

        for (Integer id : ids) {
            ProductDetail pd = detailMap.get(id);
            if (pd != null) {
                Integer masterId = pd.getProduct() != null ? pd.getProduct().getId() : pd.getId();
                if (!seenProductIds.contains(masterId)) {
                    seenProductIds.add(masterId);
                    result.add(toDTO(pd, type));
                    if (result.size() >= limitN) {
                        break;
                    }
                }
            }
        }
        return result;
    }

    private RecommendedProductDTO toDTO(ProductDetail pd, String type) {
        double originalPrice = pd.getPrice() != null ? pd.getPrice() : 0;
        double discountPct   = 0;
        if (pd.getProduct() != null && pd.getProduct().getNowAverageDiscountPercentEvent() != null) {
            discountPct = pd.getProduct().getNowAverageDiscountPercentEvent();
        }
        double rawDiscountPrice = originalPrice * (1 - discountPct / 100.0);
        double roundedDiscount  = EventUtil.roundPercent(rawDiscountPrice);

        List<String> imageUrls = pd.getImages() != null
                ? pd.getImages().stream().map(Image::getUrl).collect(Collectors.toList())
                : Collections.emptyList();

        return RecommendedProductDTO.builder()
                .id(pd.getProduct() != null ? pd.getProduct().getId() : pd.getId())
                .code(pd.getCode())
                .productName(pd.getProduct() != null ? pd.getProduct().getName() : "")
                .price(originalPrice)
                .discountPrice(discountPct > 0 ? roundedDiscount : null)
                .discountPercent(discountPct > 0 ? discountPct : null)
                .brandName(pd.getBrand()  != null ? pd.getBrand().getName()  : null)
                .colorName(pd.getColor()  != null ? pd.getColor().getName()  : null)
                .sizeName(pd.getSize()   != null ? pd.getSize().getName()   : null)
                .images(imageUrls)
                .recommendationType(type)
                .build();
    }
}
