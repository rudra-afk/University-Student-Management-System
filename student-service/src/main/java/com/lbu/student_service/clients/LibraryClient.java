package com.lbu.student_service.clients;

import com.lbu.student_service.dto.LibraryMemberDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.Map;

/**

 * This client integrates the Student microservice with the Library microservice using REST.
 *
 * The business service receives this interface through constructor injection, so it is not tightly
 * coupled to networking code.
 *
 * The Library service location is resolved through Eureka using the service name.
 */
@FeignClient(name = "library-service")
public interface LibraryClient {

    @PostMapping("/api/members")
    LibraryMemberDto createMember(@RequestBody LibraryMemberDto memberData);

    @GetMapping("/api/members/{id}")
    LibraryMemberDto getMember(@PathVariable("id") Long id);

    @GetMapping("/api/members/code/{memberCode}")
    LibraryMemberDto getMemberByMemberCode(@PathVariable("memberCode") String memberCode);

    @DeleteMapping("/api/members/{id}")
    void deleteMember(@PathVariable("id") Long id);

    @GetMapping("/api/borrow/active/member-code/{memberCode}/count")
    Map<String, Object> getActiveBorrowingCount(@PathVariable("memberCode") String memberCode);
}
