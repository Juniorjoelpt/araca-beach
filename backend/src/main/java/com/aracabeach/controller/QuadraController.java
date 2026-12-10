package com.aracabeach.controller;

import com.aracabeach.domain.quadra.Quadra;
import com.aracabeach.repository.QuadraRepository;
import com.aracabeach.service.ModalidadeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/quadras")
@RequiredArgsConstructor
public class QuadraController {

    private final QuadraRepository quadraRepository;
    private final ModalidadeService modalidadeService;

    @GetMapping
    public List<Quadra> listar() {
        return quadraRepository.findAll();
    }

    @PostMapping
    public Quadra criar(@Valid @RequestBody Quadra quadra) {
        modalidadeService.exigir(quadra.getTipo());
        return quadraRepository.save(quadra);
    }

    @PutMapping("/{id}")
    public Quadra atualizar(@PathVariable Long id, @Valid @RequestBody Quadra quadra) {
        buscar(id);
        modalidadeService.exigir(quadra.getTipo());
        quadra.setId(id);
        return quadraRepository.save(quadra);
    }

    @DeleteMapping("/{id}")
    public void remover(@PathVariable Long id) {
        try {
            quadraRepository.delete(buscar(id)); // fora de transacao: o commit acontece aqui
        } catch (org.springframework.dao.DataIntegrityViolationException e) {
            throw new IllegalStateException("Esta quadra já tem reservas ou outros registros e não pode ser excluída. "
                    + "Edite e mude o status para Inativa.");
        }
    }

    private Quadra buscar(Long id) {
        return quadraRepository.findById(id).orElseThrow(
                () -> new com.aracabeach.exception.RecursoNaoEncontradoException("Quadra não encontrada: " + id));
    }
}
