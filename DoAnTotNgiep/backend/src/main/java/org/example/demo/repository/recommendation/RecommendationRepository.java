package org.example.demo.repository.recommendation;

import org.example.demo.entity.product.core.ProductDetail;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * RecommendationRepository
 * Cung cấp dữ liệu sản phẩm cho Recommendation Service:
 *  - Fetch ProductDetail theo danh sách ID (giữ đúng thứ tự từ Python ML)
 *  - Lấy top-selling để fallback khi Python service không phản hồi
 */
@Repository
public interface RecommendationRepository extends JpaRepository<ProductDetail, Integer> {

    /**
     * Fetch đầy đủ thông tin ProductDetail theo danh sách id.
     * LEFT JOIN FETCH để tránh N+1 query với images, product, brand, color, size.
     */
    @Query("""
            SELECT DISTINCT pd FROM ProductDetail pd
            LEFT JOIN FETCH pd.product p
            LEFT JOIN FETCH pd.brand
            LEFT JOIN FETCH pd.color
            LEFT JOIN FETCH pd.size
            LEFT JOIN FETCH pd.images
            WHERE pd.id IN :ids
              AND pd.deleted = false
              AND p.deleted  = false
            """)
    List<ProductDetail> findAllByIdInWithDetails(@Param("ids") List<Integer> ids);

    /**
     * Top N sản phẩm bán chạy nhất (dùng làm fallback).
     * Chỉ tính đơn hàng trạng thái DELIVERED / COMPLETED.
     */
    @Query(value = """
            SELECT TOP(:limit) od.product_detail_id
            FROM order_detail od
            JOIN orders o ON od.order_id = o.id
            WHERE od.deleted = 0
              AND o.status IN ('DELIVERED', 'COMPLETED')
            GROUP BY od.product_detail_id
            ORDER BY SUM(od.quantity) DESC
            """, nativeQuery = true)
    List<Integer> findTopSellingProductDetailIds(@Param("limit") int limit);

    /**
     * Fallback cuối cùng: Lấy sản phẩm mới nhất nếu không có lịch sử mua hàng.
     */
    @Query(value = """
            SELECT TOP(:limit) id
            FROM product_detail
            WHERE deleted = 0
            ORDER BY id DESC
            """, nativeQuery = true)
    List<Integer> findNewestProductDetailIds(@Param("limit") int limit);
}
