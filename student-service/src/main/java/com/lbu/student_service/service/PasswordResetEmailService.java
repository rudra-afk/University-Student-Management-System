package com.lbu.student_service.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class PasswordResetEmailService {

    private static final Logger logger = LoggerFactory.getLogger(PasswordResetEmailService.class);

    private final JavaMailSender mailSender;
    private final String mailFrom;
    private final String mailHost;

    public PasswordResetEmailService(ObjectProvider<JavaMailSender> mailSenderProvider,
                                     @Value("${app.mail.from:no-reply@student-portal.local}") String mailFrom,
                                     @Value("${spring.mail.host:}") String mailHost) {
        this.mailSender = mailSenderProvider.getIfAvailable();
        this.mailFrom = mailFrom;
        this.mailHost = mailHost;
    }

    public void sendResetLink(String email, String resetLink) {
        if (mailSender == null || mailHost == null || mailHost.isBlank()) {
            logger.info("Password reset email for {}: {}", email, resetLink);
            return;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(mailFrom);
            message.setTo(email);
            message.setSubject("Student Portal password reset");
            message.setText("Confirm your password reset by opening this link:\n\n" + resetLink
                    + "\n\nIf you did not request this, ignore this email.");
            mailSender.send(message);
        } catch (MailException e) {
            throw new IllegalStateException("Reset email could not be sent. Check the mail server settings.", e);
        }
    }
}
