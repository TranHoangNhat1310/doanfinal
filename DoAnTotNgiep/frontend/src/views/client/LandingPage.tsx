// Import Swiper React components
import { Swiper, SwiperSlide } from 'swiper/react'

// Import Swiper styles
import 'swiper/css'
import 'swiper/css/pagination'
import 'swiper/css/navigation'
import 'swiper/css/scrollbar'

// import required modules
import { Mousewheel, Pagination, Autoplay } from 'swiper/modules'
import { Link, useNavigate } from 'react-router-dom'
import { HiSearch, HiX } from 'react-icons/hi'
import React, { useEffect, useRef, useState } from 'react'
import Navbar from '@/views/client/Navbar/Navbar'
import RecommendProduct from '@/views/sale/RecommendProduct'

function LandingPage() {
    const [isOpenMenuSearch, setIsOpenMenuSearch] = useState<boolean>(false)
    const [query, setQuery] = useState<string>('')
    const navigate = useNavigate()
    const inputRef = useRef<HTMLInputElement>(null)

    // Focus input khi mở thanh tìm kiếm
    useEffect(() => {
        if (isOpenMenuSearch) {
            setTimeout(() => inputRef.current?.focus(), 300)
        } else {
            setQuery('')
        }
    }, [isOpenMenuSearch])

    const handleSearch = () => {
        if (!query.trim()) return
        navigate(`/products-search?key=${encodeURIComponent(query.trim())}`)
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') handleSearch()
        if (e.key === 'Escape') setIsOpenMenuSearch(false)
    }

    const Display: React.FC<{ title: string }> = ({ title }) => (
        <div className="absolute bottom-[13%] left-[2%] font-poppins text-white">
            <div className="max-w-[600px]">
                <h2 className="text-[30px] md:text-pretty unica-one-regular text-white text-shadow-sm font-uniqlo">
                    {title}
                </h2>
            </div>
            <div>
                <Link to="/" className="underline underline-offset-2">
                    Hãy tìm kiếm sở thích của bạn
                </Link>
            </div>
        </div>
    )

    return (
        <>
            <Navbar isLandingPage={true} />

            {/* ── Thanh tìm kiếm nở rộng tại chỗ ────────────────────────────── */}
            <div
                className={`
                    fixed bottom-6 left-1/2 -translate-x-1/2 z-50
                    flex items-center overflow-hidden
                    bg-white shadow-2xl
                    transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]
                    ${isOpenMenuSearch
                        ? 'w-[min(580px,90vw)] h-14 rounded-full px-3 gap-2'
                        : 'w-14 h-14 rounded-full px-0 gap-0 cursor-pointer hover:scale-110 hover:shadow-xl'
                    }
                `}
                onClick={() => !isOpenMenuSearch && setIsOpenMenuSearch(true)}
            >
                {/* Icon kính lúp — luôn hiển thị bên trái */}
                <button
                    className={`
                        flex-shrink-0 flex items-center justify-center text-black
                        transition-all duration-300
                        ${isOpenMenuSearch ? 'w-8 h-8' : 'w-14 h-14 w-full'}
                    `}
                    onClick={(e) => {
                        if (isOpenMenuSearch) {
                            e.stopPropagation()
                            handleSearch()
                        }
                    }}
                    title="Tìm kiếm"
                >
                    <HiSearch size={22} />
                </button>

                {/* Input — chỉ hiển thị khi mở */}
                <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Tìm kiếm sản phẩm..."
                    className={`
                        flex-1 bg-transparent outline-none text-black text-[15px]
                        placeholder-gray-400 font-medium
                        transition-all duration-300
                        ${isOpenMenuSearch ? 'opacity-100 w-auto' : 'opacity-0 w-0 pointer-events-none'}
                    `}
                />

                {/* Nút đóng — chỉ hiển thị khi mở */}
                <button
                    className={`
                        flex-shrink-0 flex items-center justify-center
                        w-8 h-8 rounded-full text-gray-500
                        hover:bg-gray-100 hover:text-black
                        transition-all duration-300
                        ${isOpenMenuSearch ? 'opacity-100 scale-100' : 'opacity-0 scale-0 w-0 pointer-events-none'}
                    `}
                    onClick={(e) => {
                        e.stopPropagation()
                        setIsOpenMenuSearch(false)
                    }}
                    title="Đóng"
                >
                    <HiX size={18} />
                </button>
            </div>

            {/* ── Swiper fullscreen ──────────────────────────────────────────── */}
            <Swiper
                direction={'vertical'}
                slidesPerView={1}
                effect="fade"
                spaceBetween={0}
                speed={1500}
                mousewheel={true}
                pagination={{ clickable: true }}
                autoplay={{ delay: 5000 }}
                modules={[Mousewheel, Pagination, Autoplay]}
                className="mySwiper !h-svh w-full z-40"
            >
                <SwiperSlide
                    className={'!bg-no-repeat !bg-left-top !bg-cover !bg-fixed'}
                    style={{ backgroundImage: 'url("/res92b4f8c79267b29cf2b74eaa35d1068cfr.jpg")' }}
                >
                    <Display title={'Hãy để mỗi ngày của bạn trở nên đặc biệt hơn '} />
                </SwiperSlide>
                <SwiperSlide
                    className={'!bg-no-repeat !bg-left-top !bg-cover !bg-fixed'}
                    style={{ backgroundImage: 'url("/res730d2838062b0cdbeffbc6ff8ce591e0fr.jpg")' }}
                >
                    <Display title={'Chất lượng áo phông được thiết kế để bạn thoải mái cả ngày.'} />
                </SwiperSlide>
                <SwiperSlide
                    className={'!bg-no-repeat !bg-left-top !bg-cover !bg-fixed'}
                    style={{ backgroundImage: 'url("/res771f1f73d44489439cfc34fc857ffd5ffr.jpg")' }}
                >
                    <Display title={'Lấy cảm hứng thiết kế tay ngắn từ thập niên năm 90.'} />
                </SwiperSlide>
            </Swiper>

            {/* ── Section gợi ý sản phẩm Hybrid (CF + CBF) ─────────────────── */}
            <div className="bg-white py-10 w-full relative z-40">
                <div className="max-w-7xl mx-auto px-4">
                    <RecommendProduct />
                </div>
            </div>
        </>
    )
}

export default LandingPage