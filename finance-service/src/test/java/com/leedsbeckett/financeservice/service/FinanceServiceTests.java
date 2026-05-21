package com.leedsbeckett.financeservice.service;

import com.leedsbeckett.financeservice.entity.Account;
import com.leedsbeckett.financeservice.entity.Invoice;
import com.leedsbeckett.financeservice.model.UpdateInvoiceRequest;
import com.leedsbeckett.financeservice.repository.AccountRepository;
import com.leedsbeckett.financeservice.repository.InvoiceRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FinanceServiceTests {

    @Mock
    private AccountRepository accountRepository;

    @Mock
    private InvoiceRepository invoiceRepository;

    private AccountService accountService;
    private InvoiceService invoiceService;

    @BeforeEach
    void setUp() {
        accountService = new AccountService(accountRepository, invoiceRepository);
        invoiceService = new InvoiceService(accountRepository, invoiceRepository);
    }

    @Test
    void createAccountRejectsWhenAccountAlreadyExists() {
        Account account = new Account(4L, "STU1005", 0.0);

        when(accountRepository.findByStudentId("STU1005")).thenReturn(Optional.of(account));

        RuntimeException exception = assertThrows(RuntimeException.class,
                () -> accountService.createAccount("STU1005", null));

        assertEquals("Account already exist", exception.getMessage());
        verify(accountRepository, never()).save(org.mockito.ArgumentMatchers.any(Account.class));
    }

    @Test
    void updateInvoiceChangesDetailsAndAdjustsBalanceForUnpaidInvoice() {
        Account account = new Account(1L, "STU1001", 250.0);
        Invoice invoice = new Invoice(10L, "STU1001", "Library fine", 50.0, "UNPAID");
        UpdateInvoiceRequest request = new UpdateInvoiceRequest();
        request.setDescription("Updated library fine");
        request.setAmount(80.0);

        when(invoiceRepository.findById(10L)).thenReturn(Optional.of(invoice));
        when(accountRepository.findByStudentId("STU1001")).thenReturn(Optional.of(account));
        when(invoiceRepository.save(any(Invoice.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Invoice updatedInvoice = invoiceService.updateInvoice(10L, request);

        assertEquals("Updated library fine", updatedInvoice.getDescription());
        assertEquals(80.0, updatedInvoice.getAmount());
        assertEquals(280.0, account.getBalance());
        verify(accountRepository).save(account);
        verify(invoiceRepository).save(invoice);
    }

    @Test
    void updateInvoiceRejectsPaidInvoice() {
        Invoice invoice = new Invoice(11L, "STU1002", "Tuition", 80.0, "PAID");
        UpdateInvoiceRequest request = new UpdateInvoiceRequest();
        request.setDescription("Updated tuition");
        request.setAmount(100.0);

        when(invoiceRepository.findById(11L)).thenReturn(Optional.of(invoice));

        RuntimeException exception = assertThrows(RuntimeException.class,
                () -> invoiceService.updateInvoice(11L, request));

        assertEquals("Only unpaid invoices can be updated", exception.getMessage());
        verify(accountRepository, never()).findByStudentId("STU1002");
        verify(accountRepository, never()).save(org.mockito.ArgumentMatchers.any(Account.class));
        verify(invoiceRepository, never()).save(invoice);
    }

    @Test
    void deleteInvoiceRemovesInvoiceAndUpdatesBalanceForUnpaidInvoice() {
        Account account = new Account(1L, "STU1001", 250.0);
        Invoice invoice = new Invoice(10L, "STU1001", "Library fine", 50.0, "UNPAID");

        when(invoiceRepository.findById(10L)).thenReturn(Optional.of(invoice));
        when(accountRepository.findByStudentId("STU1001")).thenReturn(Optional.of(account));

        invoiceService.deleteInvoice(10L);

        assertEquals(200.0, account.getBalance());
        verify(accountRepository).save(account);
        verify(invoiceRepository).delete(invoice);
    }

    @Test
    void deleteInvoiceRemovesPaidInvoiceWithoutChangingBalance() {
        Invoice invoice = new Invoice(11L, "STU1002", "Tuition", 80.0, "PAID");

        when(invoiceRepository.findById(11L)).thenReturn(Optional.of(invoice));

        invoiceService.deleteInvoice(11L);

        verify(accountRepository, never()).findByStudentId("STU1002");
        verify(accountRepository, never()).save(org.mockito.ArgumentMatchers.any(Account.class));
        verify(invoiceRepository).delete(invoice);
    }

    @Test
    void deleteAccountDeletesAccountWhenNoInvoicesExist() {
        Account account = new Account(2L, "STU1003", 0.0);

        when(accountRepository.findByStudentId("STU1003")).thenReturn(Optional.of(account));
        when(invoiceRepository.findByStudentId("STU1003")).thenReturn(List.of());

        accountService.deleteAccount("STU1003");

        verify(accountRepository).delete(account);
    }

    @Test
    void deleteAccountRejectsWhenInvoicesStillExist() {
        Account account = new Account(3L, "STU1004", 125.0);
        Invoice invoice = new Invoice(12L, "STU1004", "Accommodation", 125.0, "UNPAID");

        when(accountRepository.findByStudentId("STU1004")).thenReturn(Optional.of(account));
        when(invoiceRepository.findByStudentId("STU1004")).thenReturn(List.of(invoice));

        RuntimeException exception = assertThrows(RuntimeException.class,
                () -> accountService.deleteAccount("STU1004"));

        assertEquals("Cannot delete account with existing invoices", exception.getMessage());
        verify(accountRepository, never()).delete(account);
    }
}
