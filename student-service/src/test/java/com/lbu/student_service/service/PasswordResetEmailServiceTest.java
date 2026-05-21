package com.lbu.student_service.service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PasswordResetEmailServiceTest {

    @Test
    void sendResetLinkSendsEmailWhenMailHostIsConfigured() {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(mailSender);
        PasswordResetEmailService service = new PasswordResetEmailService(provider, "no-reply@test.local", "mailpit");

        service.sendResetLink("student@example.com", "http://localhost/reset");

        verify(mailSender).send(any(SimpleMailMessage.class));
    }

    @Test
    void sendResetLinkReportsMailServerFailures() {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(mailSender);
        org.mockito.Mockito.doThrow(new MailSendException("failed")).when(mailSender).send(any(SimpleMailMessage.class));
        PasswordResetEmailService service = new PasswordResetEmailService(provider, "no-reply@test.local", "mailpit");

        IllegalStateException error = assertThrows(IllegalStateException.class,
                () -> service.sendResetLink("student@example.com", "http://localhost/reset"));

        assertEquals("Reset email could not be sent. Check the mail server settings.", error.getMessage());
    }
}
