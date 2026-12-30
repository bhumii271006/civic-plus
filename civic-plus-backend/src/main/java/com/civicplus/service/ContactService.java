package com.civicplus.service;

import com.civicplus.dto.ContactMessageDto;
import com.civicplus.dto.ContactRequest;
import com.civicplus.entity.ContactMessage;
import com.civicplus.exception.ResourceNotFoundException;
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
        message.setRead(false);

        ContactMessage saved = contactMessageRepository.save(message);
        return toDto(saved);
    }

    @Transactional
    public ContactMessageDto markAsRead(Long id) {
        ContactMessage message = contactMessageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contact message not found: " + id));
        if (!message.isRead()) {
            message.setRead(true);
            message = contactMessageRepository.save(message);
        }
        return toDto(message);
    }

    @Transactional(readOnly = true)
    public long countUnread() {
        return contactMessageRepository.countByIsReadFalse();
    }

    private ContactMessageDto toDto(ContactMessage m) {
        return new ContactMessageDto(
                m.getId(),
                m.getName(),
                m.getEmail(),
                m.getSubject(),
                m.getMessage(),
                m.isRead(),
                m.getCreatedAt()
        );
    }
}
