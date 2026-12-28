package com.civicplus.controller;

import com.civicplus.dto.ApiResponse;
import com.civicplus.dto.ContactMessageDto;
import com.civicplus.dto.ContactRequest;
import com.civicplus.service.ContactService;
import com.civicplus.service.RateLimitService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class ContactController {

    private final ContactService contactService;
    private final RateLimitService rateLimitService;

    public ContactController(ContactService contactService, RateLimitService rateLimitService) {
        this.contactService = contactService;
        this.rateLimitService = rateLimitService;
    }

    @PostMapping("/contact")
    public ResponseEntity<ApiResponse<ContactMessageDto>> submitContact(
            @Valid @RequestBody ContactRequest request,
            HttpServletRequest httpRequest) {

        rateLimitService.checkLimit(
                "contact:" + httpRequest.getRemoteAddr(),
                8,
                600,
                "Too many contact requests. Please wait a few minutes and try again.");

        ContactMessageDto saved = contactService.saveMessage(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Thank you! Your message has been saved and will be reviewed by our team.", saved));
    }
}
