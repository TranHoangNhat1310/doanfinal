/**
 * SimilarProducts.tsx
 * Hiển thị sản phẩm tương tự dựa trên Content-Based Filtering.
 * Đặt ở trang chi tiết sản phẩm (ProductDetail.tsx).
 *
 * Props:
 *   productDetailId — ID của ProductDetail đang xem (không phải Product ID)
 */
import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { RecommendedProductDTO } from '@/@types/recommendation'
import { getSimilarProducts } from '@/services/RecommendationService'

// ─── Skeleton loading card ─────────────────────────────────────────────────
const SkeletonCard = () => (
    <div className="bg-white rounded border animate-pulse">
        <div className="aspect-square bg-gray-200" />
        <div className="p-3 space-y-2">
            <div className="h-4 bg-gray-200 rounded w-3/4" />
            <div className="h-3 bg-gray-200 rounded w-1/2" />
            <div className="h-3 bg-gray-200 rounded w-1/3" />
        </div>
    </div>
)

// ─── Card từng sản phẩm tương tự ──────────────────────────────────────────
const SimilarCard = ({ product }: { product: RecommendedProductDTO }) => {
    const navigate = useNavigate()
    const defaultImage =
        'https://t4.ftcdn.net/jpg/04/99/93/31/360_F_499933117_ZAUBfv3P1HEOsZDrnkbNCt4jc3AodArl.jpg'

    const imageUrl = product.images?.length > 0 ? product.images[0] : defaultImage

    const formatPrice = (price: number) =>
        new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price)

    return (
        <div
            className="bg-white rounded-lg border flex flex-col cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg relative overflow-hidden group"
            onClick={() => navigate(`/products/${product.id}`)}
        >
            {/* Badge giảm giá */}
            {product.discountPercent && product.discountPercent > 0 && (
                <div className="absolute top-2 right-2 bg-red-600 text-white text-xs px-2 py-1 z-10 font-semibold rounded">
                    -{product.discountPercent.toFixed(0)}%
                </div>
            )}

            {/* Hình ảnh */}
            <div className="aspect-square overflow-hidden">
                <img
                    src={imageUrl}
                    alt={product.productName}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
            </div>

            {/* Thông tin */}
            <div className="p-3 flex flex-col gap-1 flex-1">
                <p className="font-semibold text-sm text-black line-clamp-2">
                    {product.productName}
                </p>
                {product.colorName && (
                    <p className="text-xs text-gray-400">{product.colorName}</p>
                )}

                {/* Giá */}
                <div className="mt-auto pt-2">
                    {product.discountPrice ? (
                        <div className="flex gap-2 items-center flex-wrap">
                            <span className="text-red-600 font-bold text-sm">
                                {formatPrice(product.discountPrice)}
                            </span>
                            <span className="text-gray-400 line-through text-xs">
                                {formatPrice(product.price)}
                            </span>
                        </div>
                    ) : (
                        <span className="text-red-600 font-bold text-sm">
                            {formatPrice(product.price)}
                        </span>
                    )}
                </div>

                <button
                    className="mt-2 w-full border border-black text-black text-xs py-1.5 hover:bg-black hover:text-white transition-colors duration-200 rounded"
                    onClick={(e) => {
                        e.stopPropagation()
                        navigate(`/products/${product.id}`)
                    }}
                >
                    Xem chi tiết
                </button>
            </div>
        </div>
    )
}

// ─── Component chính ───────────────────────────────────────────────────────
interface SimilarProductsProps {
    productDetailId: number | undefined
    topN?: number
}

const SimilarProducts: React.FC<SimilarProductsProps> = ({
    productDetailId,
    topN = 10,
}) => {
    const [products, setProducts] = useState<RecommendedProductDTO[]>([])
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (!productDetailId) return

        let cancelled = false
        setLoading(true)
        setProducts([])

        getSimilarProducts(productDetailId, topN)
            .then((data) => {
                if (!cancelled) setProducts(data)
            })
            .catch(() => {
                // Không hiển thị lỗi, giữ danh sách rỗng
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })

        return () => { cancelled = true }
    }, [productDetailId, topN])

    if (!productDetailId) return null

    return (
        <div className="mx-auto w-full">
            <div className="flex items-center gap-3 mb-6">
                <h2 className="text-lg font-bold text-black">Sản phẩm tương tự</h2>
                <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">
                    Content-Based
                </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {loading
                    ? Array.from({ length: topN }).map((_, i) => <SkeletonCard key={i} />)
                    : products.map((product) => (
                          <SimilarCard key={product.id} product={product} />
                      ))}
            </div>

            {!loading && products.length === 0 && (
                <div className="text-center py-6 text-gray-500">
                    Không tìm thấy sản phẩm tương tự
                </div>
            )}
        </div>
    )
}

export default SimilarProducts
