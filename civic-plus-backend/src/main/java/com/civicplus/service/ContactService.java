package com.civicplus.service;

import com.civicplus.dto.ContactMessageDto;
import com.civicplus.dto.ContactRequest;
import com.civicplus.entity.ContactMessage;
import com.civicplus.repository.ContactMessageRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ContactService {

    private final ContactMessageRepository contactMessageRepository;

    public ContactService(ContactMessageRepository contactMessageRepository) {
        this.contactMessageRepository = contactMessageRepository;
    }

    @Transactional
    public ContactMessageDto saveMessage(ContactRequest request) {
        ContactMessage message = new ContactMessage();
        message.setName(request.getName().trim());
        message.setEmail(request.getEmail().trim());
        message.setSubject(request.getSubject().trim());
        message.setMessage(request.getMessage().trim());

        ContactMessage saved = contactMessageRepository.save(message);
        return new ContactMessageDto(
                saved.getId(),
                saved.getName(),
                saved.getEmail(),
                saved.getSubject(),
                saved.getMessage(),
                saved.getCreatedAt()
        );
    }
}
