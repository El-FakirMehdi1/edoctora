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

        System.out.println("\n===== JWT DEBUG =====");
        System.out.println("Request URI: " + request.getRequestURI());
        System.out.println("Token exists: " + (token != null));

        if (token != null) {

            boolean valid = jwtTokenService.validateToken(token);
            System.out.println("Token valid: " + valid);

            if (valid) {
                String username = jwtTokenService.extractUsername(token);
                System.out.println("Username: " + username);

                UserDetails userDetails =
                        userDetailsService.loadUserByUsername(username);

                System.out.println("Authorities: " +
                        userDetails.getAuthorities());

                UsernamePasswordAuthenticationToken auth =
                        new UsernamePasswordAuthenticationToken(
                                userDetails,
                                null,
                                userDetails.getAuthorities()
                        );

                auth.setDetails(
                        new WebAuthenticationDetailsSource()
                                .buildDetails(request)
                );

                SecurityContextHolder.getContext()
                        .setAuthentication(auth);

                System.out.println("Authenticated: " +
                        SecurityContextHolder.getContext()
                                .getAuthentication().isAuthenticated());
            }
        }

        System.out.println("=====================");

        filterChain.doFilter(request, response);
    }


}
