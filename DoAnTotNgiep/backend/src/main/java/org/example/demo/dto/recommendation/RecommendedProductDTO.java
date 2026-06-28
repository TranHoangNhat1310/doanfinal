package org.example.demo.dto.recommendation;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * DTO trả về cho frontend khi gợi ý sản phẩm.
 * recommendationType: "FOR_YOU" | "SIMILAR" | "POPULAR"
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class RecommendedProductDTO {

    private Integer id;
    private String  code;
    private String  productName;
    private Double  price;
    private Double  discountPrice;
    private Double  discountPercent;
    private String  brandName;
    private String  colorName;
    private String  sizeName;
    private List<String> images;
    private String  recommendationType;
}
