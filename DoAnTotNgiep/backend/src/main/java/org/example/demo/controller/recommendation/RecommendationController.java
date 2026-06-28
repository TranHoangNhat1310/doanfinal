package org.example.demo.controller.recommendation;

import lombok.RequiredArgsConstructor;
import org.example.demo.dto.recommendation.RecommendedProductDTO;
import org.example.demo.service.recommendation.RecommendationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * RecommendationController
 *
 * Endpoints:
 *   GET /api/v1/recommendations/user/{customerId}?topN=10   → Hybrid CF+CBF cho user đã đăng nhập
 *   GET /api/v1/recommendations/similar/{productDetailId}?topN=8 → Sản phẩm tương tự (CBF)
 *   GET /api/v1/recommendations/popular?topN=10             → Top bán chạy (user chưa đăng nhập)
 */
@RestController
@RequestMapping("recommendations")
@RequiredArgsConstructor
public class RecommendationController {

    private final RecommendationService recommendationService;

    /**
     * Gợi ý sản phẩm Hybrid (CF + CBF) cho user đã đăng nhập.
     *
     * @param customerId ID khách hàng
     * @param topN       Số lượng gợi ý (mặc định 10)
     */
    @GetMapping("/user/{customerId}")
    public ResponseEntity<List<RecommendedProductDTO>> recommendForUser(
            @PathVariable Integer customerId,
            @RequestParam(defaultValue = "10") int topN
    ) {
        List<RecommendedProductDTO> result = recommendationService.recommendForUser(customerId, topN);
        return ResponseEntity.ok(result);
    }

    /**
     * Sản phẩm tương tự với sản phẩm đang xem (Content-Based Filtering).
     *
     * @param productDetailId ID của ProductDetail
     * @param topN            Số lượng sản phẩm tương tự (mặc định 8)
     */
    @GetMapping("/similar/{productDetailId}")
    public ResponseEntity<List<RecommendedProductDTO>> similarProducts(
            @PathVariable Integer productDetailId,
            @RequestParam(defaultValue = "8") int topN
    ) {
        List<RecommendedProductDTO> result = recommendationService.similarProducts(productDetailId, topN);
        return ResponseEntity.ok(result);
    }

    /**
     * Top sản phẩm bán chạy (dùng cho user chưa đăng nhập).
     *
     * @param topN Số lượng sản phẩm (mặc định 10)
     */
    @GetMapping("/popular")
    public ResponseEntity<List<RecommendedProductDTO>> popular(
            @RequestParam(defaultValue = "10") int topN
    ) {
        List<RecommendedProductDTO> result = recommendationService.getTopSelling(topN, "POPULAR");
        return ResponseEntity.ok(result);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<String> handleException(Exception e) {
        java.io.StringWriter sw = new java.io.StringWriter();
        e.printStackTrace(new java.io.PrintWriter(sw));
        return ResponseEntity.status(500).body(sw.toString());
    }
}
