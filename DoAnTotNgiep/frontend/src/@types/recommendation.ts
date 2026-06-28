/**
 * recommendation.ts
 * TypeScript types tương ứng với Java RecommendedProductDTO
 */

export interface RecommendedProductDTO {
    id: number
    code: string
    productName: string
    price: number
    discountPrice: number | null
    discountPercent: number | null
    brandName: string | null
    colorName: string | null
    sizeName: string | null
    images: string[]
    /** "FOR_YOU" | "SIMILAR" | "POPULAR" */
    recommendationType: 'FOR_YOU' | 'SIMILAR' | 'POPULAR'
}
