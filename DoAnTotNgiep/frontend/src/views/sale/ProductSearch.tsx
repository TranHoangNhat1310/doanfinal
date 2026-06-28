import { Fragment, useEffect, useState } from 'react'
import instance from '@/axios/CustomAxios'
import { ProductSaleCardDTO } from '@/@types/sale'
import ProductCard from '@/views/sale/product/ProductCard'
import { Button, Pagination } from '@/components/ui'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Input } from '@/components/ui/Input'
import { HiSearch, HiSparkles } from 'react-icons/hi'
import type { RecommendedProductDTO } from '@/@types/recommendation'
import {
    getSimilarProducts,
    getRecommendationsForUser,
    getPopularProducts,
} from '@/services/RecommendationService'

// ─── Skeleton card ────────────────────────────────────────────────────────────
const SkeletonCard = () => (
    <div className="bg-white rounded-lg border animate-pulse">
        <div className="aspect-square bg-gray-200 rounded-t-lg" />
        <div className="p-3 space-y-2">
            <div className="h-4 bg-gray-200 rounded w-3/4" />
            <div className="h-3 bg-gray-200 rounded w-1/2" />
            <div className="h-3 bg-gray-200 rounded w-1/3" />
        </div>
    </div>
)

// ─── Card sản phẩm gợi ý ─────────────────────────────────────────────────────
const RelatedCard = ({ product }: { product: RecommendedProductDTO }) => {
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
                <p className="font-semibold text-sm text-black line-clamp-2">{product.productName}</p>
                {product.colorName && (
                    <p className="text-xs text-gray-400">{product.colorName}</p>
                )}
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

// ─── Resolve customerId từ localStorage token ─────────────────────────────────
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
        return json?.data?.customer?.id ?? null
    } catch {
        return null
    }
}

// ─── Section gợi ý liên quan đến tìm kiếm ────────────────────────────────────
interface SearchRelatedSectionProps {
    /** ID sản phẩm đầu tiên trong kết quả tìm kiếm (dùng làm anchor CBF) */
    firstProductId: number | null
    /** Có kết quả tìm kiếm hay không */
    hasResults: boolean
}

const SearchRelatedSection = ({ firstProductId, hasResults }: SearchRelatedSectionProps) => {
    const [products, setProducts] = useState<RecommendedProductDTO[]>([])
    const [loading, setLoading] = useState(true)
    const [label, setLabel] = useState<string>('Gợi ý sản phẩm')
    const [badge, setBadge] = useState<string>('')

    useEffect(() => {
        let cancelled = false
        setLoading(true)
        setProducts([])

        const fetchRelated = async () => {
            try {
                // ── Ưu tiên 1: CBF từ sản phẩm đầu tiên trong kết quả ──────
                if (firstProductId) {
                    const similar = await getSimilarProducts(firstProductId, 10)
                    if (!cancelled && similar.length > 0) {
                        setProducts(similar)
                        setLabel('Sản phẩm liên quan')
                        setBadge('Content-Based')
                        return
                    }
                }

                // ── Ưu tiên 2: Hybrid CF+CBF nếu đã đăng nhập ──────────────
                const customerId = await resolveCustomerId()
                if (customerId) {
                    const recs = await getRecommendationsForUser(customerId, 10)
                    if (!cancelled && recs.length > 0) {
                        setProducts(recs)
                        setLabel('Dành riêng cho bạn')
                        setBadge('Cá nhân hoá')
                        return
                    }
                }

                // ── Fallback: Top bán chạy ──────────────────────────────────
                const popular = await getPopularProducts(10)
                if (!cancelled) {
                    setProducts(popular)
                    setLabel('Sản phẩm nổi bật')
                    setBadge('Bán chạy nhất')
                }
            } catch {
                try {
                    const fallback = await getPopularProducts(10)
                    if (!cancelled) {
                        setProducts(fallback)
                        setLabel('Sản phẩm nổi bật')
                        setBadge('Bán chạy nhất')
                    }
                } catch { /* giữ rỗng */ }
            } finally {
                if (!cancelled) setLoading(false)
            }
        }

        fetchRelated()
        return () => { cancelled = true }
    }, [firstProductId])

    return (
        <>
            {/* ── Divider ────────────────────────────────────────────────── */}
            <div className="mt-16 mb-6 flex items-center gap-4">
                <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent" />
                <div className="flex items-center gap-2 text-gray-500 text-sm font-medium whitespace-nowrap">
                    <HiSparkles className="text-yellow-500" size={18} />
                    {hasResults ? 'Có thể bạn cũng thích' : 'Gợi ý cho bạn'}
                    <HiSparkles className="text-yellow-500" size={18} />
                </div>
                <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent" />
            </div>

            {/* ── Header nhỏ ─────────────────────────────────────────────── */}
            <div className="flex items-center gap-3 mb-4">
                <h2 className="text-lg font-bold text-black">{label}</h2>
                {badge && (
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                        badge === 'Content-Based'
                            ? 'bg-green-100 text-green-700'
                            : badge === 'Cá nhân hoá'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-orange-100 text-orange-700'
                    }`}>
                        {badge}
                    </span>
                )}
            </div>

            {/* ── Grid sản phẩm ──────────────────────────────────────────── */}
            <div className="bg-gray-50 rounded-xl py-6 px-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {loading
                        ? Array.from({ length: 10 }).map((_, i) => <SkeletonCard key={i} />)
                        : products.map((p) => <RelatedCard key={p.id} product={p} />)
                    }
                </div>
                {!loading && products.length === 0 && (
                    <div className="text-center py-10 text-gray-400 text-sm">
                        Không có sản phẩm gợi ý
                    </div>
                )}
            </div>
        </>
    )
}

// ─── Component chính ──────────────────────────────────────────────────────────
const ProductSearch = () => {
    const [listProductDTO, setListProductDTO] = useState<ProductSaleCardDTO[]>([])
    const [totalElements, setTotalElements] = useState<number>(0)
    const [currentPage, setCurrentPage] = useState<number>(1)
    const [searchParams] = useSearchParams()
    const key = searchParams.get('key')
    const pageSize = 20
    const navigate = useNavigate()
    const [query, setQuery] = useState<string>('')

    useEffect(() => {
        key && setQuery(key)
        handleFetchProduct()
    }, [key])

    const onPaginationChange = (val: number) => {
        setCurrentPage(val)
    }

    const handleFetchProduct = () => {
        instance
            .get(`/productDetails/abc?page=${currentPage - 1}&size=${pageSize}&query=${key}`)
            .then((response) => {
                if (response.status === 200) {
                    setListProductDTO(response?.data?.content ?? [])
                    setTotalElements(response?.data?.totalElements ?? 0)
                }
            })
    }

    // ID sản phẩm đầu tiên trong kết quả — dùng làm anchor cho CBF
    const firstProductId = listProductDTO.length > 0 ? listProductDTO[0].productId : null

    return (
        <div className="px-[2%] py-10">
            {/* ── Header ────────────────────────────────────────────────────── */}
            <div className="flex justify-center items-center pb-5">
                <div className="flex flex-col justify-center text-center">
                    <p className="font-semibold text-3xl text-black">Tìm kiếm</p>
                    {key && (
                        <p className="text-sm mt-1">
                            Kết quả cho{' '}
                            <span className="text-black font-semibold">"{key}"</span>
                            {' — '}
                            <span className="text-black">{totalElements} sản phẩm</span>
                        </p>
                    )}
                </div>
            </div>

            {/* ── Kết quả tìm kiếm ──────────────────────────────────────────── */}
            {listProductDTO.length > 0 ? (
                <Fragment>
                    <div className="grid grid-cols-3 2xl:grid-cols-5 gap-5">
                        {listProductDTO.map((item, index) => (
                            <div key={index}>
                                <ProductCard product={item} />
                            </div>
                        ))}
                    </div>
                    <div className="flex justify-center pt-10">
                        <Pagination
                            total={totalElements}
                            pageSize={pageSize}
                            currentPage={currentPage}
                            onChange={onPaginationChange}
                        />
                    </div>
                </Fragment>
            ) : (
                /* ── Empty state ─────────────────────────────────────────────── */
                <div className="flex flex-col gap-2 justify-center text-center">
                    <div className="text-black text-[19px]">
                        <p>Không tìm thấy nội dung bạn yêu cầu</p>
                    </div>
                    <div className="text-[16px]">
                        Không tìm thấy
                        <span className="text-black">{' " '}{key}{' " '}</span>
                        . Vui lòng kiểm tra chính tả, sử dụng các từ tổng quát hơn và thử lại!
                    </div>
                    <div className="flex justify-center">
                        {key && (
                            <Input
                                className="max-w-[800px]"
                                value={query}
                                suffix={
                                    <Button
                                        variant="plain"
                                        icon={
                                            <HiSearch
                                                size={30}
                                                onClick={() => navigate(`/products-search?key=${query}`)}
                                            />
                                        }
                                    />
                                }
                                onChange={(el) => setQuery(el.target.value)}
                            />
                        )}
                    </div>
                </div>
            )}

            {/* ── Gợi ý sản phẩm liên quan ─────────────────────────────────── */}
            <SearchRelatedSection
                firstProductId={firstProductId}
                hasResults={listProductDTO.length > 0}
            />
        </div>
    )
}

export default ProductSearch