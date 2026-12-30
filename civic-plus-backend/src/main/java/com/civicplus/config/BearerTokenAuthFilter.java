package com.civicplus.config;

import com.civicplus.service.AdminTokenService;
import com.civicplus.service.AdminTokenService.TokenClaims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Optional;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Authenticates admin requests presenting a valid {@code Authorization: Bearer <token>} header.
 * Runs before Spring Security's CsrfFilter so Bearer-authenticated requests can safely skip
 * cookie-based CSRF validation (browsers never auto-attach Bearer headers cross-site).
 */
public class BearerTokenAuthFilter extends OncePerRequestFilter {

    public static final String BEARER_AUTH_ATTRIBUTE = "civicplus.bearerAuthenticated";

    private final AdminTokenService adminTokenService;

    public BearerTokenAuthFilter(AdminTokenService adminTokenService) {
        this.adminTokenService = adminTokenService;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith("Bearer ")) {
            String rawToken = header.substring(7).trim();
            Optional<TokenClaims> claimsOpt = adminTokenService.parseAndVerify(rawToken);
            if (claimsOpt.isPresent()) {
                TokenClaims claims = claimsOpt.get();
                UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                        claims.email(),
                        null,
                        List.of(new SimpleGrantedAuthority(claims.role())));
                auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

                SecurityContext context = SecurityContextHolder.createEmptyContext();
                context.setAuthentication(auth);
                SecurityContextHolder.setContext(context);
                request.setAttribute(BEARER_AUTH_ATTRIBUTE, Boolean.TRUE);
            }
        }

        filterChain.doFilter(request, response);
    }
}
