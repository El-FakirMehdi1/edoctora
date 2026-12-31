package com.tppartdeux.edoctorat.security;


import java.io.IOException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.tppartdeux.edoctorat.service.auth.CustomUserDetailsService;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    @Autowired
    JwtTokenService jwtTokenService;
    @Autowired
    private CustomUserDetailsService userDetailsService;
    
    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String token = jwtTokenService.resolveToken(request);
        if (token != null && jwtTokenService.validateToken(token)) {
            try {
                UserDetails details = userDetailsService.loadUserByUsername(jwtTokenService.extractUsername(token));
                if (details.isEnabled() && details.isAccountNonLocked()) {
                    var groupes = jwtTokenService.rolesSignes(token);
                    var autorites = details.getAuthorities().stream()
                            .filter(a -> a.getAuthority().startsWith("ROLE_")
                                    && groupes.contains(a.getAuthority().substring(5).toLowerCase(java.util.Locale.ROOT)))
                            .toList();
                    if (!autorites.isEmpty()) {
                        var authentication = new UsernamePasswordAuthenticationToken(details, null, autorites);
                        authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                        SecurityContextHolder.getContext().setAuthentication(authentication);
                    }
                }
            } catch (org.springframework.security.core.userdetails.UsernameNotFoundException | io.jsonwebtoken.JwtException e) {
                SecurityContextHolder.clearContext();
            }
        }

        filterChain.doFilter(request, response);
    }


}
