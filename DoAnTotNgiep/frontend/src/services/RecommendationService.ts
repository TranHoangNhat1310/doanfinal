/**
 * RecommendationService.ts
 * Gọi các endpoint của Java Spring Boot (port 8080)
 * Java backend sẽ tự proxy đến Python ML service (port 5000)
 * và fallback về top-selling nếu Python service tắt.
 */
import instance from '@/axios/CustomAxios'
import type { RecommendedProductDTO } from '@/@types/recommendation'

/**
 * Gợi ý Hybrid (CF + CBF) cho user đã đăng nhập
 * GET /api/v1/recommendations/user/{customerId}?topN=N
 */
export async function getRecommendationsForUser(
    customerId: number,
    topN = 10
): Promise<RecommendedProductDTO[]> {
    const response = await instance.get<RecommendedProductDTO[]>(
        `/recommendations/user/${customerId}`,
        { params: { topN } }
    )
    return response.data
}

/**
 * Sản phẩm tương tự (Content-Based Filtering)
 * GET /api/v1/recommendations/similar/{productDetailId}?topN=N
 */
export async function getSimilarProducts(
    productDetailId: number,
    topN = 8
): Promise<RecommendedProductDTO[]> {
    const response = await instance.get<RecommendedProductDTO[]>(
        `/recommendations/similar/${productDetailId}`,
        { params: { topN } }
    )
    return response.data
}

/**
 * Top sản phẩm bán chạy (fallback cho user chưa đăng nhập)
 * GET /api/v1/recommendations/popular?topN=N
 */
export async function getPopularProducts(
    topN = 10
): Promise<RecommendedProductDTO[]> {
    const response = await instance.get<RecommendedProductDTO[]>(
        `/recommendations/popular`,
        { params: { topN } }
    )
    return response.data
}
