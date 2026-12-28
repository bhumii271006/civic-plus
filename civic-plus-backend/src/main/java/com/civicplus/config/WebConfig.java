package com.civicplus.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Web MVC configuration placeholder.
 * Note: CORS is configured centrally in SecurityConfig so Spring Security
 * handles preflight OPTIONS requests consistently.
 * Uploaded report images are intentionally NOT exposed as static resources;
 * they are served exclusively through the authenticated AdminController endpoint.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {
}
