package com.lbu.student_service.clients;

import com.lbu.student_service.dto.AccountDto;
import com.lbu.student_service.dto.CreateInvoiceRequest;
import com.lbu.student_service.dto.InvoiceDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.List;

/**
 * This Feign client hides HTTP details behind a Java interface. StudentService can call Finance
 * methods without manually building URLs or RestTemplate calls.
 *
 * The service depends on this interface instead of a concrete HTTP implementation, making the code
 * easier to test and change.
 *
 * The Finance service location is resolved through Eureka using the service name.
 */
@FeignClient(name = "finance-service")
public interface FinanceClient {

    @PostMapping("/api/finance/accounts/{studentId}")
    AccountDto createAccount(@PathVariable("studentId") Long studentId);

    @GetMapping("/api/finance/accounts/{studentId}")
    AccountDto getAccountByStudentId(@PathVariable("studentId") Long studentId);

    @PostMapping("/api/finance/invoices")
    InvoiceDto createInvoice(@RequestBody CreateInvoiceRequest invoiceData);

    @GetMapping("/api/finance/invoices/student/{studentId}")
    List<InvoiceDto> getInvoicesByStudentId(@PathVariable("studentId") Long studentId);
}
