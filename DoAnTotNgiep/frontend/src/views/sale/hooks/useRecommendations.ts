/**
 * useRecommendations.ts
 * Custom hook để lấy gợi ý sản phẩm Hybrid (CF + CBF).
 *
 * Logic:
 *  - Nếu user đã đăng nhập (có ACCESS_TOKEN) và có customerId
 *    → gọi /recommendations/user/{customerId}  (CF 60% + CBF 40%)
 *  - Nếu chưa đăng nhập
 *    → gọi /recommendations/popular            (Top bán chạy)
 */
import { useState, useEffect } from 'react'
import type { RecommendedProductDTO } from '@/@types/recommendation'
import {
    getRecommendationsForUser,
    getPopularProducts,
} from '@/services/RecommendationService'

// Hàm đọc customerId từ response của /users/details đã lưu trong localStorage
async function resolveCustomerId(): Promise<number | null> {
    const token = localStorage.getItem('ACCESS_TOKEN')
    if (!token) return null
    try {
        const res = await fetch('http://localhost:8080/api/v1/users/details', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) return null
        const json = await res.json()
        // json.data.customer.id  (theo AuthContext.tsx line 42)
        return json?.data?.customer?.id ?? null
    } catch {
        return null
    }
}

interface UseRecommendationsResult {
    products: RecommendedProductDTO[]
    loading: boolean
    error: string | null
    isPersonalized: boolean   // true nếu là gợi ý cá nhân hoá, false nếu popular
}

export function useRecommendations(topN = 10): UseRecommendationsResult {
    const [products, setProducts] = useState<RecommendedProductDTO[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [isPersonalized, setIsPersonalized] = useState(false)

    useEffect(() => {
        let cancelled = false

        const fetchData = async () => {
            setLoading(true)
            setError(null)
            try {
                const customerId = await resolveCustomerId()

                let data: RecommendedProductDTO[]
                if (customerId) {
                    data = await getRecommendationsForUser(customerId, topN)
                    if (!cancelled) setIsPersonalized(true)
                } else {
                    data = await getPopularProducts(topN)
                    if (!cancelled) setIsPersonalized(false)
                }

                if (!cancelled) setProducts(data)
            } catch (err) {
                if (!cancelled) {
                    setError('Không thể tải gợi ý sản phẩm')
                    // Fallback: thử lấy popular
                    try {
                        const fallback = await getPopularProducts(topN)
                        if (!cancelled) setProducts(fallback)
                    } catch {
                        // Giữ nguyên []
                    }
                }
            } finally {
                if (!cancelled) setLoading(false)
            }
        }

        fetchData()
        return () => { cancelled = true }
    }, [topN])

    return { products, loading, error, isPersonalized }
}
