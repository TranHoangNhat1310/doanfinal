/**
 * RecommendProduct.tsx
 * Hiển thị sản phẩm gợi ý Hybrid (CF + CBF) hoặc Top Bán Chạy
 * tuỳ theo trạng thái đăng nhập của user.
 *
 * Dùng ở: Trang chủ / Introduction
 */
import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useRecommendations } from './hooks/useRecommendations'
import type { RecommendedProductDTO } from '@/@types/recommendation'

// ─── Card skeleton khi loading ────────────────────────────────────────────────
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

// ─── Card từng sản phẩm gợi ý ────────────────────────────────────────────────
const RecommendCard = ({ product }: { product: RecommendedProductDTO }) => {
    const navigate = useNavigate()
    const defaultImage =
        'https://t4.ftcdn.net/jpg/04/99/93/31/360_F_499933117_ZAUBfv3P1HEOsZDrnkbNCt4jc3AodArl.jpg'

    const imageUrl = product.images?.length > 0 ? product.images[0] : defaultImage

    const formatPrice = (price: number) =>
        new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
        }).format(price)

    return (
        <div
            className="bg-white rounded border flex flex-col cursor-pointer transition-transform duration-300 hover:scale-105 hover:shadow-md relative"
            onClick={() => navigate(`/products/${product.id}`)}
        >
            {/* Badge giảm giá */}
            {product.discountPercent && product.discountPercent > 0 && (
                <div className="absolute top-2 right-2 bg-red-600 text-white text-xs px-2 py-1 z-10 font-semibold">
                    -{product.discountPercent.toFixed(0)}%
                </div>
            )}

            {/* Hình ảnh */}
            <div className="aspect-square overflow-hidden">
                <img
                    src={imageUrl}
                    alt={product.productName}
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-110"
                />
            </div>

            {/* Thông tin */}
            <div className="p-3 flex flex-col gap-1 flex-1">
                <p className="font-semibold text-sm text-black line-clamp-2">
                    {product.productName}
                </p>
                {product.colorName && (
                    <p className="text-xs text-gray-500">{product.colorName}</p>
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

                {/* Nút thêm giỏ hàng */}
                <button
                    className="mt-2 w-full border border-black text-black text-xs py-1.5 hover:bg-black hover:text-white transition-colors duration-200"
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

// ─── Component chính ──────────────────────────────────────────────────────────
const RecommendProduct: React.FC = () => {
    const { products, loading, isPersonalized } = useRecommendations(10)

    return (
        <div className="mx-auto p-4">
            {/* Tiêu đề động */}
            <div className="flex items-center gap-3 mb-6">
                <h2 className="text-xl font-bold text-black">
                    {isPersonalized ? '✨ Dành riêng cho bạn' : '🔥 Gợi ý sản phẩm'}
                </h2>
                {isPersonalized && (
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-medium">
                        Được cá nhân hoá
                    </span>
                )}
            </div>

            {/* Grid sản phẩm */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {loading
                    ? Array.from({ length: 10 }).map((_, i) => (
                          <SkeletonCard key={i} />
                      ))
                    : products.map((product) => (
                          <RecommendCard key={product.id} product={product} />
                      ))}
            </div>

            {/* Empty state */}
            {!loading && products.length === 0 && (
                <div className="text-center py-10 text-gray-500">
                    Hiện không có sản phẩm gợi ý
                </div>
            )}
        </div>
    )
}

export default RecommendProduct
