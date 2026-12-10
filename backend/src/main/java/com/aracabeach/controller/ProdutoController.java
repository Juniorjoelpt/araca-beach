package com.aracabeach.controller;

import com.aracabeach.domain.produto.Produto;
import com.aracabeach.dto.ProdutoRequest;
import com.aracabeach.exception.RecursoNaoEncontradoException;
import com.aracabeach.repository.ProdutoRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/produtos")
@RequiredArgsConstructor
public class ProdutoController {

    private final ProdutoRepository produtoRepository;

    @GetMapping
    public List<Produto> listar() {
        return produtoRepository.findAll();
    }

    @PostMapping
    public Produto criar(@Valid @RequestBody ProdutoRequest request) {
        exigirNomeUnico(request.nome(), null);
        Produto produto = Produto.builder()
                .nome(request.nome().trim())
                .categoria(request.categoria())
                .preco(request.preco())
                .estoque(request.estoque() != null ? request.estoque() : 0)
                .custo(request.custo())
                .ehAluguel(request.ehAluguel())
                .build();
        return produtoRepository.save(produto);
    }

    @PutMapping("/{id}")
    public Produto atualizar(@PathVariable Long id, @Valid @RequestBody ProdutoRequest request) {
        Produto produto = produtoRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Produto não encontrado: " + id));
        exigirNomeUnico(request.nome(), id);
        produto.setNome(request.nome().trim());
        produto.setCategoria(request.categoria());
        produto.setPreco(request.preco());
        produto.setEstoque(request.estoque() != null ? request.estoque() : 0);
        produto.setCusto(request.custo());
        produto.setEhAluguel(request.ehAluguel());
        return produtoRepository.save(produto);
    }

    @DeleteMapping("/{id}")
    public void remover(@PathVariable Long id) {
        Produto produto = produtoRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Produto não encontrado: " + id));
        try {
            produtoRepository.delete(produto); // fora de transacao: o commit acontece aqui
        } catch (org.springframework.dao.DataIntegrityViolationException e) {
            throw new IllegalStateException("Este produto já foi vendido em comandas e não pode ser excluído. "
                    + "Para tirá-lo de venda, zere o estoque.");
        }
    }

    /** Nome repetido (ignorando maiusculas e espacos) confunde a venda no balcao. */
    private void exigirNomeUnico(String nome, Long idAtual) {
        String alvo = nome.trim();
        boolean repetido = produtoRepository.findAll().stream()
                .anyMatch(p -> p.getNome().trim().equalsIgnoreCase(alvo) && !p.getId().equals(idAtual));
        if (repetido) throw new IllegalArgumentException("Já existe um produto com o nome \"" + alvo + "\".");
    }
}
