package com.aracabeach.dto;

import com.aracabeach.domain.produto.CategoriaProduto;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ProdutoRequest(
        @NotBlank @Size(max = 120) String nome,
        @NotNull CategoriaProduto categoria,
        @NotNull @DecimalMin(value = "0.00") BigDecimal preco,
        @Min(value = 0, message = "O estoque não pode ser negativo") Integer estoque,
        @DecimalMin(value = "0.00") BigDecimal custo,
        boolean ehAluguel
) {
}
