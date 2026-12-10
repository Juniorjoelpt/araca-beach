package com.aracabeach.domain.quadra;

import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "quadras")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Quadra {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Informe o nome da quadra")
    @Size(max = 80, message = "O nome pode ter no máximo 80 caracteres")
    @Column(nullable = false, length = 80)
    private String nome;

    /** Codigo da modalidade (ver Modalidade.codigo), ex.: BEACH_TENNIS. */
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    @NotBlank
    private String tipo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private StatusQuadra status = StatusQuadra.DISPONIVEL;

    @NotNull(message = "Informe o valor da hora")
    @DecimalMin(value = "0", message = "O valor da hora não pode ser negativo")
    @Column(name = "valor_hora", nullable = false, precision = 10, scale = 2)
    private BigDecimal valorHora;

    private Integer capacidade;

    @Column(name = "foto_url", length = 300)
    private String fotoUrl;

    @Column(length = 300)
    private String observacoes;
}
