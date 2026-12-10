package com.aracabeach.config;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.beans.factory.annotation.Value;

import java.util.List;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;
    private final UserDetailsService userDetailsService;
    
    @Value("${araca-beach.cors.allowed-origins:http://localhost:5173}")
    private String allowedOrigins;

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/auth/**", "/swagger-ui/**", "/v3/api-docs/**").permitAll()
                        .requestMatchers("/api/portal/auth/**", "/api/portal/quadras", "/api/portal/disponibilidade").permitAll()
                        .requestMatchers("/api/portal/**").hasRole("CLIENTE")
                        .requestMatchers("/api/usuarios/**").hasRole("ADMIN")
                        // Estorno de aula avulsa paga (retira o valor do caixa): so ADMIN.
                        .requestMatchers(HttpMethod.DELETE, "/api/aulas/*/estornar").hasRole("ADMIN")
                        // Liberar dia (feriado) cancela reservas fixas e turmas: so ADMIN.
                        .requestMatchers("/api/dias-liberados/**").hasRole("ADMIN")
                        // Pagamentos fica aberto para ADMIN e RECEPCAO (Operador): e a tela
                        // onde a recepcao confirma o pagamento de uma reserva/cobranca no
                        // balcao, entao bloquear para RECEPCAO inviabilizaria o uso diario.
                        // Estornar (excluir) recebimento tira dinheiro do caixa: so ADMIN.
                        .requestMatchers(HttpMethod.DELETE, "/api/pagamentos/**").hasRole("ADMIN")
                        .requestMatchers("/api/pagamentos/**").hasAnyRole("ADMIN", "RECEPCAO")
                        // Quadras e produtos: a recepcao consulta; cadastro, preco e exclusao so ADMIN.
                        .requestMatchers(HttpMethod.GET, "/api/quadras/**", "/api/produtos/**").hasAnyRole("ADMIN", "RECEPCAO")
                        .requestMatchers("/api/quadras/**", "/api/produtos/**").hasRole("ADMIN")
                        .requestMatchers("/api/caixa/**").hasAnyRole("ADMIN", "RECEPCAO")
                        .requestMatchers("/api/despesas/**", "/api/despesas-recorrentes/**").hasRole("ADMIN")
                        // Mensalidades e Matriculas (criar/listar/desativar/dar baixa) ficam
                        // abertas para ADMIN e RECEPCAO, igual Pagamentos: e rotina diaria do
                        // Operador, nao so confirmar pagamento.
                        .requestMatchers("/api/mensalidades/**").hasAnyRole("ADMIN", "RECEPCAO")
                        .requestMatchers("/api/matriculas/**").hasAnyRole("ADMIN", "RECEPCAO")
                        .requestMatchers("/api/estoque/**").hasRole("ADMIN")
                        // Regras de reserva: todos os logados da equipe leem (a Agenda simula
                        // preco); so ADMIN altera configuracao, bloqueios e tabela de precos.
                        .requestMatchers(HttpMethod.GET, "/api/regras/**").hasAnyRole("ADMIN", "RECEPCAO")
                        .requestMatchers("/api/regras/**").hasRole("ADMIN")
                        .requestMatchers("/api/pacotes/**").hasAnyRole("ADMIN", "RECEPCAO")
                        .requestMatchers("/api/comissoes/**").hasRole("ADMIN")
                        .requestMatchers("/api/dayuse/gestao/**").hasRole("ADMIN")
                        .requestMatchers("/api/dayuse/**").hasAnyRole("ADMIN", "RECEPCAO")
                        .requestMatchers("/api/lucro/**").hasRole("ADMIN")
                        .requestMatchers("/api/garcom/**").hasAnyRole("ADMIN", "RECEPCAO", "GARCOM")
                        .requestMatchers("/api/restaurante/gestao/**").hasRole("ADMIN")
                        .requestMatchers("/api/restaurante/**").hasAnyRole("ADMIN", "RECEPCAO")
                        .requestMatchers("/api/auditoria/**", "/api/dashboard/gerencial").hasRole("ADMIN")
                        // Garcom so acessa /api/garcom/**: qualquer outra rota exige ADMIN ou RECEPCAO.
                        .anyRequest().hasAnyRole("ADMIN", "RECEPCAO"))
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        List<String> origins = List.of(allowedOrigins.split(",")).stream()
        .map(String::trim)
        .filter(origin -> !origin.isEmpty())
        .toList();
config.setAllowedOrigins(origins);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public DaoAuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider();
        provider.setUserDetailsService(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder());
        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }
}
