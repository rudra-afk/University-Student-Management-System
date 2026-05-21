package com.lbu.student_service.service;

import com.lbu.student_service.entities.PasswordResetToken;
import com.lbu.student_service.entities.Student;
import com.lbu.student_service.entities.User;
import com.lbu.student_service.repository.PasswordResetTokenRepository;
import com.lbu.student_service.repository.StudentRepository;
import com.lbu.student_service.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PasswordResetServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private StudentRepository studentRepository;

    @Mock
    private PasswordResetTokenRepository tokenRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private PasswordResetEmailService emailService;

    private PasswordResetService passwordResetService;

    @BeforeEach
    void setUp() {
        passwordResetService = new PasswordResetService(
                userRepository,
                studentRepository,
                tokenRepository,
                passwordEncoder,
                emailService,
                "http://localhost:8080/student"
        );
    }

    @Test
    void requestResetFindsExistingStudentByProfileEmailAndSyncsPortalUserEmail() {
        User user = User.builder()
                .userId(7L)
                .username("student")
                .password("old-hash")
                .role("STUDENT")
                .build();
        Student student = new Student(111111L, "Student", "User", "student@example.com", user);

        when(userRepository.findByEmailIgnoreCase("student@example.com")).thenReturn(Optional.empty());
        when(studentRepository.findByEmail("student@example.com")).thenReturn(Optional.of(student));

        passwordResetService.requestReset("student@example.com");

        org.mockito.ArgumentCaptor<PasswordResetToken> tokenCaptor = org.mockito.ArgumentCaptor.forClass(PasswordResetToken.class);
        verify(userRepository).save(user);
        verify(tokenRepository).deleteByUser(user);
        verify(tokenRepository).save(tokenCaptor.capture());
        verify(emailService).sendResetLink(org.mockito.Mockito.eq("student@example.com"), org.mockito.Mockito.contains("/reset-password.html?token="));
        assertEquals("student@example.com", user.getEmail());
        assertEquals(user, tokenCaptor.getValue().getUser());
    }

    @Test
    void confirmResetUpdatesUserPasswordInDatabaseAndMarksTokenUsed() {
        User user = User.builder()
                .userId(1L)
                .username("admin")
                .email("admin@example.com")
                .password("old-hash")
                .role("ADMIN")
                .build();
        PasswordResetToken resetToken = PasswordResetToken.builder()
                .token("reset-token")
                .user(user)
                .expiresAt(LocalDateTime.now().plusMinutes(10))
                .build();

        when(tokenRepository.findByToken("reset-token")).thenReturn(Optional.of(resetToken));
        when(passwordEncoder.encode("new-password")).thenReturn("encoded-new-password");

        passwordResetService.confirmReset("reset-token", "new-password");

        assertTrue(resetToken.getUsedAt() != null);
        verify(userRepository).save(User.builder()
                .userId(1L)
                .username("admin")
                .email("admin@example.com")
                .password("encoded-new-password")
                .role("ADMIN")
                .build());
        verify(tokenRepository).save(resetToken);
        assertNotNull(resetToken.getUsedAt());
    }
}
