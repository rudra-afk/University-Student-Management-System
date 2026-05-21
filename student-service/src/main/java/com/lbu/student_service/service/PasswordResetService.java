package com.lbu.student_service.service;

import com.lbu.student_service.entities.PasswordResetToken;
import com.lbu.student_service.entities.Student;
import com.lbu.student_service.entities.User;
import com.lbu.student_service.repository.PasswordResetTokenRepository;
import com.lbu.student_service.repository.StudentRepository;
import com.lbu.student_service.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;

@Service
public class PasswordResetService {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final PasswordResetEmailService emailService;
    private final String frontendBaseUrl;
    private final SecureRandom secureRandom = new SecureRandom();

    public PasswordResetService(UserRepository userRepository,
                                StudentRepository studentRepository,
                                PasswordResetTokenRepository tokenRepository,
                                PasswordEncoder passwordEncoder,
                                PasswordResetEmailService emailService,
                                @Value("${app.frontend-base-url:http://localhost:8080/student}") String frontendBaseUrl) {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
        this.frontendBaseUrl = frontendBaseUrl;
    }

    @Transactional
    public void requestReset(String email) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Email is required.");
        }

        findUserByEmail(email.trim()).ifPresent(user -> {
            if (user.getEmail() == null || user.getEmail().isBlank()) {
                user.setEmail(email.trim());
                userRepository.save(user);
            }
            tokenRepository.deleteByUser(user);
            String token = generateToken();
            tokenRepository.save(PasswordResetToken.builder()
                    .token(token)
                    .user(user)
                    .expiresAt(LocalDateTime.now().plusMinutes(30))
                    .build());
            emailService.sendResetLink(user.getEmail(), frontendBaseUrl + "/reset-password.html?token=" + token);
        });
    }

    private java.util.Optional<User> findUserByEmail(String email) {
        java.util.Optional<User> user = userRepository.findByEmailIgnoreCase(email);
        if (user.isPresent()) {
            return user;
        }
        return studentRepository.findByEmail(email)
                .map(Student::getUser);
    }

    @Transactional
    public void confirmReset(String token, String password) {
        if (token == null || token.isBlank()) {
            throw new IllegalArgumentException("Reset token is required.");
        }
        if (password == null || password.isBlank()) {
            throw new IllegalArgumentException("New password is required.");
        }

        PasswordResetToken resetToken = tokenRepository.findByToken(token.trim())
                .orElseThrow(() -> new IllegalArgumentException("Reset link is invalid."));
        LocalDateTime now = LocalDateTime.now();
        if (resetToken.getUsedAt() != null || resetToken.isExpired(now)) {
            throw new IllegalArgumentException("Reset link has expired. Request a new one.");
        }

        User user = resetToken.getUser();
        user.setPassword(passwordEncoder.encode(password));
        userRepository.save(user);
        resetToken.setUsedAt(now);
        tokenRepository.save(resetToken);
    }

    private String generateToken() {
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
